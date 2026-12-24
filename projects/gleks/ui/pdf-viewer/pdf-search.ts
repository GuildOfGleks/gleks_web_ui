import { computed, signal } from '@angular/core';

import type { PdfDocument } from './pdf-engine';

/** What the engine says of a page's text, as far as it is read here. Pieces of it that are not text have no `str`. */
export interface PdfTextContent {
  readonly items: readonly object[];
}

export interface PdfPageText {
  readonly text: string;
  /** Where each piece of the engine's text begins in `text`. */
  readonly starts: readonly number[];
  readonly lengths: readonly number[];
}

/** A place in the text of a page, counted from 0. */
export interface PdfMatch {
  readonly page: number;
  readonly start: number;
  readonly end: number;
}

/** The part of a match that lies in one piece of the engine's text. */
export interface PdfPiece {
  readonly item: number;
  readonly from: number;
  readonly to: number;
}

interface Folded {
  readonly text: string;
  /** For every letter of the folded text, where the one it came from begins and ends. */
  readonly from: readonly number[];
  readonly to: readonly number[];
}

export function textOf(content: PdfTextContent): PdfPageText {
  let text = '';
  const starts: number[] = [];
  const lengths: number[] = [];
  for (const item of content.items as readonly { str?: string; hasEOL?: boolean }[]) {
    if (item.str === undefined) continue;
    starts.push(text.length);
    lengths.push(item.str.length);
    text += item.str + (item.hasEOL ? '\n' : '');
  }
  return { text, starts, lengths };
}

/**
 * The text as it is compared: without case, with one space for any gap, a ligature as its letters. Latin letters lose
 * their accents, as in a browser's own search; in other scripts a mark makes another letter, and stays.
 */
export function fold(text: string): Folded {
  let folded = '';
  const from: number[] = [];
  const to: number[] = [];
  let at = 0;
  let latin = false;
  for (const char of text) {
    const end = at + char.length;
    let letters = '';
    if (/\s/.test(char)) {
      letters = folded.endsWith(' ') ? '' : ' ';
    } else if (char === '\u00AD' || (latin && /\p{M}/u.test(char))) {
      if (to.length > 0) to[to.length - 1] = end;
    } else {
      const parts = char.normalize('NFKD');
      latin = /^\p{Script=Latin}/u.test(parts);
      letters = (latin ? parts.replace(/\p{M}/gu, '') : char.normalize('NFKC')).toLowerCase();
    }
    folded += letters;
    while (from.length < folded.length) {
      from.push(at);
      to.push(end);
    }
    at = end;
  }
  return { text: folded, from, to };
}

export function matchesIn(page: number, text: Folded, query: string): PdfMatch[] {
  const found: PdfMatch[] = [];
  if (!query) return found;
  for (
    let at = text.text.indexOf(query);
    at !== -1;
    at = text.text.indexOf(query, at + query.length)
  ) {
    found.push({ page, start: text.from[at], end: text.to[at + query.length - 1] });
  }
  return found;
}

export function piecesOf({ starts, lengths }: PdfPageText, { start, end }: PdfMatch): PdfPiece[] {
  const pieces: PdfPiece[] = [];
  for (let item = 0; item < starts.length && starts[item] < end; item++) {
    const from = Math.max(start - starts[item], 0);
    const to = Math.min(end - starts[item], lengths[item]);
    if (from < to) pieces.push({ item, from, to });
  }
  return pieces;
}

/** How many pages are searched before the count on the screen moves. */
const PAGES_AT_ONCE = 20;

/** The search of one viewer. It reads a page at a time, and the text of the ones it has read stays. */
export class PdfSearch {
  readonly marks = signal<ReadonlyMap<number, readonly PdfMatch[]>>(new Map());
  /** An object of its own for every step, so that going to the only match again scrolls to it again. */
  readonly current = signal<{ readonly match: PdfMatch } | null>(null);
  readonly state = signal<'idle' | 'searching' | 'done'>('idle');
  /** Whether there is any text at all: a scan has none. */
  readonly hasText = signal(true);

  private readonly all = computed(() =>
    [...this.marks()].sort(([a], [b]) => a - b).flatMap(([, matches]) => matches),
  );
  readonly total = computed(() => this.all().length);
  /** From 1, and 0 while there is none. */
  readonly position = computed(() => {
    const current = this.current();
    return current ? this.all().indexOf(current.match) + 1 : 0;
  });

  private texts: Folded[] = [];
  private stop = new AbortController();

  /** Another document. */
  reset(): void {
    this.clear();
    this.texts = [];
  }

  clear(): void {
    this.stop.abort();
    this.marks.set(new Map());
    this.current.set(null);
    this.hasText.set(true);
    this.state.set('idle');
  }

  /** Starts at a page and goes round, so that the first match shown is the nearest one ahead. */
  async run(document: PdfDocument, query: string, start: number): Promise<number> {
    this.clear();
    const { signal: stopped } = (this.stop = new AbortController());
    const wanted = fold(query.trim()).text;
    if (!wanted) return 0;
    this.state.set('searching');

    const found = new Map<number, readonly PdfMatch[]>();
    const count = document.numPages;
    let anyText = false;
    for (let step = 0; step < count; step++) {
      const page = (start + step) % count;
      const text = (this.texts[page] ??= await read(document, page));
      if (stopped.aborted) return 0;
      anyText ||= text.text.trim() !== '';
      const matches = matchesIn(page, text, wanted);
      if (matches.length > 0) found.set(page, matches);
      const first = matches.length > 0 && found.size === 1;
      if (first || step % PAGES_AT_ONCE === PAGES_AT_ONCE - 1 || step === count - 1) {
        this.marks.set(new Map(found));
        if (first) this.current.set({ match: matches[0] });
      }
    }
    this.hasText.set(anyText);
    this.state.set('done');
    return this.total();
  }

  step(direction: 1 | -1): void {
    const all = this.all();
    if (all.length === 0) return;
    const next = (this.position() - 1 + direction + all.length) % all.length;
    this.current.set({ match: all[next] });
  }
}

/** A page that cannot be read has no text, and the search goes on without it. */
async function read(document: PdfDocument, page: number): Promise<Folded> {
  try {
    return fold(textOf(await (await document.getPage(page + 1)).getTextContent()).text);
  } catch {
    return fold('');
  }
}
