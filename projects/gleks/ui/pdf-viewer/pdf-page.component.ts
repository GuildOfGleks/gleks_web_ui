import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { GOG_CONFIG } from '@guildofgleks/ui/shared';

import type { PdfDocument, PdfPage } from './pdf-engine';
import { PIXELS_PER_POINT, sharpness } from './pdf-layout';

interface PdfLink {
  readonly href: string | null;
  /** A place in the document, as the engine names it. */
  readonly target: unknown;
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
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
    <div #sheet class="gog-pdf-viewer-page__sheet"></div>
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
  host: { class: 'gog-pdf-viewer-page' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogPdfViewerPageComponent {
  readonly document = input.required<PdfDocument>();
  /** Counted from 1, as the engine counts. */
  readonly number = input.required<number>();
  readonly scale = input.required<number>();
  readonly near = input.required<boolean>();
  readonly follow = output<unknown>();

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
      const sheet = this.sheet().nativeElement;
      if (!near) {
        untracked(() => this.clear(sheet));
        return;
      }
      const stop = new AbortController();
      const timer = setTimeout(
        () => void this.draw(document, number, scale, sheet, stop.signal),
        sheet.childElementCount > 0 ? REDRAW_DELAY : 0,
      );
      onCleanup(() => {
        clearTimeout(timer);
        stop.abort();
      });
    });
  }

  private async draw(
    document: PdfDocument,
    number: number,
    scale: number,
    sheet: HTMLElement,
    signal: AbortSignal,
  ): Promise<void> {
    try {
      const page = await document.getPage(number);
      if (signal.aborted) return;

      const size = page.getViewport({ scale: scale * PIXELS_PER_POINT });
      const ratio = sharpness(size.width, size.height, window.devicePixelRatio || 1);
      const viewport = page.getViewport({ scale: scale * PIXELS_PER_POINT * ratio });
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

      const links = await linksOf(page);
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

/** Safari holds on to a canvas it no longer shows until it is told that the canvas is empty. */
function release(sheet: HTMLElement): void {
  for (const canvas of Array.from(sheet.querySelectorAll('canvas'))) {
    canvas.width = 0;
    canvas.height = 0;
  }
}

async function linksOf(page: PdfPage): Promise<PdfLink[]> {
  const viewport = page.getViewport({ scale: 1 });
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
