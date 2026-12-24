import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { GOG_CONFIG } from '@guildofgleks/ui/shared';

import type { PdfDocument, PdfEngine, PdfPage } from './pdf-engine';
import { PIXELS_PER_POINT, sharpness } from './pdf-layout';
import { type PdfMatch, type PdfPageText, piecesOf, textOf } from './pdf-search';
import { END } from './pdf-selection';

interface PdfLink {
  readonly href: string | null;
  /** A place in the document, as the engine names it. */
  readonly target: unknown;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** A box over the text, as shares of the page, so that it holds at any zoom. */
interface PdfMark {
  readonly current: boolean;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
}

/** The text of a page as it lies over the picture. */
interface PdfWords {
  readonly text: PdfPageText;
  readonly spans: readonly HTMLElement[];
}

/** While the scale is still changing, the drawn page is stretched, and drawn again once it rests. */
const REDRAW_DELAY = 150;
const SAFE_LINK = /^(https?|mailto):/i;

/**
 * One page of `gog-pdf-viewer`: a box of the right size from the start, and a canvas in it only while the page is near
 * the window. An A4 page at full size on a sharp screen is 14 MB, so a long document cannot keep them.
 */
@Component({
  selector: 'gog-pdf-viewer-page',
  template: `
    <div #sheet class="gog-pdf-viewer-page__sheet" aria-hidden="true"></div>
    @for (box of boxes(); track $index) {
      <div
        class="gog-pdf-viewer-page__match"
        [class.gog-pdf-viewer-page__match--current]="box.current"
        [style.left.%]="box.left"
        [style.top.%]="box.top"
        [style.width.%]="box.width"
        [style.height.%]="box.height"
      ></div>
    }
    <div #text class="gog-pdf-viewer-page__text"></div>
    @for (link of links(); track $index) {
      @if (link.href) {
        <a
          class="gog-pdf-viewer-page__link"
          target="_blank"
          rel="noopener noreferrer"
          [href]="link.href"
          [attr.aria-label]="link.href"
          [style.left.%]="link.left"
          [style.top.%]="link.top"
          [style.width.%]="link.width"
          [style.height.%]="link.height"
        ></a>
      } @else {
        <button
          type="button"
          class="gog-pdf-viewer-page__link"
          [attr.aria-label]="labels.pdfLink"
          [style.left.%]="link.left"
          [style.top.%]="link.top"
          [style.width.%]="link.width"
          [style.height.%]="link.height"
          (click)="follow.emit(link.target)"
        ></button>
      }
    }
  `,
  styleUrl: './pdf-page.component.scss',
  // The engine writes the sizes in its text by this name.
  host: { class: 'gog-pdf-viewer-page', '[style.--scale-factor]': 'pixels()' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogPdfViewerPageComponent {
  readonly engine = input.required<PdfEngine>();
  readonly document = input.required<PdfDocument>();
  /** Counted from 1, as the engine counts. */
  readonly number = input.required<number>();
  readonly scale = input.required<number>();
  /** Degrees added to the angle that the file gives the page. */
  readonly rotation = input.required<number>();
  readonly near = input.required<boolean>();
  readonly matches = input<readonly PdfMatch[]>([]);
  readonly current = input<{ readonly match: PdfMatch } | null>(null);
  readonly follow = output<unknown>();
  /** Where the current match is on the screen, once it is known. */
  readonly reached = output<DOMRect>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  protected readonly pixels = computed(() => this.scale() * PIXELS_PER_POINT);
  private readonly text = viewChild.required<ElementRef<HTMLElement>>('text');
  private readonly words = signal<PdfWords | null>(null);
  protected readonly boxes = signal<readonly PdfMark[]>([]);
  /** The angle of what is drawn. */
  private drawn = 0;

  private readonly sheet = viewChild.required<ElementRef<HTMLElement>>('sheet');
  protected readonly links = signal<readonly PdfLink[]>([]);
  protected readonly labels = { pdfLink: 'Go to a place in the document' };

  constructor() {
    const label = inject(GOG_CONFIG).labels?.pdfLink;
    if (label) this.labels.pdfLink = label;

    effect((onCleanup) => {
      const document = this.document();
      const number = this.number();
      const near = this.near();
      const scale = this.scale();
      const rotation = this.rotation();
      const sheet = this.sheet().nativeElement;
      if (!near) {
        untracked(() => this.clear(sheet));
        return;
      }
      // A page of another scale is stretched until it is drawn again; one that lay the other way would be crushed.
      if (rotation !== this.drawn) untracked(() => this.clear(sheet));
      this.drawn = rotation;
      const stop = new AbortController();
      const timer = setTimeout(
        () => void this.draw(document, number, scale, rotation, sheet, stop.signal),
        sheet.childElementCount > 0 ? REDRAW_DELAY : 0,
      );
      onCleanup(() => {
        clearTimeout(timer);
        stop.abort();
      });
    });

    // The text is laid out once: its sizes follow the zoom by themselves, and a selection survives it.
    effect((onCleanup) => {
      const engine = this.engine();
      const document = this.document();
      const number = this.number();
      const rotation = this.rotation();
      const layer = this.text().nativeElement;
      if (!this.near()) return;
      const stop = new AbortController();
      untracked(() => void this.write(engine, document, number, rotation, layer, stop.signal));
      onCleanup(() => {
        stop.abort();
        this.words.set(null);
        // What is selected can be copied from pages that are far away by now.
        if (!layer.ownerDocument.getSelection()?.containsNode(layer, true)) layer.replaceChildren();
      });
    });

    effect(() => {
      const words = this.words();
      const matches = this.matches();
      const current = this.current();
      untracked(() => this.mark(words, matches, current?.match ?? null));
    });
  }

  private async write(
    engine: PdfEngine,
    document: PdfDocument,
    number: number,
    turn: number,
    layer: HTMLElement,
    stopped: AbortSignal,
  ): Promise<void> {
    try {
      const page = await document.getPage(number);
      const content = await page.getTextContent();
      if (stopped.aborted) return;
      layer.replaceChildren();
      const words = new engine.TextLayer({
        textContentSource: content,
        container: layer,
        viewport: page.getViewport({ scale: this.pixels(), rotation: page.rotate + turn }),
      });
      await words.render();
      hideMeasures(layer.ownerDocument);
      if (stopped.aborted) return;
      if (content.lang) layer.lang = content.lang;
      const end = layer.ownerDocument.createElement('div');
      end.className = END;
      layer.append(end);
      this.words.set({ text: textOf(content), spans: words.textDivs });
    } catch (error) {
      if (!stopped.aborted) console.error(`[gog-pdf-viewer] The text of page ${number}.`, error);
    }
  }

  private mark(
    words: PdfWords | null,
    matches: readonly PdfMatch[],
    current: PdfMatch | null,
  ): void {
    const page = this.host.getBoundingClientRect();
    if (!words || matches.length === 0 || page.width === 0) {
      this.boxes.set([]);
      return;
    }
    const range = this.host.ownerDocument.createRange();
    const boxes: PdfMark[] = [];
    let reached: DOMRect | null = null;
    for (const match of matches) {
      for (const { item, from, to } of piecesOf(words.text, match)) {
        const node = words.spans[item]?.firstChild;
        if (!node) continue;
        range.setStart(node, from);
        range.setEnd(node, to);
        const rect = range.getBoundingClientRect();
        if (match === current) reached ??= rect;
        boxes.push({
          current: match === current,
          left: ((rect.left - page.left) / page.width) * 100,
          top: ((rect.top - page.top) / page.height) * 100,
          width: (rect.width / page.width) * 100,
          height: (rect.height / page.height) * 100,
        });
      }
    }
    this.boxes.set(boxes);
    if (reached) this.reached.emit(reached);
  }

  private async draw(
    document: PdfDocument,
    number: number,
    scale: number,
    turn: number,
    sheet: HTMLElement,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const page = await document.getPage(number);
      if (signal.aborted) return;

      const rotation = page.rotate + turn;
      const size = page.getViewport({ scale: scale * PIXELS_PER_POINT, rotation });
      const ratio = sharpness(size.width, size.height, window.devicePixelRatio || 1);
      const viewport = page.getViewport({
        scale: scale * PIXELS_PER_POINT * ratio,
        rotation,
      });
      const canvas = sheet.ownerDocument.createElement('canvas');
      canvas.className = 'gog-pdf-viewer-page__canvas';
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);
      const canvasContext = canvas.getContext('2d');
      if (!canvasContext) return;

      const task = page.render({ canvasContext, viewport });
      signal.addEventListener('abort', () => task.cancel());
      await task.promise;
      if (signal.aborted) return;
      release(sheet);
      sheet.replaceChildren(canvas);

      const links = await linksOf(page, rotation);
      if (!signal.aborted) this.links.set(links);
    } catch (error) {
      // A page cancelled half way, or a document closed under it, is not a failure.
      if (!signal.aborted) console.error(`[gog-pdf-viewer] Page ${number} was not drawn.`, error);
    }
  }

  private clear(sheet: HTMLElement): void {
    release(sheet);
    sheet.replaceChildren();
    this.links.set([]);
  }
}

/** The engine measures letters on canvases it leaves in the body, and its own stylesheet, not loaded here, hides them. */
function hideMeasures(document: Document): void {
  for (const canvas of Array.from(
    document.querySelectorAll<HTMLElement>('body > .hiddenCanvasElement'),
  )) {
    canvas.style.display = 'none';
  }
}

/** Safari holds on to a canvas it no longer shows until it is told that the canvas is empty. */
function release(sheet: HTMLElement): void {
  for (const canvas of Array.from(sheet.querySelectorAll('canvas'))) {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function linksOf(page: PdfPage, rotation: number): Promise<PdfLink[]> {
  const viewport = page.getViewport({ scale: 1, rotation });
  const annotations = await page.getAnnotations();
  return annotations.flatMap((annotation) => {
    if (annotation.subtype !== 'Link') return [];
    // `unsafeUrl` is what the file says, and is never read.
    const href = SAFE_LINK.test(annotation.url ?? '') ? (annotation.url as string) : null;
    const target: unknown = annotation.dest ?? null;
    if (!href && !target) return [];
    const [x1, y1, x2, y2] = viewport.convertToViewportRectangle(annotation.rect) as number[];
    return [
      {
        href,
        target,
        left: (Math.min(x1, x2) / viewport.width) * 100,
        top: (Math.min(y1, y2) / viewport.height) * 100,
        width: (Math.abs(x2 - x1) / viewport.width) * 100,
        height: (Math.abs(y2 - y1) / viewport.height) * 100,
      },
    ];
  });
}
