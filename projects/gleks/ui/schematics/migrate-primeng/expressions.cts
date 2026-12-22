import type * as typescript from 'typescript';
import type { Attr } from './attrs.cjs';
import type { Ts } from './parsers.cjs';

type Node = typescript.Node;
export type MemberUse = 'call' | 'lookup' | 'read';
export type Literal = string | number | boolean;

/**
 * What the rules ask about a template expression. Angular's expressions are close enough to
 * TypeScript's for its parser to read them; a pipe comes out as a bitwise `|`, which no rule here
 * looks inside.
 */
export class Expressions {
  constructor(private readonly ts: Ts) {}

  /** The value of an attribute when the template says it outright, and `undefined` when it does not. */
  literal(attr: Attr | undefined): Literal | undefined {
    if (!attr) return undefined;
    if (attr.kind === 'static') {
      const text = attr.value ?? '';
      return text.includes('{{') ? undefined : text;
    }
    const node = this.single(attr.value ?? '');
    const { ts } = this;
    if (!node) return undefined;
    if (ts.isStringLiteralLike(node)) return node.text;
    if (ts.isNumericLiteral(node)) return Number(node.text);
    if (node.kind === ts.SyntaxKind.TrueKeyword) return true;
    if (node.kind === ts.SyntaxKind.FalseKeyword) return false;
    return undefined;
  }

  /** On for certain: `x`, `x="true"`, `[x]="true"`. */
  isOn(attr: Attr | undefined): boolean {
    const value = this.literal(attr);
    return value === true || value === 'true' || (attr?.kind === 'static' && value === '');
  }

  /** Absent, or off for certain. */
  isOff(attr: Attr | undefined): boolean {
    if (!attr) return true;
    const value = this.literal(attr);
    return value === false || value === 'false';
  }

  /** The attribute as an expression: a plain one becomes a string literal. */
  expression(attr: Attr): string {
    const value = attr.value ?? '';
    if (attr.kind !== 'static') return value.trim();
    const parts = value.split(/(\{\{[\s\S]*?\}\})/).filter(Boolean);
    return parts
      .map((part) => (part.startsWith('{{') ? `(${part.slice(2, -2).trim()})` : quote(part)))
      .join(' + ');
  }

  /**
   * Rewrites the strings an expression can come out as — through `?:`, `??` and `||` — and says
   * whether those were all it can come out as. `other` is asked about anything that is not a
   * string, and gives its replacement or `null`.
   */
  mapStrings(
    expression: string,
    map: (value: string) => string | null,
    other: (text: string) => string | null = () => null,
  ): { text: string; complete: boolean } {
    const { ts } = this;
    const edits: Edit[] = [];
    let complete = true;
    const visit = (node: Node): void => {
      if (ts.isParenthesizedExpression(node)) visit(node.expression);
      else if (ts.isConditionalExpression(node)) {
        visit(node.whenTrue);
        visit(node.whenFalse);
      } else if (
        ts.isBinaryExpression(node) &&
        (node.operatorToken.kind === ts.SyntaxKind.BarBarToken ||
          node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)
      ) {
        visit(node.left);
        visit(node.right);
      } else if (ts.isStringLiteralLike(node)) {
        const next = map(node.text);
        if (next === null) complete = false;
        else edits.push({ start: node.getStart(), end: node.end, text: quote(next) });
      } else if (
        node.kind !== ts.SyntaxKind.NullKeyword &&
        !(ts.isIdentifier(node) && node.text === 'undefined')
      ) {
        const next = other(node.getText());
        if (next === null) complete = false;
        else edits.push({ start: node.getStart(), end: node.end, text: next });
      }
    };
    const node = this.single(expression);
    if (!node) return { text: expression, complete: false };
    visit(node);
    return { text: this.apply(expression, edits), complete };
  }

  /**
   * A handler written for an event object, now given the value itself: `$event.value` becomes
   * `$event`, and a bare `$event` becomes `{ value: $event }`. `null` when it reads anything else.
   */
  unwrapEvent(statement: string, property: string): string | null {
    const { ts } = this;
    const edits: Edit[] = [];
    let possible = true;
    this.walk(statement, (node) => {
      if (!ts.isIdentifier(node) || node.text !== '$event') return;
      const parent = node.parent;
      if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
        if (parent.name.text === property) {
          edits.push({ start: parent.getStart(), end: parent.end, text: '$event' });
        } else possible = false;
      } else edits.push({ start: node.getStart(), end: node.end, text: `{ ${property}: $event }` });
    });
    return possible ? this.apply(statement, edits) : null;
  }

  /**
   * A handler whose event is another object now: `properties` says what each one it read is called,
   * and `whole` is the old object, for a handler that passes it on. `null` when it reads another.
   */
  mapEvent(
    statement: string,
    properties: Readonly<Record<string, string>>,
    whole: string,
  ): string | null {
    const { ts } = this;
    const edits: Edit[] = [];
    let possible = true;
    this.walk(statement, (node) => {
      if (!ts.isIdentifier(node) || node.text !== '$event') return;
      const { parent } = node;
      if (ts.isPropertyAccessExpression(parent) && parent.expression === node) {
        const text = properties[parent.name.text];
        if (text) edits.push({ start: parent.getStart(), end: parent.end, text });
        else possible = false;
      } else edits.push({ start: node.getStart(), end: node.end, text: whole });
    });
    return possible ? this.apply(statement, edits) : null;
  }

  /** Renames a variable everywhere the text reads it, and not where a property has its name. */
  rename(expression: string, from: string, to: string): string {
    const { ts } = this;
    const edits: Edit[] = [];
    this.walk(expression, (node) => {
      if (!ts.isIdentifier(node) || node.text !== from) return;
      const parent = node.parent;
      if (ts.isPropertyAccessExpression(parent) && parent.name === node) return;
      if (ts.isPropertyAssignment(parent) && parent.name === node) return;
      edits.push({ start: node.getStart(), end: node.end, text: to });
    });
    return this.apply(expression, edits);
  }

  /** Whether an expression reads this variable. */
  reads(expression: string, name: string): boolean {
    return this.rename(expression, name, `${name}_`) !== expression;
  }

  /** `a.b.c` read off a variable, as the path after it: `order.client.name` → `client.name`. */
  pathOf(expression: string, variable: string): string | null {
    const { ts } = this;
    const path: string[] = [];
    let node = this.single(expression);
    while (node && ts.isPropertyAccessExpression(node)) {
      path.unshift(node.name.text);
      node = node.expression;
    }
    return node && ts.isIdentifier(node) && node.text === variable && path.length
      ? path.join('.')
      : null;
  }

  /** The first path anything in the text reads off a variable. */
  firstPath(expression: string, variable: string): string | null {
    const { ts } = this;
    let found: string | null = null;
    this.walk(expression, (node) => {
      if (found || !ts.isPropertyAccessExpression(node)) return;
      if (ts.isPropertyAccessExpression(node.parent)) return;
      let target: Node = node;
      if (ts.isCallExpression(node.parent) && node.parent.expression === node) {
        target = node.expression;
      }
      found = this.pathOf(target.getText(), variable);
    });
    return found;
  }

  /** `row[col.field]` read off a variable: the key expression. */
  indexOf(expression: string, variable: string): string | null {
    const { ts } = this;
    let found: string | null = null;
    this.walk(expression, (node) => {
      if (!found && ts.isElementAccessExpression(node) && node.expression.getText() === variable) {
        found = node.argumentExpression.getText();
      }
    });
    return found;
  }

  /** The member a whole expression is a call of, a lookup in, or a read of. */
  memberOf(expression: string): { name: string; as: MemberUse } | null {
    const { ts } = this;
    let node = this.single(expression);
    let as: MemberUse = 'read';
    if (node && ts.isCallExpression(node)) {
      as = 'call';
      node = node.expression;
    } else if (node && ts.isElementAccessExpression(node)) {
      as = 'lookup';
      node = node.expression;
    }
    if (node && ts.isPropertyAccessExpression(node)) {
      node = node.expression.kind === ts.SyntaxKind.ThisKeyword ? node.name : null;
    }
    return node && ts.isIdentifier(node) ? { name: node.text, as } : null;
  }

  /** An object literal's properties as source text, or `null` when the expression is not one. */
  object(expression: string): Map<string, string> | null {
    const { ts } = this;
    const node = this.single(expression);
    if (!node || !ts.isObjectLiteralExpression(node)) return null;
    const out = new Map<string, string>();
    for (const property of node.properties) {
      if (!ts.isPropertyAssignment(property)) return null;
      const { name } = property;
      if (!ts.isIdentifier(name) && !ts.isStringLiteralLike(name)) return null;
      out.set(name.text, property.initializer.getText());
    }
    return out;
  }

  /** Whether the text is a single name or path, which can be read twice for free. */
  isSimple(expression: string): boolean {
    const node = this.single(expression);
    return (
      node !== null && (this.ts.isIdentifier(node) || this.ts.isPropertyAccessExpression(node))
    );
  }

  /** Whether the text is one call, `save()` or `a.b(c)`. */
  isCall(expression: string): boolean {
    const node = this.single(expression);
    return node !== null && this.ts.isCallExpression(node);
  }

  private single(expression: string): Node | null {
    const { ts } = this;
    const file = ts.createSourceFile('e.ts', `(${expression}\n)`, ts.ScriptTarget.Latest, true);
    const [statement, ...rest] = file.statements;
    if (rest.length || !statement || !ts.isExpressionStatement(statement)) return null;
    return ts.isParenthesizedExpression(statement.expression)
      ? statement.expression.expression
      : null;
  }

  /** Every node, as offsets into `(text\n)`, the form `apply` expects. */
  private walk(text: string, visit: (node: Node) => void): void {
    const { ts } = this;
    // Statements separated by `;` do not parse inside parentheses, so they go in as they are.
    const file = ts.createSourceFile('e.ts', ` ${text}\n`, ts.ScriptTarget.Latest, true);
    const go = (node: Node): void => {
      visit(node);
      ts.forEachChild(node, go);
    };
    go(file);
  }

  /** Offsets are one ahead of the text: both parsers are given one character in front of it. */
  private apply(text: string, edits: Edit[]): string {
    let out = text;
    for (const { start, end, text: next } of edits.sort((a, b) => b.start - a.start)) {
      out = out.slice(0, start - 1) + next + out.slice(end - 1);
    }
    return out;
  }
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

export function quote(text: string): string {
  return `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'").replaceAll('\n', '\\n')}'`;
}
