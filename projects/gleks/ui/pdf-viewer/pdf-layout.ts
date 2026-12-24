/*
 * Where the pages stand and how large they are. Plain functions, so that the arithmetic is tested without a browser.
 */

/** A share of the size on paper, or a fit that follows the size of the viewer. */
export type GogPdfZoom = number | 'width' | 'page';

export interface PdfSize {
  readonly width: number;
  readonly height: number;
}

export interface PdfBox {
  readonly top: number;
  readonly height: number;
}

/** What is at the top edge of the viewer: a page, and how far down it, as a share of its height. */
export interface PdfAnchor {
  readonly index: number;
  readonly share: number;
}

/** CSS pixels in a point: a PDF counts 72 to the inch, and CSS 96. */
export const PIXELS_PER_POINT = 96 / 72;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 5;
export const ZOOM_STEPS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 2, 3, 4, 5] as const;

const clamp = (value: number, min: number, max: number): number =>
  Math.min(Math.max(value, min), max);

/** Any number of degrees as one of the four a page can stand at. */
export function quarter(degrees: number): number {
  const turns = Number.isFinite(degrees) ? Math.round(degrees / 90) : 0;
  return (((turns % 4) + 4) % 4) * 90;
}

/** The size of a page that is turned. */
export function turned(page: PdfSize, degrees: number): PdfSize {
  return degrees % 180 === 0 ? page : { width: page.height, height: page.width };
}

/** The scale at which one page fits, or null while there is nothing to measure. */
function fit(zoom: 'width' | 'page', page: PdfSize, room: PdfSize): number | null {
  if (!(page.width > 0 && page.height > 0 && room.width > 0 && room.height > 0)) return null;
  const wide = room.width / (page.width * PIXELS_PER_POINT);
  const tall = room.height / (page.height * PIXELS_PER_POINT);
  return clamp(zoom === 'width' ? wide : Math.min(wide, tall), MIN_ZOOM, MAX_ZOOM);
}

/** The size most pages have: a drawing among the letters does not make the letters small. */
function usual(pages: readonly PdfSize[]): PdfSize {
  const seen = new Map<string, number>();
  let best = pages[0] ?? { width: 0, height: 0 };
  let most = 0;
  for (const page of pages) {
    const key = `${Math.round(page.width)}x${Math.round(page.height)}`;
    const times = (seen.get(key) ?? 0) + 1;
    seen.set(key, times);
    if (times > most) [best, most] = [page, times];
  }
  return best;
}

/** The scale a zoom comes to. A fit goes by the size that most pages have. */
export function scaleOf(zoom: GogPdfZoom, pages: readonly PdfSize[], room: PdfSize): number {
  if (typeof zoom === 'number') {
    return Number.isFinite(zoom) ? clamp(zoom, MIN_ZOOM, MAX_ZOOM) : 1;
  }
  return fit(zoom, usual(pages), room) ?? 1;
}

/** The scale of one page: under a fit, a page larger than the others is made smaller until it fits too. */
export function pageScale(zoom: GogPdfZoom, scale: number, page: PdfSize, room: PdfSize): number {
  return typeof zoom === 'number' ? scale : Math.min(scale, fit(zoom, page, room) ?? scale);
}

/** The next step up or down from any scale, a fitted one included. */
export function nextZoom(scale: number, direction: 1 | -1): number {
  const near = 0.01;
  return direction === 1
    ? (ZOOM_STEPS.find((step) => step > scale + near) ?? MAX_ZOOM)
    : (ZOOM_STEPS.filter((step) => step < scale - near).at(-1) ?? ZOOM_STEPS[0]);
}

/** The page at a height: the last one that starts at it or above it. */
export function pageAt(boxes: readonly PdfBox[], y: number): number {
  let low = 0;
  let high = boxes.length - 1;
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (boxes[middle].top <= y) low = middle;
    else high = middle - 1;
  }
  return low;
}

export function anchorAt(boxes: readonly PdfBox[], y: number): PdfAnchor {
  const index = pageAt(boxes, y);
  const box = boxes[index];
  return { index, share: box && box.height > 0 ? (y - box.top) / box.height : 0 };
}

export function topOf(boxes: readonly PdfBox[], { index, share }: PdfAnchor): number {
  const box = boxes[index];
  return box ? box.top + share * box.height : 0;
}

/** Pages worth drawing: those in sight, and half a window more on each side. */
export function pagesNear(
  boxes: readonly PdfBox[],
  top: number,
  height: number,
): readonly [first: number, last: number] {
  return [pageAt(boxes, top - height / 2), pageAt(boxes, top + height * 1.5)];
}

/** The most points a canvas may have. Safari on a phone draws nothing at all past this. */
const MAX_CANVAS_AREA = 2 ** 24;

/** Canvas points for a CSS pixel: as sharp as the screen, and less where a page would be too large to draw. */
export function sharpness(width: number, height: number, ratio: number): number {
  return Math.min(ratio, Math.sqrt(MAX_CANVAS_AREA / (width * height)));
}

/** What a download is called when the app did not say: the last part of the address. */
export function nameFrom(address: string): string {
  const last = address.split(/[?#]/)[0].split('/').at(-1) ?? '';
  if (!last || address.startsWith('data:') || address.startsWith('blob:')) return 'document.pdf';
  try {
    return decodeURIComponent(last);
  } catch {
    return last;
  }
}
