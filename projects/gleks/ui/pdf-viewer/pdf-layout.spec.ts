import {
  anchorAt,
  nameFrom,
  nextZoom,
  pageAt,
  pageScale,
  quarter,
  turned,
  pagesNear,
  type PdfBox,
  scaleOf,
  sharpness,
  topOf,
} from './pdf-layout';

const A4 = { width: 595, height: 842 };
const boxes: PdfBox[] = Array.from({ length: 100 }, (_, i) => ({ top: 16 + i * 116, height: 100 }));

describe('the layout of a PDF', () => {
  it('fits by the size most pages have, and a larger page by its own', () => {
    const drawing = { width: 842, height: 595 };
    const room = { width: 842 * (96 / 72), height: 842 * (96 / 72) * 0.5 };

    const scale = scaleOf('width', [drawing, A4, A4], room);
    expect(scale).toBeCloseTo(842 / 595);
    expect(pageScale('width', scale, A4, room)).toBeCloseTo(842 / 595);
    expect(pageScale('width', scale, drawing, room)).toBeCloseTo(1);
    expect(pageScale(2, 2, drawing, room)).toBe(2);
    expect(scaleOf('page', [A4, A4, drawing], room)).toBeCloseTo(0.5);
  });

  it('keeps a number within its limits, and is 1 while there is nothing to measure', () => {
    const none = { width: 0, height: 0 };
    expect(scaleOf(1.5, [A4], none)).toBe(1.5);
    expect(scaleOf(90, [A4], none)).toBe(5);
    expect(scaleOf(Number.NaN, [A4], none)).toBe(1);
    expect(scaleOf('width', [], none)).toBe(1);
    expect(scaleOf('width', [A4], none)).toBe(1);
  });

  it('steps from a fitted scale to the next round one, and stops at the ends', () => {
    expect(nextZoom(1.12, 1)).toBe(1.25);
    expect(nextZoom(1.12, -1)).toBe(1);
    expect(nextZoom(1, 1)).toBe(1.25);
    expect(nextZoom(5, 1)).toBe(5);
    expect(nextZoom(0.1, -1)).toBe(0.25);
  });

  it('finds the page at a height, in the gap between two as well', () => {
    expect(pageAt(boxes, 0)).toBe(0);
    expect(pageAt(boxes, 131)).toBe(0);
    expect(pageAt(boxes, 132)).toBe(1);
    expect(pageAt(boxes, 1e6)).toBe(99);
  });

  it('draws what is in sight and a little around it', () => {
    expect(pagesNear(boxes, 5000, 400)).toEqual([41, 48]);
    expect(pagesNear(boxes, 0, 400)).toEqual([0, 5]);
  });

  it('puts what was at the top back there when the pages change their size', () => {
    const larger = boxes.map(({ top, height }) => ({ top: top * 2, height: height * 2 }));
    const anchor = anchorAt(boxes, 5030);

    expect(topOf(boxes, anchor)).toBeCloseTo(5030);
    expect(topOf(larger, anchor)).toBeCloseTo(10060);
  });

  it('is as sharp as the screen until a canvas would be too large', () => {
    expect(sharpness(800, 1100, 2)).toBe(2);
    expect(3000 * 4000 * sharpness(3000, 4000, 3) ** 2).toBeCloseTo(2 ** 24);
  });

  it('stands a page at one of four angles, from any number', () => {
    expect([0, 90, 360, 450, -90, 100, Number.NaN].map(quarter)).toEqual([
      0, 90, 0, 90, 270, 90, 0,
    ]);
    expect(turned(A4, 180)).toEqual(A4);
    expect(turned(A4, 270)).toEqual({ width: 842, height: 595 });
  });

  it('names a download after the address', () => {
    expect(nameFrom('/files/Rent%20contract.pdf?v=2#page=3')).toBe('Rent contract.pdf');
    expect(nameFrom('/files/100%.pdf')).toBe('100%.pdf');
    expect(nameFrom('blob:http://localhost/123')).toBe('document.pdf');
    expect(nameFrom('')).toBe('document.pdf');
  });
});
