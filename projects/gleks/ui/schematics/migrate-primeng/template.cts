import type * as ng from '@angular/compiler';
import { El } from './element.cjs';
import { Expressions, type MemberUse } from './expressions.cjs';
import { KIN, applyEdits, memberEdits, type Edit, type Kin } from './members.cjs';
import type { Parsers } from './parsers.cjs';
import type { EntryKind, Report } from './report.cjs';

/** Turns one element into this library's markup, or returns `null` to leave the element alone. */
export type Rule = (el: El) => string | null;

export interface RuleSet {
  /** By normalised tag. */
  tags: ReadonlyMap<string, Rule>;
  /** For any element, before its own rule: directives such as `pTooltip`. */
  directives: readonly ((el: El) => void)[];
  /** For an element whose tag is not PrimeNG's: `<input pInputText>`. `undefined` is "not mine". */
  natives: readonly ((el: El) => string | null | undefined)[];
  /** Run over the whole tree first, for a rule that takes something from a sibling. */
  prepare: readonly ((el: El) => void)[];
}

export interface TemplateContext {
  file: string;
  /** The line the template starts on, for an inline one. */
  line: number;
  parsers: Parsers;
  rules: RuleSet;
  report: Report;
  /** Members of the component that hold a signal: `[(visible)]="editing"` reads as `editing()`. */
  signals: ReadonlySet<string>;
  /** The component's class, for the few rules that read it. */
  owner: Owner;
}

/** A member of the class whose strings a template now needs in other words. */
export interface Restated {
  edits: readonly Edit[];
  /** It can come out as nothing. */
  mayBeEmpty: boolean;
}

export interface Owner {
  /** The source of the class. */
  text: string;
  restate(name: string, as: MemberUse, map: (value: string) => string): Restated | null;
}

const INLINE = new Set(['span', 'b', 'strong', 'em', 'small', 'bdi']);

/**
 * One template. It is written out again from the parsed tree rather than patched, so a rule can
 * move things around, and every node no rule touched comes out exactly as it was.
 *
 * The tree is the compiler's HTML tree and not `parseTemplate`'s: that one has already taken
 * `*ngIf` and `@if` apart into nodes that cannot be written back.
 */
export class Template {
  readonly uses = new Map<string, string>();
  readonly expressions: Expressions;
  readonly report: Report;
  readonly signals: ReadonlySet<string>;

  /** Fields whose wrapper gave them their width, so they keep filling it. */
  readonly fills = new Set<El>();
  /** Parts a rule for their parent has cleared for conversion: they mean nothing on their own. */
  readonly allowed = new Set<El>();
  /** Content a wrapper hands to the field it held: the icons of a `p-iconfield`. */
  readonly content = new Map<El, string>();

  private readonly wrappers = new Map<ng.Node, El>();
  private readonly omitted = new Set<ng.Node>();
  /** What `convert` wrote, and whether any rule had a part in it. */
  output = '';
  converted = false;

  /** Members whose strings change with this template, by name. */
  readonly restated = new Map<string, Restated>();

  private readonly replaced = new Map<ng.Node, () => string>();
  private readonly parents = new Map<ng.Node, ng.Node>();
  private readonly done: string[] = [];
  private roots: readonly ng.Node[] = [];

  constructor(
    readonly source: string,
    private readonly context: TemplateContext,
  ) {
    this.expressions = new Expressions(context.parsers.ts);
    this.report = context.report;
    this.signals = context.signals;
  }

  /** The new template, or `null` when it does not parse. */
  convert(): string | null {
    const { ng } = this.context.parsers;
    const { rootNodes, errors } = new ng.HtmlParser().parse(this.source, this.context.file, {
      tokenizeBlocks: true,
      tokenizeLet: true,
      tokenizeExpansionForms: true,
    });
    if (errors.length) {
      this.report.add({
        kind: 'left',
        file: this.context.file,
        line: this.context.line + errors[0].span.start.line,
        subject: 'template',
        message: 'it does not parse, so nothing in it was touched',
      });
      return null;
    }
    this.roots = rootNodes;
    this.adopt(rootNodes);
    for (const el of this.elementsIn(rootNodes)) {
      for (const prepare of this.context.rules.prepare) prepare(el);
    }
    const out = this.renderAll(rootNodes, 0, this.source.length);
    for (const tag of this.done) this.report.count(tag);
    this.settle();
    this.output = this.renameMembers(out);
    this.converted = out !== this.source;
    return out;
  }

  // --- What became of it --------------------------------------------------------

  /** PrimeNG's tags that are all converted, and those with one that is not. */
  readonly gone = new Set<string>();
  readonly left = new Set<string>();

  private settle(): void {
    for (const el of this.elementsIn(this.roots)) {
      if (el.tag.startsWith('p-')) (el.converted ? this.gone : this.left).add(el.tag);
    }
    for (const tag of this.left) this.gone.delete(tag);
  }

  /** The elements that have a `#ref` and were converted. A name two kinds have is left out. */
  refs(): ReadonlyMap<string, { now: string; native: boolean }> {
    const found = new Map<string, { now: string; native: boolean } | null>();
    for (const el of this.elementsIn(this.roots)) {
      for (const { name, value } of el.attrs.refs()) {
        if (value !== null) continue;
        const now = el.now?.startsWith('gog-') ? el.now : null;
        const same = !found.has(name) || found.get(name)?.now === now;
        found.set(name, now && same ? { now, native: !el.tag.startsWith('p-') } : null);
      }
    }
    return new Map([...found].flatMap(([name, at]) => (at ? [[name, at] as const] : [])));
  }

  /** Whether every element with this `#ref` has this tag, and there is one. */
  isRefOf(ref: string, tag: string): boolean {
    const held = this.elementsIn(this.roots).filter((el) =>
      el.attrs.refs().some(({ name, value }) => name === ref && value === null),
    );
    return held.length > 0 && held.every((el) => el.tag === tag);
  }

  /** `pop.hide()` in a handler, after `#pop` became a component that calls it `close()`. */
  private renameMembers(out: string): string {
    const kin = new Map<string, Kin>();
    for (const [name, { now }] of this.refs()) if (KIN[now]) kin.set(name, KIN[now]);
    if (!kin.size) return out;
    const { ng, ts } = this.context.parsers;
    const edits: Edit[] = [];
    const read = (text: string, at: number, statements = false): void => {
      // An object literal on its own would read as a block.
      const code = statements ? ` ${text}\n` : `(${text}\n)`;
      const file = ts.createSourceFile('e.ts', code, ts.ScriptTarget.Latest, true);
      for (const edit of memberEdits(ts, file, (name, own) => (own ? undefined : kin.get(name)))) {
        edits.push({ ...edit, start: edit.start - 1 + at, end: edit.end - 1 + at });
      }
    };
    const walk = (nodes: readonly ng.Node[]): void => {
      for (const node of nodes) {
        if (node instanceof ng.Text) {
          const start = this.startOf(node);
          const text = out.slice(start, node.sourceSpan.end.offset);
          for (const found of text.matchAll(/\{\{([\s\S]*?)\}\}/g)) {
            read(found[1], start + found.index + 2);
          }
        } else if (node instanceof ng.LetDeclaration) {
          read(node.value, node.valueSpan.start.offset);
        } else if (node instanceof ng.Block) {
          for (const { expression, sourceSpan } of node.parameters) {
            read(expression, sourceSpan.start.offset);
          }
        } else if (node instanceof ng.Element) {
          for (const { name, sourceSpan } of node.attrs) {
            if (!/^[[(*]/.test(name)) continue;
            const start = sourceSpan.start.offset;
            const found = /^[^=]*=\s*(["'])([\s\S]*)\1$/.exec(
              out.slice(start, sourceSpan.end.offset),
            );
            if (!found) continue;
            read(found[2], sourceSpan.end.offset - 1 - found[2].length, name.startsWith('('));
          }
        }
        walk(this.childrenOf(node));
      }
    };
    const options = { tokenizeBlocks: true, tokenizeLet: true, tokenizeExpansionForms: true };
    const { rootNodes, errors } = new ng.HtmlParser().parse(out, this.context.file, options);
    if (errors.length) return out;
    walk(rootNodes);
    return applyEdits(out, edits);
  }

  /**
   * Whether the strings `leaf` comes out as can be changed where the class writes them: it is a
   * member of the class, and nothing in the template reads it but this attribute of this tag.
   */
  restate(
    el: El,
    attribute: string,
    leaf: string,
    map: (value: string) => string,
  ): Restated | null {
    const member = this.expressions.memberOf(leaf);
    if (!member) return null;
    const known = this.restated.get(member.name);
    if (known) return known;
    const count = (text: string): number =>
      [
        ...text.matchAll(
          new RegExp(`(?<![\\w$])${member.name.replace(/\$/g, '\\$')}(?![\\w$])`, 'g'),
        ),
      ].length;
    const ours = this.written.get(`${el.tag} ${attribute}`) ?? [];
    if (count(this.source) !== ours.reduce((sum, value) => sum + count(value), 0)) return null;
    const found = this.context.owner.restate(member.name, member.as, map);
    if (!found) return null;
    this.restated.set(member.name, found);
    el.check(
      `${member.name} in the class gives this library's names now ("warning", not "warn"): a test of it has to as well`,
    );
    return found;
  }

  // --- Reading ----------------------------------------------------------------

  /** What each `tag attribute` was bound to, before any rule took it. */
  private readonly written = new Map<string, string[]>();

  private adopt(nodes: readonly ng.Node[], parent?: ng.Node): void {
    for (const node of nodes) {
      if (parent) this.parents.set(node, parent);
      if (this.isElement(node)) {
        const el = this.el(node);
        for (const { name, value } of el.attrs.list) {
          const key = `${el.tag} ${name}`;
          this.written.set(key, [...(this.written.get(key) ?? []), value ?? '']);
        }
      }
      this.adopt(this.childrenOf(node), node);
    }
  }

  /** The element or block a node is in, or `null` at the top. */
  parentOf(node: ng.Node): ng.Node | null {
    return this.parents.get(node) ?? null;
  }

  /** The nodes a node stands among, itself included. */
  siblingsOf(node: ng.Node): readonly ng.Node[] {
    const parent = this.parentOf(node);
    return parent ? this.childrenOf(parent) : this.roots;
  }

  /** Every element of the template. */
  all(): El[] {
    return this.elementsIn(this.roots);
  }

  /** Whether this run has a rule for the tag. */
  converts(tag: string): boolean {
    return this.context.rules.tags.has(tag);
  }

  /** The source of the component's class. */
  get classText(): string {
    return this.context.owner.text;
  }

  el(node: ng.Element): El {
    let el = this.wrappers.get(node);
    if (!el) this.wrappers.set(node, (el = new El(node, this)));
    return el;
  }

  isElement(node: ng.Node): node is ng.Element {
    return node instanceof this.context.parsers.ng.Element;
  }

  isBlock(node: ng.Node): node is ng.Block {
    return node instanceof this.context.parsers.ng.Block;
  }

  isText(node: ng.Node): node is ng.Text {
    return node instanceof this.context.parsers.ng.Text;
  }

  isComment(node: ng.Node): boolean {
    return node instanceof this.context.parsers.ng.Comment;
  }

  elementsIn(nodes: readonly ng.Node[]): El[] {
    return nodes.flatMap((node) => [
      ...(this.isElement(node) ? [this.el(node)] : []),
      ...this.elementsIn(this.childrenOf(node)),
    ]);
  }

  /** What is there besides whitespace and comments. */
  significant(nodes: readonly ng.Node[]): ng.Node[] {
    return nodes.filter(
      (node) =>
        !this.omitted.has(node) &&
        !this.isComment(node) &&
        !(this.isText(node) && !this.raw(node).trim()),
    );
  }

  raw(node: ng.Node): string {
    return this.source.slice(this.startOf(node), node.sourceSpan.end.offset);
  }

  /** Whether there is text anywhere inside, interpolations included. */
  hasText(nodes: readonly ng.Node[]): boolean {
    return nodes.some((node) =>
      this.isText(node) ? this.raw(node).trim() !== '' : this.hasText(this.childrenOf(node)),
    );
  }

  /**
   * The text of some nodes, or `null` when they are more than text. An inline element counts as
   * text when it has no attributes, or, unless `exact`, only a class or a style.
   */
  textOf(nodes: readonly ng.Node[], exact = false): string | null {
    const parts: string[] = [];
    for (const node of nodes) {
      if (this.omitted.has(node) || this.isComment(node)) continue;
      if (this.isText(node)) parts.push(this.raw(node));
      else if (
        this.isElement(node) &&
        INLINE.has(node.name) &&
        this.isPlain(this.el(node), exact)
      ) {
        const inner = this.textOf(node.children, exact);
        if (inner === null) return null;
        parts.push(inner);
      } else return null;
    }
    return parts.join('').replace(/\s+/g, ' ').trim();
  }

  private isPlain(el: El, exact: boolean): boolean {
    return el.attrs.list.every(
      (a) => !exact && a.kind === 'static' && (a.name === 'class' || a.name === 'style'),
    );
  }

  /** Whether the template mentions a name anywhere but where a `#ref` declares it. */
  reads(name: string): boolean {
    const mention = new RegExp(`(?<![\\w#$.-])${name.replace(/\$/g, '\\$')}(?![\\w$-])`);
    return mention.test(this.source);
  }

  /** The template's `<label>` this is true of, when there is exactly one. */
  onlyLabel(matches: (label: El) => boolean): El | undefined {
    const labels = this.elementsIn(this.roots).filter(
      (other) => other.node.name === 'label' && !this.omitted.has(other.node) && matches(other),
    );
    return labels.length === 1 ? labels[0] : undefined;
  }

  // --- Writing ----------------------------------------------------------------

  omit(node: ng.Node): void {
    this.omitted.add(node);
  }

  /** Writes `make()` where a node stood. The comments of `el` go in front of it. */
  replace(node: ng.Node, el: El, make: () => string): void {
    this.replaced.set(node, () => {
      const text = make();
      this.done.push(el.tag);
      return this.comments(el, node) + text;
    });
  }

  isOmitted(node: ng.Node): boolean {
    return this.omitted.has(node);
  }

  note(kind: EntryKind, el: El, message: string): void {
    this.report.add({
      kind,
      file: this.context.file,
      line: this.lineOf(el),
      subject: el.tag,
      message,
    });
  }

  lineOf(el: El): number {
    return this.context.line + el.node.startSourceSpan.start.line;
  }

  renderChildren(parent: ng.Element): string {
    if (!parent.children.length && !parent.endSourceSpan) return '';
    const start = parent.startSourceSpan.end.offset;
    const end = parent.endSourceSpan?.start.offset ?? parent.sourceSpan.end.offset;
    return end <= start ? '' : this.renderAll(parent.children, start, end);
  }

  renderNodes(nodes: readonly ng.Node[]): string {
    if (!nodes.length) return '';
    return this.renderAll(
      nodes,
      this.startOf(nodes[0]),
      nodes[nodes.length - 1].sourceSpan.end.offset,
    );
  }

  private renderAll(nodes: readonly ng.Node[], start: number, end: number): string {
    let out = '';
    let at = start;
    for (const node of nodes) {
      const from = this.startOf(node);
      if (from < at) continue;
      out += this.source.slice(at, from);
      at = node.sourceSpan.end.offset;
      if (this.omitted.has(node)) {
        // The line it stood on goes with it.
        out = out.replace(/\n[ \t]*$/, '');
        continue;
      }
      out += this.render(node);
    }
    return out + this.source.slice(at, end);
  }

  private render(node: ng.Node): string {
    const made = this.replaced.get(node);
    if (made) return made();
    if (this.isElement(node)) return this.renderElement(this.el(node));
    const children = this.childrenOf(node);
    return this.renderAll(children, this.startOf(node), node.sourceSpan.end.offset);
  }

  /** For an element a rule takes apart itself, so it never gets to `renderElement`. */
  applyDirectives(el: El): void {
    for (const directive of this.context.rules.directives) directive(el);
  }

  private renderElement(el: El): string {
    const { rules } = this.context;
    this.applyDirectives(el);
    let out: string | null | undefined = rules.tags.get(el.tag)?.(el);
    if (out === undefined) {
      for (const native of rules.natives) {
        out = native(el);
        if (out !== undefined) break;
      }
    }
    if (typeof out === 'string')
      this.done.push(el.tag.startsWith('p-') ? el.tag : `<${el.node.name}>`);
    else out = el.unchanged();
    return this.comments(el) + out;
  }

  /** The `TODO` comments, in front of the element and at its indent. Running twice adds none. */
  private comments(el: El, at: ng.Node = el.node): string {
    const start = this.startOf(at);
    const before = this.source.slice(0, start);
    const indent = /(?:^|\n)([ \t]*)$/.exec(before)?.[1];
    return el.todos
      .map((todo) => `<!-- TODO(gog-migrate): ${todo.replaceAll('--', '- -')} -->`)
      .filter((comment) => !before.trimEnd().endsWith(comment))
      .map((comment) => comment + (indent === undefined ? ' ' : `\n${indent}`))
      .join('');
  }

  private childrenOf(node: ng.Node): readonly ng.Node[] {
    const { ng } = this.context.parsers;
    if (node instanceof ng.Element || node instanceof ng.Block) return node.children;
    if (node instanceof ng.Expansion) return node.cases;
    if (node instanceof ng.ExpansionCase) return node.expression;
    return [];
  }

  private startOf(node: ng.Node): number {
    // Text spans skip their leading whitespace; `fullStart` does not.
    return (node.sourceSpan.fullStart ?? node.sourceSpan.start).offset;
  }
}
