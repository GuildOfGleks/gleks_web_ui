/** What happened to one piece of markup. */
export type EntryKind = 'todo' | 'left' | 'check';

export interface Entry {
  kind: EntryKind;
  file: string;
  line: number;
  /** The tag or attribute it is about, as the app wrote it. */
  subject: string;
  message: string;
}

/** Collects what a run did, and writes it out for the person who has to finish the job. */
export class Report {
  readonly entries: Entry[] = [];
  readonly converted = new Map<string, number>();
  readonly looks = new Map<string, number>();
  readonly files = new Set<string>();
  /** Stylesheets that name classes of PrimeNG's markup, with the classes. */
  readonly styles = new Map<string, ReadonlySet<string>>();
  /** A `gog-dialog` was written, and it draws through an outlet the app has to have. */
  needsOutlet = false;

  add(entry: Entry): void {
    this.entries.push(entry);
  }

  count(tag: string): void {
    this.converted.set(tag, (this.converted.get(tag) ?? 0) + 1);
  }

  look(name: string): void {
    this.looks.set(name, (this.looks.get(name) ?? 0) + 1);
  }

  get total(): number {
    return [...this.converted.values()].reduce((sum, n) => sum + n, 0);
  }

  of(kind: EntryKind): Entry[] {
    return this.entries.filter((entry) => entry.kind === kind);
  }

  toMarkdown(): string {
    const out = [
      '# PrimeNG to @guildofgleks/ui',
      '',
      `Converted ${this.total} elements in ${this.files.size} files. ` +
        `${this.of('todo').length} places need a person, ${this.of('left').length} were left as they were.`,
      '',
      'Build the app next: what the types can catch, they will. What each component is here, recipes for what has no',
      'counterpart and tokens for `.p-*` rules are in `node_modules/@guildofgleks/ui/PRIMENG.md`.',
      '',
    ];
    if (this.needsOutlet) {
      out.push(
        'The dialogs need one `<gog-dynamic-dialog />` in the root component, from `@guildofgleks/ui/dialog`.',
        '',
      );
    }
    if (this.converted.size) {
      out.push('## Converted', '', '| PrimeNG | Count |', '| --- | --- |');
      for (const [tag, n] of ranked(this.converted)) out.push(`| \`${tag}\` | ${n} |`);
      out.push('');
    }
    this.section(
      out,
      'todo',
      'To finish by hand',
      'Search the templates for `TODO(gog-migrate)`. The lines here are those before the run.',
    );
    this.section(
      out,
      'left',
      'Left as PrimeNG',
      'These still work: both libraries can run in one app.',
    );
    this.section(out, 'check', 'Worth a look', 'Converted, with something that may differ.');
    if (this.looks.size) {
      out.push(
        '## Looks that were dropped',
        '',
        'Only the appearance was lost. The `--gog-*` tokens are where it belongs now (TOKENS.md).',
        '',
        '| Input | Count |',
        '| --- | --- |',
      );
      for (const [name, n] of ranked(this.looks)) out.push(`| \`${name}\` | ${n} |`);
      out.push('');
    }
    if (this.styles.size) {
      out.push(
        '## Stylesheets that name PrimeNG',
        '',
        'These rules find nothing in a converted component. PRIMENG.md says which token replaces which.',
        '',
      );
      for (const [file, names] of [...this.styles].sort(([a], [b]) => a.localeCompare(b))) {
        out.push(`- ${file}: ${[...names].sort().join(', ')}`);
      }
      out.push('');
    }
    return out.join('\n');
  }

  private section(out: string[], kind: EntryKind, title: string, note: string): void {
    const entries = this.of(kind);
    if (!entries.length) return;
    out.push(`## ${title}`, '', note, '');
    const byMessage = new Map<string, Entry[]>();
    for (const entry of entries) {
      const key = `\`${entry.subject}\`: ${entry.message}`;
      byMessage.set(key, [...(byMessage.get(key) ?? []), entry]);
    }
    for (const [message, list] of [...byMessage].sort((a, b) => b[1].length - a[1].length)) {
      out.push(`- ${message}`);
      for (const { file, line } of list) out.push(`  - ${file}:${line}`);
    }
    out.push('');
  }
}

function ranked(counts: Map<string, number>): [string, number][] {
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
}
