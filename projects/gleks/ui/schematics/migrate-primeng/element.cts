import type * as ng from '@angular/compiler';
import { Attrs, type Attr } from './attrs.cjs';
import type { Expressions } from './expressions.cjs';
import { KIN } from './members.cjs';
import type { Template } from './template.cjs';

/** An element of the template, with its attributes open for editing. One object per node. */
export class El {
  readonly attrs: Attrs;
  /** PrimeNG's tag in one spelling: `p-inputNumber` and `p-input-number` are `p-inputnumber`. */
  readonly tag: string;
  /** What a person still has to do, written as comments in front of the element. */
  readonly todos: string[] = [];
  /** Set once a rule has turned this into a component of this library. */
  converted = false;
  /** The tag it was written back under, when it was. */
  now: string | null = null;

  private readonly tail: string;
  /** The attributes as they came in, to tell whether a rule touched them. */
  private readonly original: string;
  /** The tag as it was typed: the parser calls an `<svg>` `:svg:svg`. */
  private readonly typed: string;

  constructor(
    readonly node: ng.Element,
    readonly template: Template,
  ) {
    const { source } = template;
    const start = node.startSourceSpan.start.offset;
    this.typed = /^[^\s/>]+/.exec(source.slice(start + 1))?.[0] ?? node.name;
    let at = start + 1 + this.typed.length;
    const raw = node.attrs.map((attr) => {
      const span = attr.sourceSpan;
      const from = source.slice(at, span.start.offset);
      const text = source.slice(span.start.offset, span.end.offset);
      at = span.end.offset;
      // `<a b="1"c="2">` is legal; written back it needs its space.
      return { space: /\s$/.test(from) ? from : ' ', text };
    });
    this.attrs = new Attrs(raw);
    this.original = String(this.attrs);
    this.tail = source.slice(at, node.startSourceSpan.end.offset);
    this.tag = normalizeTag(node.name);
  }

  get is(): Expressions {
    return this.template.expressions;
  }

  /** The closing tag. A self-closed element has one too, in the place of its own opening tag. */
  private get closing(): ng.ParseSourceSpan | null {
    const { endSourceSpan: end, startSourceSpan: start } = this.node;
    return end && end.start.offset >= start.end.offset ? end : null;
  }

  /** Its line in the file. */
  get line(): number {
    return this.template.lineOf(this);
  }

  // --- Children ---------------------------------------------------------------

  /** The direct child elements that are still to be rendered. */
  elements(): El[] {
    return this.node.children
      .filter((child) => this.template.isElement(child) && !this.template.isOmitted(child))
      .map((child) => this.template.el(child as ng.Element));
  }

  /** Every element inside, at any depth, blocks included. */
  descendants(): El[] {
    return this.template.elementsIn(this.node.children);
  }

  /** The direct `<ng-template>` for one of PrimeNG's slots, as `pTemplate="name"` or `#name`. */
  slot(...names: string[]): El | undefined {
    return this.elements().find((child) => {
      if (child.tag !== 'ng-template') return false;
      const given = child.slotName();
      return given !== null && names.includes(given);
    });
  }

  slotName(): string | null {
    if (this.node.name !== 'ng-template') return null;
    const named = this.is.literal(this.attrs.get('pTemplate'));
    return String(named ?? this.attrs.refs()[0]?.name ?? '').toLowerCase() || null;
  }

  /** Takes a slot out of the content and hands it over. */
  takeSlot(...names: string[]): El | undefined {
    const slot = this.slot(...names);
    if (slot) slot.omit();
    return slot;
  }

  /** A `let-` variable's name in a slot, by what it is bound to; the bare one is `''`. */
  variable(of = ''): string | undefined {
    const attr = this.attrs.list.find(
      (a) => a.name.startsWith('let-') && (a.value ?? '').trim() === of,
    );
    return attr?.name.slice('let-'.length);
  }

  /** Flags the slots no rule took: nothing would render them. */
  leftoverSlots(): void {
    for (const child of this.elements()) {
      const name = child.slotName();
      if (name) child.todo(`the "${name}" template has no counterpart here: move its content`);
    }
  }

  omit(): void {
    this.template.omit(this.node);
  }

  /** The converted content, whitespace and all. */
  inner(): string {
    return this.template.renderChildren(this.node);
  }

  /**
   * The content as one line of text, for an input that takes a string: text, interpolations, and
   * inline elements that only carry emphasis. `null` when there is anything else in it.
   */
  text(exact = false): string | null {
    return this.template.textOf(this.node.children, exact);
  }

  // --- Talking to the person --------------------------------------------------

  todo(message: string): void {
    if (this.todos.includes(message)) return;
    this.todos.push(message);
    this.template.note('todo', this, message);
  }

  /** Converted, but something may differ. Goes to the report only. */
  check(message: string): void {
    this.template.note('check', this, message);
  }

  /** Not converted, and it still works. Goes to the report only. */
  leave(message: string): null {
    this.template.note('left', this, message);
    return null;
  }

  /** Not converted, and it will not be by a tool. */
  stuck(message: string): null {
    this.todo(message);
    return null;
  }

  // --- Attributes -------------------------------------------------------------

  /** Drops what only changed the appearance. The report counts it. */
  dropLooks(...names: string[]): void {
    for (const name of names) {
      const attr = this.attrs.take(name);
      if (attr && !this.is.isOff(attr)) this.template.report.look(name);
    }
  }

  /** Drops what did something and has no counterpart, and says so. */
  dropFeatures(...names: string[]): void {
    const lost: string[] = [];
    for (const name of names) {
      const attr = this.attrs.take(name) ?? this.attrs.takeEvent(name);
      if (attr && (attr.kind === 'output' || !this.is.isOff(attr))) {
        lost.push(attr.kind === 'output' ? `${show(attr)}="${attr.value}"` : show(attr));
      }
    }
    if (lost.length) this.todo(`no counterpart for ${lost.join(', ')}`);
  }

  /** A number written as plain text has to be bound: the inputs here take numbers, not strings. */
  number(from: string, to = from): void {
    const attr = this.attrs.rename(from, to);
    if (attr?.kind === 'static' && /^-?[\d.]+$/.test(attr.value ?? '')) attr.kind = 'input';
  }

  /** Its `#ref`, or one it is given for something else to read it by. */
  refName(wanted: string): string {
    const own = this.attrs.refs().find(({ value }) => value === null);
    if (own) return own.name;
    const taken = new Set(
      this.template.all().flatMap((el) => el.attrs.refs().map(({ name }) => name)),
    );
    let name = wanted;
    for (let i = 2; taken.has(name) || this.template.reads(name); i++) name = `${wanted}${i}`;
    this.attrs.list.unshift({ kind: 'ref', name, value: null, space: ' ' });
    return name;
  }

  use(entry: string, ...names: string[]): void {
    for (const name of names) this.template.uses.set(name, entry);
  }

  // --- Output -----------------------------------------------------------------

  /** Writes the element back under another tag, with the attributes as they now are. */
  emit(tag: string, inner = this.inner()): string {
    this.converted = true;
    this.now = tag;
    return this.write(tag, inner);
  }

  /** The element as it was, apart from its attributes and what is inside it. */
  unchanged(): string {
    const { node, template } = this;
    if (String(this.attrs) === this.original) {
      const cut = (span: { start: { offset: number }; end: { offset: number } }): string =>
        template.source.slice(span.start.offset, span.end.offset);
      return cut(node.startSourceSpan) + this.inner() + (this.closing ? cut(this.closing) : '');
    }
    return this.write(this.typed, this.inner());
  }

  private write(tag: string, inner: string): string {
    this.checkRefs();
    const { node } = this;
    const open = `<${tag}${this.attrs}`;
    const multiline = this.tail.includes('\n') ? this.tail.replace(/\/?>$/, '').trimEnd() : '';
    const gap = this.tail.includes('\n')
      ? `${multiline}${this.tail.match(/\s*(?=\/?>$)/)?.[0] ?? ''}`
      : '';
    const ended = this.closing;
    const selfClosed = this.tail.trimEnd().endsWith('/>');
    if (!inner && (selfClosed || !ended)) {
      if (tag === this.typed && !selfClosed) return `${open}${gap}>`;
      if (tag !== this.typed && !tag.includes('-')) return `${open}></${tag}>`;
      return `${open}${gap || ' '}/>`;
    }
    return `${open}${gap}>${inner}</${tag}>`;
  }

  /** A `#ref` now points at another component: worth saying where the template reads it. */
  private checkRefs(): void {
    // Where the members are known they are rewritten, and the compiler names the rest.
    if (!this.converted || KIN[this.now ?? '']) return;
    for (const { name, value } of this.attrs.refs()) {
      if (value === null && this.template.reads(name)) {
        this.todo(`#${name} is a different component now: check what reads it`);
      }
    }
  }
}

export function normalizeTag(name: string): string {
  return /^p-/i.test(name) ? `p-${name.slice(2).replaceAll('-', '').toLowerCase()}` : name;
}

export function show(attr: Attr): string {
  const marks = { static: ['', ''], input: ['[', ']'], output: ['(', ')'], both: ['[(', ')]'] };
  const [open, close] = marks[attr.kind as keyof typeof marks] ?? ['', ''];
  return `${open}${attr.name}${close}`;
}
