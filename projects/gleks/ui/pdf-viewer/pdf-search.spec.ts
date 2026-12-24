import type { PdfDocument } from './pdf-engine';
import { fold, matchesIn, PdfSearch, piecesOf, textOf } from './pdf-search';

const content = (...lines: string[]) => ({
  items: lines.map((str) => ({ str, hasEOL: true })),
});

function documentOf(pages: readonly string[]) {
  const read = vi.fn((page: number) => Promise.resolve(content(...pages[page - 1].split('|'))));
  return {
    read,
    document: {
      numPages: pages.length,
      getPage: (page: number) => Promise.resolve({ getTextContent: () => read(page) }),
    } as unknown as PdfDocument,
  };
}

const found = (text: string, query: string): string[] =>
  matchesIn(0, fold(text), fold(query).text).map(({ start, end }) => text.slice(start, end));

describe('the search of a PDF', () => {
  it('does not count case, accents, gaps and ligatures, and marks the text as it is written', () => {
    expect(found('The Rent, the RENT', 'rent')).toEqual(['Rent', 'RENT']);
    expect(found('Café, cafe\u0301 au lait', 'cafe')).toEqual([
      'Café'.normalize('NFC'),
      'cafe\u0301',
    ]);
    expect(found('first of\n  every month', 'of every')).toEqual(['of\n  every']);
    expect(found('the \uFB01rst o\uFB03ce', 'first office')).toEqual(['\uFB01rst o\uFB03ce']);
    expect(found('con\u00ADtract', 'contract')).toEqual(['con\u00ADtract']);
  });

  it('keeps the marks of a script where they make another letter', () => {
    // Devanagari: "ka" is not "ki".
    expect(found('\u0915\u093F', '\u0915\u0940')).toEqual([]);
    // Greek keeps its accents.
    expect(found('\u03AC', '\u03B1')).toEqual([]);
  });

  it('says which pieces of the page a match lies in', () => {
    const text = textOf(content('pays the', 'rent on'));
    const [match] = matchesIn(0, fold(text.text), 'the rent');

    expect(piecesOf(text, match)).toEqual([
      { item: 0, from: 5, to: 8 },
      { item: 1, from: 0, to: 4 },
    ]);
  });

  it('starts from the page in sight, goes round, and counts in the order of the pages', async () => {
    const { document } = documentOf(['rent rent', 'nothing', 'the rent', 'rent']);
    const search = new PdfSearch();

    expect(await search.run(document, 'rent', 1)).toBe(4);
    expect(search.current()?.match.page).toBe(2);
    expect(search.position()).toBe(3);

    search.step(1);
    search.step(1);
    expect(search.position()).toBe(1);
    search.step(-1);
    expect(search.position()).toBe(4);
  });

  it('reads every page once', async () => {
    const { document, read } = documentOf(['one', 'two']);
    const search = new PdfSearch();
    await search.run(document, 'one', 0);
    await search.run(document, 'two', 0);
    expect(read).toHaveBeenCalledTimes(2);

    search.reset();
    await search.run(document, 'two', 0);
    expect(read).toHaveBeenCalledTimes(4);
  });

  it('is only the last one asked for', async () => {
    const { document } = documentOf(['one', 'two two']);
    const search = new PdfSearch();
    const [first, last] = await Promise.all([
      search.run(document, 'one', 0),
      search.run(document, 'two', 0),
    ]);
    expect([first, last, search.total()]).toEqual([0, 2, 2]);
  });

  it('knows a scan from a text without the word', async () => {
    const search = new PdfSearch();
    await search.run(documentOf(['one']).document, 'two', 0);
    expect([search.state(), search.hasText()]).toEqual(['done', true]);

    search.reset();
    await search.run(documentOf(['', '']).document, 'two', 0);
    expect([search.state(), search.hasText()]).toEqual(['done', false]);
  });
});
