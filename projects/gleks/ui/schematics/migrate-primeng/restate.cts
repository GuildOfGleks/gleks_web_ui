import type * as typescript from 'typescript';
import type { MemberUse } from './expressions.cjs';
import type { Edit } from './members.cjs';
import type { Ts } from './parsers.cjs';
import type { Restated } from './template.cjs';

type Node = typescript.Node;

/**
 * The edits that make a class member give other strings: `getSeverity()` that returned `'warn'` for a
 * PrimeNG tag returns `'warning'` for this library's. `null` when the member is read anywhere else in
 * the file, or can come out as anything this cannot see written there.
 */
export function restate(
  ts: Ts,
  owner: typescript.ClassDeclaration,
  name: string,
  as: MemberUse,
  map: (value: string) => string,
): Restated | null {
  const file = owner.getSourceFile();
  const edits: Edit[] = [];
  let mayBeEmpty = true;
  let possible = true;
  const fail = (): void => void (possible = false);

  const mentions = (text: string): number => {
    let count = 0;
    const visit = (node: Node): void => {
      if (ts.isIdentifier(node) && node.text === text) count++;
      ts.forEachChild(node, visit);
    };
    visit(file);
    return count;
  };

  const rewrite = (node: typescript.StringLiteralLike): void => {
    const next = map(node.text);
    if (next === node.text) return;
    edits.push({ start: node.getStart() + 1, end: node.end - 1, text: next });
  };

  /** A declared type has to allow the new names too. */
  const type = (node: typescript.TypeNode | undefined): void => {
    if (!node) return;
    const plain = [
      ts.SyntaxKind.StringKeyword,
      ts.SyntaxKind.UndefinedKeyword,
      ts.SyntaxKind.AnyKeyword,
    ];
    if (plain.includes(node.kind)) return;
    if (ts.isParenthesizedTypeNode(node)) type(node.type);
    else if (ts.isLiteralTypeNode(node)) {
      if (ts.isStringLiteral(node.literal)) rewrite(node.literal);
      else if (node.literal.kind !== ts.SyntaxKind.NullKeyword) fail();
    } else if (ts.isUnionTypeNode(node)) {
      const texts = node.types.map((part) =>
        ts.isLiteralTypeNode(part) && ts.isStringLiteral(part.literal)
          ? `'${map(part.literal.text)}'`
          : part.getText(),
      );
      if (texts.every((text) => /^('[^']*'|string|undefined|null)$/.test(text))) {
        const text = [...new Set(texts)].join(' | ');
        if (text !== node.getText()) edits.push({ start: node.getStart(), end: node.end, text });
      } else fail();
    } else if (
      ts.isTypeReferenceNode(node) &&
      node.typeName.getText() === 'Record' &&
      node.typeArguments?.length === 2
    ) {
      type(node.typeArguments[1]);
    } else if (
      ts.isTypeLiteralNode(node) &&
      node.members.every((member) => ts.isIndexSignatureDeclaration(member))
    ) {
      for (const member of node.members)
        type((member as typescript.IndexSignatureDeclaration).type);
    } else fail();
  };

  const object = (node: typescript.Expression | undefined): void => {
    const inner = node && bare(node);
    if (!inner || !ts.isObjectLiteralExpression(inner)) return fail();
    for (const property of inner.properties) {
      if (ts.isPropertyAssignment(property)) value(property.initializer);
      else fail();
    }
  };

  /** `x as const` is `x`. */
  const bare = (node: typescript.Expression): typescript.Expression => {
    if (ts.isParenthesizedExpression(node)) return bare(node.expression);
    if (ts.isAsExpression(node) && node.type.getText() === 'const') return bare(node.expression);
    return node;
  };

  /** An object looked something up in: declared once, and read here only. */
  const lookup = (of: typescript.Expression): void => {
    const own =
      ts.isPropertyAccessExpression(of) && of.expression.kind === ts.SyntaxKind.ThisKeyword;
    const key = own ? of.name : of;
    if (!ts.isIdentifier(key) || mentions(key.text) !== 2) return fail();
    let found: typescript.PropertyDeclaration | typescript.VariableDeclaration | undefined;
    const visit = (node: Node): void => {
      if (own && ts.isPropertyDeclaration(node) && node.name.getText() === key.text) found = node;
      if (!own && ts.isVariableDeclaration(node) && node.name.getText() === key.text) found = node;
      ts.forEachChild(node, visit);
    };
    visit(file);
    if (!found) return fail();
    type(found.type);
    object(found.initializer);
  };

  /** Rewrites what an expression comes out as, and says whether that can be nothing. */
  const value = (given: typescript.Expression): boolean => {
    const node = bare(given);
    if (ts.isConditionalExpression(node)) {
      const [yes, no] = [value(node.whenTrue), value(node.whenFalse)];
      return yes || no;
    }
    if (
      ts.isBinaryExpression(node) &&
      (node.operatorToken.kind === ts.SyntaxKind.BarBarToken ||
        node.operatorToken.kind === ts.SyntaxKind.QuestionQuestionToken)
    ) {
      value(node.left);
      return value(node.right);
    }
    if (ts.isStringLiteralLike(node)) {
      rewrite(node);
      return false;
    }
    if (ts.isElementAccessExpression(node)) lookup(node.expression);
    else if (
      node.kind !== ts.SyntaxKind.NullKeyword &&
      !(ts.isIdentifier(node) && node.text === 'undefined')
    ) {
      fail();
    }
    return true;
  };

  const run = (fn: typescript.FunctionLikeDeclaration): boolean => {
    type(fn.type);
    const { body } = fn;
    if (!body) {
      fail();
      return false;
    }
    if (!ts.isBlock(body)) return value(body);
    let empty = !ends(ts, body);
    const visit = (node: Node): void => {
      if (ts.isFunctionLike(node)) return;
      if (ts.isReturnStatement(node)) {
        if (!node.expression || value(node.expression)) empty = true;
      } else ts.forEachChild(node, visit);
    };
    visit(body);
    return empty;
  };

  // The declaration itself, and nothing besides: anything else that reads it wants the old names.
  if (mentions(name) !== 1) return null;
  const member = owner.members.find((m) => m.name?.getText() === name);
  if (!member) return null;
  if (ts.isMethodDeclaration(member) && as === 'call') mayBeEmpty = run(member);
  else if (ts.isGetAccessorDeclaration(member) && as === 'read') mayBeEmpty = run(member);
  else if (ts.isPropertyDeclaration(member) && member.initializer) {
    const made = bare(member.initializer);
    if (as === 'lookup') {
      type(member.type);
      object(made);
    } else if (as === 'call' && !member.type) {
      const fn =
        ts.isCallExpression(made) && made.expression.getText() === 'computed' && !made.typeArguments
          ? made.arguments[0]
          : made;
      if (ts.isArrowFunction(fn) || ts.isFunctionExpression(fn)) mayBeEmpty = run(fn);
      else return null;
    } else return null;
  } else return null;
  return possible ? { edits, mayBeEmpty } : null;
}

/** Whether nothing runs past the end of a statement. */
function ends(ts: Ts, node: typescript.Statement | undefined): boolean {
  if (!node) return false;
  if (ts.isReturnStatement(node) || ts.isThrowStatement(node)) return true;
  if (ts.isBlock(node)) return ends(ts, node.statements[node.statements.length - 1]);
  if (ts.isIfStatement(node)) return ends(ts, node.thenStatement) && ends(ts, node.elseStatement);
  if (!ts.isSwitchStatement(node)) return false;
  const { clauses } = node.caseBlock;
  // A `case` with nothing in it falls into the next one.
  return (
    clauses.some((clause) => ts.isDefaultClause(clause)) &&
    clauses.every(
      ({ statements }, i) =>
        (!statements.length && i < clauses.length - 1) ||
        ends(ts, statements[statements.length - 1]),
    )
  );
}
