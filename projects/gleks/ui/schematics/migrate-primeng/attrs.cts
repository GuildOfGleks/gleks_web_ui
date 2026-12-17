/** How an attribute is written: plain, `[x]`, `(x)`, `[(x)]`, `*x` or `#x`. */
export type AttrKind = 'static' | 'input' | 'output' | 'both' | 'structural' | 'ref';

const WRAP: Record<AttrKind, [string, string]> = {
  static: ['', ''],
  input: ['[', ']'],
  output: ['(', ')'],
  both: ['[(', ')]'],
  structural: ['*', ''],
  ref: ['#', ''],
};

export interface Attr {
  kind: AttrKind;
  name: string;
  /** The text between the quotes, as written; `null` when there is no `=`. */
  value: string | null;
  /** The whitespace in front of it. */
  space: string;
}

/** A start tag's attributes, edited by name and written back in the order and layout they had. */
export class Attrs {
  readonly list: Attr[] = [];

  /** `raw` is each attribute's source text with the whitespace in front of it. */
  constructor(raw: { space: string; text: string }[]) {
    for (const { space, text } of raw) this.list.push({ ...read(text), space });
  }

  /** The attribute that gives a value: plain, `[x]` or `[(x)]`. */
  get(name: string): Attr | undefined {
    return this.list.find(
      (a) => a.name === name && (a.kind === 'static' || a.kind === 'input' || a.kind === 'both'),
    );
  }

  event(name: string): Attr | undefined {
    return this.list.find((a) => a.name === name && a.kind === 'output');
  }

  has(name: string): boolean {
    return this.get(name) !== undefined;
  }

  refs(): Attr[] {
    return this.list.filter((a) => a.kind === 'ref');
  }

  structural(): Attr | undefined {
    return this.list.find((a) => a.kind === 'structural');
  }

  remove(attr: Attr | undefined): Attr | undefined {
    const at = attr ? this.list.indexOf(attr) : -1;
    if (at >= 0) this.list.splice(at, 1);
    return attr;
  }

  /** Takes an attribute out and hands it over. */
  take(name: string): Attr | undefined {
    return this.remove(this.get(name));
  }

  takeEvent(name: string): Attr | undefined {
    return this.remove(this.event(name));
  }

  rename(from: string, to: string): Attr | undefined {
    const attr = this.get(from);
    if (attr) attr.name = to;
    return attr;
  }

  set(name: string, value: string | null = null): void {
    this.put('static', name, value);
  }

  bind(name: string, expression: string): void {
    this.put('input', name, expression);
  }

  /** Adds a handler, after the one already there for the same event. */
  on(name: string, statement: string): void {
    const existing = this.event(name);
    if (existing) {
      existing.value = `${(existing.value ?? '').trim().replace(/;$/, '')}; ${statement}`;
    } else {
      this.put('output', name, statement);
    }
  }

  put(kind: AttrKind, name: string, value: string | null): void {
    const existing = this.list.find(
      (a) => a.name === name && (a.kind === kind || (kind !== 'output' && this.get(name) === a)),
    );
    if (existing) {
      existing.kind = kind;
      existing.value = value;
      return;
    }
    const last = this.list[this.list.length - 1]?.space ?? ' ';
    this.list.push({ kind, name, value, space: last.includes('\n') ? last : ' ' });
  }

  /** Adds static classes to the ones there are. */
  addClass(value: string): void {
    const current = this.list.find((a) => a.kind === 'static' && a.name === 'class');
    if (current) current.value = `${current.value ?? ''} ${value}`.trim();
    else if (value.trim()) {
      const last = this.list[0]?.space ?? ' ';
      this.list.push({ kind: 'static', name: 'class', value: value.trim(), space: last });
    }
  }

  classes(): string[] {
    const attr = this.list.find((a) => a.kind === 'static' && a.name === 'class');
    return (attr?.value ?? '').split(/\s+/).filter(Boolean);
  }

  setClasses(classes: string[]): void {
    const attr = this.list.find((a) => a.kind === 'static' && a.name === 'class');
    if (!attr) this.addClass(classes.join(' '));
    else if (classes.length) attr.value = classes.join(' ');
    else this.remove(attr);
  }

  toString(): string {
    return this.list.map((a) => a.space + write(a)).join('');
  }
}

export function write({ kind, name, value }: Attr): string {
  const [open, close] = WRAP[kind];
  const head = `${open}${name}${close}`;
  if (value === null) return head;
  if (!value.includes('"')) return `${head}="${value}"`;
  if (!value.includes("'")) return `${head}='${value}'`;
  return `${head}="${value.replaceAll('"', '&quot;')}"`;
}

function read(text: string): Omit<Attr, 'space'> {
  const eq = text.indexOf('=');
  const head = (eq < 0 ? text : text.slice(0, eq)).trim();
  let value: string | null = null;
  if (eq >= 0) {
    value = text.slice(eq + 1).trim();
    const quote = value[0];
    if ((quote === '"' || quote === "'") && value.endsWith(quote)) value = value.slice(1, -1);
  }
  for (const kind of ['both', 'input', 'output', 'structural', 'ref'] as const) {
    const [open, close] = WRAP[kind];
    if (head.startsWith(open) && head.endsWith(close)) {
      return { kind, name: head.slice(open.length, head.length - close.length), value };
    }
  }
  return { kind: 'static', name: head, value };
}
