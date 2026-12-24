import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DOCUMENT,
  ElementRef,
  Injector,
  PLATFORM_ID,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogInputfieldComponent } from '@guildofgleks/ui/inputfield';
import { GogNumberfieldComponent } from '@guildofgleks/ui/numberfield';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import { GogSelectComponent } from '@guildofgleks/ui/select';
import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

import {
  PDF_CONFIG,
  PDF_ENGINE,
  type PdfDocument,
  type PdfEngine,
  explainEngineError,
  openDocument,
  reasonOf,
  startEngine,
} from './pdf-engine';
import {
  type GogPdfZoom,
  PIXELS_PER_POINT,
  type PdfAnchor,
  type PdfBox,
  type PdfSize,
  ZOOM_STEPS,
  anchorAt,
  nameFrom,
  nextZoom,
  pageAt,
  pageScale,
  quarter,
  pagesNear,
  scaleOf,
  topOf,
  turned,
} from './pdf-layout';
import { GogPdfViewerPageComponent } from './pdf-page.component';
import { type PdfMatch, PdfSearch } from './pdf-search';
import { steadySelection } from './pdf-selection';

/** An address, or the bytes: a file behind a login is loaded by the app and given as a `Blob`. */
export type GogPdfSource = string | Blob | Uint8Array;

/** `network`: it did not arrive. `broken`: it is not a PDF that can be read. `engine`: `pdfjs-dist` did not start. */
export type GogPdfError = 'network' | 'broken' | 'engine';

/** How many pages are measured before the scrollbar is told. */
const MEASURED_AT_ONCE = 50;
/** A place reached by the viewer itself is off by less than this from the one it asked for. */
const SAME_PLACE = 2;
/** A search starts when the typing rests. */
const TYPING_DELAY = 250;

/**
 * A PDF on the page: its pages one under another, with our own toolbar around them. `docs/pdf-viewer.md` has the argument.
 *
 * It stands on `pdfjs-dist`, which the app installs and whose worker it serves. The engine loads the first time there is
 * a `src`. **Only the pages near the window are drawn**; the rest are empty boxes of the right size.
 */
@Component({
  selector: 'gog-pdf-viewer',
  imports: [
    GogButtonComponent,
    GogIconComponent,
    GogInputfieldComponent,
    GogNumberfieldComponent,
    GogPdfViewerPageComponent,
    GogScrollComponent,
    GogSelectComponent,
    GogSpinnerComponent,
  ],
  templateUrl: './pdf-viewer.component.html',
  styleUrl: './pdf-viewer.component.scss',
  host: { class: 'gog-pdf-viewer', '(keydown)': 'onKeydown($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogPdfViewerComponent {
  readonly src = input<GogPdfSource | null | undefined>(null);
  /** The page at the top, from 1. It follows the scroll, and setting it scrolls there. */
  readonly page = model(1);
  /** `1` is the size on paper; `'width'` and `'page'` follow the size of the viewer. */
  readonly zoom = model<GogPdfZoom>('width');
  /**
   * How far the pages are turned clockwise from the way the file has them: `0`, `90`, `180` or `270`. It stays for the next
   * `src`, and a download is not turned.
   */
  readonly rotation = model(0);
  /** What a download is called. Unset, the last part of the address. */
  readonly fileName = input('');
  readonly hideTools = input(false, { transform: booleanAttribute });
  /** Names the document. Unset, `GOG_CONFIG.labels.pdfViewer`. */
  readonly ariaLabel = input('');

  /** The document is open; carries how many pages it has. */
  readonly gogLoad = output<number>();
  readonly gogError = output<GogPdfError>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly dom = inject(DOCUMENT);
  private readonly injector = inject(Injector);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly loadEngine = inject(PDF_ENGINE);
  private readonly config = inject(PDF_CONFIG);
  private readonly given = inject(GOG_CONFIG).labels;
  protected readonly labels = {
    viewer: this.given?.pdfViewer ?? 'PDF document',
    previousPage: this.given?.previousPage ?? 'Previous page',
    nextPage: this.given?.nextPage ?? 'Next page',
    page: this.given?.pdfPage ?? 'Page',
    count: this.given?.pdfPageCount ?? ((count: number) => `of ${count}`),
    position:
      this.given?.pdfPagePosition ?? ((page: number, count: number) => `Page ${page} of ${count}`),
    zoom: this.given?.pdfZoom ?? 'Zoom',
    zoomIn: this.given?.zoomIn ?? 'Zoom in',
    zoomOut: this.given?.zoomOut ?? 'Zoom out',
    fitWidth: this.given?.pdfFitWidth ?? 'Fit width',
    fitPage: this.given?.pdfFitPage ?? 'Whole page',
    turn: this.given?.pdfTurn ?? 'Turn clockwise',
    download: this.given?.pdfDownload ?? 'Download',
    search: this.given?.pdfSearch ?? 'Search the document',
    previousMatch: this.given?.pdfPreviousMatch ?? 'Previous match',
    nextMatch: this.given?.pdfNextMatch ?? 'Next match',
    closeSearch: this.given?.pdfCloseSearch ?? 'Close the search',
    match:
      this.given?.pdfMatchPosition ??
      ((position: number, count: number) => `${position} of ${count}`),
    noMatches: this.given?.filterEmpty ?? 'No matches',
    noText: this.given?.pdfNoText ?? 'This document has no text to search',
    loading: this.given?.pdfLoading ?? 'Loading the document',
    locked: this.given?.pdfLocked ?? 'This document is protected with a password.',
    password: this.given?.pdfPassword ?? 'Password',
    wrongPassword: this.given?.pdfWrongPassword ?? 'This password is not right',
    open: this.given?.pdfOpen ?? 'Open',
    networkError: this.given?.pdfNetworkError ?? 'The document could not be loaded.',
    error: this.given?.pdfError ?? 'The document could not be opened.',
  };
  protected readonly steps = ZOOM_STEPS;

  protected readonly status = signal<'empty' | 'loading' | 'password' | 'ready' | 'error'>('empty');
  protected readonly failure = signal<GogPdfError | null>(null);
  protected readonly engine = signal<PdfEngine | null>(null);
  protected readonly opened = signal<PdfDocument | null>(null);
  protected readonly ready = computed(() => this.status() === 'ready');
  protected readonly name = computed(() => this.ariaLabel() || this.labels.viewer);

  /** On paper, in points, as the file has them. Every page has the size of the first until it is measured. */
  private readonly measured = signal<readonly PdfSize[]>([]);
  protected readonly angle = computed(() => quarter(this.rotation()));
  private readonly sizes = computed(() =>
    this.measured().map((size) => turned(size, this.angle())),
  );
  protected readonly count = computed(() => this.sizes().length);
  private readonly room = signal<PdfSize>({ width: 0, height: 0 });
  protected readonly scale = computed(() => scaleOf(this.zoom(), this.sizes(), this.room()));
  /** Every page on the screen: its scale, and its size in CSS pixels. */
  protected readonly sheets = computed(() =>
    this.sizes().map((size) => {
      const scale = pageScale(this.zoom(), this.scale(), size, this.room());
      const pixels = scale * PIXELS_PER_POINT;
      return { scale, width: size.width * pixels, height: size.height * pixels };
    }),
  );
  protected readonly near = signal<readonly [number, number]>([0, 0], {
    equal: (a, b) => a[0] === b[0] && a[1] === b[1],
  });

  protected readonly zoomOptions = computed(() => {
    const zoom = this.zoom();
    const steps: number[] = [...ZOOM_STEPS];
    if (typeof zoom === 'number' && !steps.includes(zoom)) steps.push(zoom);
    return [
      { id: 'width' as GogPdfZoom, name: this.labels.fitWidth },
      { id: 'page' as GogPdfZoom, name: this.labels.fitPage },
      ...steps
        .sort((a, b) => a - b)
        .map((step) => ({ id: step as GogPdfZoom, name: `${Math.round(step * 100)}%` })),
    ];
  });

  /** What is in the page field: a number being typed is not yet a page to go to. */
  protected readonly typedPage = linkedSignal<number | null>(() => this.page());

  protected readonly password = signal('');
  protected readonly wrongPassword = signal(false);
  private givePassword: ((password: string) => void) | null = null;

  protected readonly search = new PdfSearch();
  protected readonly searching = signal(false);
  protected readonly query = signal('');
  protected readonly none: readonly PdfMatch[] = [];
  protected readonly outcome = computed(() => {
    const total = this.search.total();
    if (total > 0) return this.labels.match(this.search.position(), total);
    if (this.search.state() !== 'done') return '';
    return this.search.hasText() ? this.labels.noMatches : this.labels.noText;
  });
  private searched = '';
  private revealed: { readonly match: PdfMatch } | null = null;
  private typing: ReturnType<typeof setTimeout> | undefined;
  private readonly searchRow = viewChild<ElementRef<HTMLElement>>('searchRow');
  private readonly searchButton = viewChild<unknown, ElementRef<HTMLElement>>('searchButton', {
    read: ElementRef,
  });

  private readonly pages = viewChild<ElementRef<HTMLElement>>('pages');
  private anchor: PdfAnchor = { index: 0, share: 0 };
  /** What is halfway across the viewer, as a share of the width of the pages: a zoom goes in and out around it. */
  private middle = 0.5;
  /** Where the viewer has put the scroll by itself, until the reader moves it. */
  private placed: number | null = null;
  private hidden = false;
  /** The angle that the scroll was last placed for. */
  private stood = 0;
  /** The last page this component reported, so that its own report is not taken for a request. */
  private reported = 0;

  constructor() {
    effect((onCleanup) => {
      const src = this.src();
      const stop = new AbortController();
      onCleanup(() => stop.abort());
      untracked(() => this.open(src ?? null, stop.signal));
    });

    if (!this.isBrowser) return;

    // A match on a page that is far away: the page comes first, and says where the match is once its text is there.
    afterRenderEffect(() => {
      const index = this.search.current()?.match.page;
      if (index === undefined || !this.pages()) return;
      untracked(() => {
        const [first, last] = this.near();
        if (index < first || index > last) this.goTo(index + 1);
      });
    });

    afterRenderEffect((onCleanup) => {
      const pages = this.pages()?.nativeElement;
      if (!pages) return;
      const viewport = this.viewport();
      const onScroll = (): void => this.look();
      const onWheel = (event: WheelEvent): void => this.onWheel(event);
      viewport.addEventListener('scroll', onScroll, { passive: true });
      viewport.addEventListener('wheel', onWheel, { passive: false });
      const observer =
        typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => this.measure());
      observer?.observe(viewport);
      const letGo = steadySelection(pages);
      untracked(() => this.measure());
      onCleanup(() => {
        viewport.removeEventListener('scroll', onScroll);
        viewport.removeEventListener('wheel', onWheel);
        observer?.disconnect();
        letGo();
      });
    });

    // The pages have another size now, and what the reader was looking at goes back to its place.
    afterRenderEffect(() => {
      this.sheets();
      const angle = this.angle();
      if (!this.pages()) return;
      untracked(() => {
        if (angle !== this.stood) {
          // Halfway down a page is another place in it once it is turned: it starts from its top.
          this.anchor = { index: this.page() - 1, share: 0 };
          this.middle = 0.5;
          this.stood = angle;
        }
        this.centre();
        this.place(this.anchor);
      });
    });

    afterRenderEffect(() => {
      const page = this.page();
      if (this.pages() && page !== this.reported) untracked(() => this.goTo(page));
    });
  }

  /** Scrolls to a page. A number past either end goes to that end. */
  goTo(page: number): void {
    const count = this.count();
    if (count === 0) return;
    const index = Math.min(Math.max(Math.round(page) || 1, 1), count) - 1;
    this.report(index + 1);
    this.place({ index, share: 0 });
  }

  /**
   * Marks every place with this text, scrolls to the nearest one ahead, and resolves with how many there are. Case, accents
   * and line breaks do not count. An empty text puts the marks away. Before the document is open, it waits for it.
   */
  async find(text: string): Promise<number> {
    clearTimeout(this.typing);
    this.query.set(text);
    this.searched = text;
    const document = this.opened();
    if (!document) return 0;
    if (text && !this.hideTools()) this.searching.set(true);
    return this.search.run(document, text, this.page() - 1);
  }

  /** The next match, and after the last one the first. */
  findNext(): void {
    this.search.step(1);
  }

  findPrevious(): void {
    this.search.step(-1);
  }

  protected type(text: string): void {
    this.query.set(text);
    clearTimeout(this.typing);
    this.typing = setTimeout(() => void this.find(text), TYPING_DELAY);
  }

  protected enter(direction: 1 | -1): void {
    if (this.query() !== this.searched) void this.find(this.query());
    else this.search.step(direction);
  }

  protected openSearch(): void {
    this.searching.set(true);
    afterNextRender(
      () => this.searchRow()?.nativeElement.querySelector<HTMLInputElement>('input')?.select(),
      { injector: this.injector },
    );
  }

  protected closeSearch(): void {
    this.searching.set(false);
    void this.find('');
    this.searchButton()?.nativeElement.querySelector<HTMLElement>('button')?.focus();
  }

  /** The browser's own search sees only the pages that are drawn. By the key's place: the letter on it depends on the layout. */
  protected onKeydown(event: KeyboardEvent): void {
    if (
      event.code !== 'KeyF' ||
      !(event.ctrlKey || event.metaKey) ||
      event.shiftKey ||
      event.altKey
    )
      return;
    if (this.hideTools() || !this.ready()) return;
    event.preventDefault();
    this.openSearch();
  }

  /** Brings the match into sight, if it is not there already. */
  protected reveal(place: DOMRect): void {
    // A page that comes near again has its match again, and the reader has gone on by then.
    const current = this.search.current();
    if (current === this.revealed) return;
    this.revealed = current;
    const room = this.viewport().getBoundingClientRect();
    const top = place.top < room.top || place.bottom > room.bottom;
    const left = place.left < room.left || place.right > room.right;
    if (!top && !left) return;
    this.viewport().scrollBy({
      top: top ? place.top - room.top - (room.height - place.height) / 2 : 0,
      left: left ? place.left - room.left - (room.width - place.width) / 2 : 0,
    });
  }

  protected commitPage(): void {
    const typed = this.typedPage();
    if (typed !== null && typed !== this.page()) this.goTo(typed);
    this.typedPage.set(this.page());
  }

  protected step(direction: 1 | -1): void {
    this.zoom.set(nextZoom(this.scale(), direction));
  }

  protected turn(): void {
    this.rotation.set(quarter(this.angle() + 90));
  }

  protected unlock(): void {
    if (!this.password() || !this.givePassword) return;
    this.status.set('loading');
    this.givePassword(this.password());
  }

  protected async download(): Promise<void> {
    const bytes = await this.opened()?.getData();
    if (!bytes) return;
    const src = this.src();
    const url = URL.createObjectURL(
      new Blob([bytes as Uint8Array<ArrayBuffer>], { type: 'application/pdf' }),
    );
    const link = this.dom.createElement('a');
    link.href = url;
    link.download = this.fileName() || nameFrom(typeof src === 'string' ? src : '');
    link.click();
    // At once would be too soon for a browser that starts the download a moment later.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }

  protected async followTo(target: unknown): Promise<void> {
    const document = this.opened();
    if (!document) return;
    try {
      const place = typeof target === 'string' ? await document.getDestination(target) : target;
      if (!Array.isArray(place)) return;
      const [page] = place as [unknown];
      const index =
        typeof page === 'number'
          ? page
          : await document.getPageIndex(page as Parameters<PdfDocument['getPageIndex']>[0]);
      if (document === this.opened()) this.goTo(index + 1);
    } catch {
      // A link to a page that the file does not have.
    }
  }

  private open(src: GogPdfSource | null, signal: AbortSignal): void {
    clearTimeout(this.typing);
    this.search.reset();
    this.searching.set(false);
    this.query.set('');
    this.opened.set(null);
    this.measured.set([]);
    this.failure.set(null);
    this.password.set('');
    this.wrongPassword.set(false);
    this.givePassword = null;
    this.anchor = { index: 0, share: 0 };
    this.middle = 0.5;
    this.reported = 0;
    this.near.set([0, 0]);
    this.status.set(src ? 'loading' : 'empty');
    if (src && this.isBrowser) void this.load(src, signal);
  }

  private async load(src: GogPdfSource, signal: AbortSignal): Promise<void> {
    const assetsUrl = this.assetsUrl();
    try {
      const engine = await startEngine(this.loadEngine, assetsUrl);
      // The engine takes the bytes away to its worker, so it gets a copy and the app keeps its own.
      const source =
        typeof src === 'string'
          ? new URL(src, this.dom.baseURI).href
          : src instanceof Uint8Array
            ? src.slice()
            : new Uint8Array(await src.arrayBuffer());
      if (signal.aborted) return;

      const task = openDocument(engine, source, assetsUrl);
      signal.addEventListener('abort', () => void task.destroy());
      task.onPassword = (give: (password: string) => void) => {
        if (signal.aborted) return;
        this.wrongPassword.set(this.password() !== '');
        this.password.set('');
        this.givePassword = give;
        this.status.set('password');
      };
      const document = await task.promise;
      const first = await sizeOf(document, 1);
      if (signal.aborted) return;

      this.measured.set(Array.from({ length: document.numPages }, () => first));
      this.engine.set(engine);
      this.opened.set(document);
      this.password.set('');
      this.status.set('ready');
      this.gogLoad.emit(document.numPages);
      if (this.query()) void this.find(this.query());
      await this.measurePages(document, signal);
    } catch (error) {
      if (signal.aborted || this.ready()) return;
      const reason = reasonOf(error);
      if (reason === 'engine') explainEngineError(error, assetsUrl);
      this.failure.set(reason);
      this.status.set('error');
      this.gogError.emit(reason);
    }
  }

  /** Pages of another size than the first are rare and matter: a drawing on its side among the letters. */
  private async measurePages(document: PdfDocument, signal: AbortSignal): Promise<void> {
    let sizes = [...this.measured()];
    let changed = false;
    for (let index = 1; index < sizes.length; index++) {
      const size = await sizeOf(document, index + 1);
      if (signal.aborted) return;
      if (size.width !== sizes[index].width || size.height !== sizes[index].height) {
        sizes[index] = size;
        changed = true;
      }
      const last = index === sizes.length - 1;
      if (changed && (last || index % MEASURED_AT_ONCE === 0)) {
        this.measured.set(sizes);
        sizes = [...sizes];
        changed = false;
      }
    }
  }

  private assetsUrl(): string {
    const url = this.config.assetsUrl ?? 'pdfjs/';
    return new URL(url.endsWith('/') ? url : `${url}/`, this.dom.baseURI).href;
  }

  private viewport(): HTMLElement {
    return this.host.querySelector<HTMLElement>('.gog-scroll__viewport')!;
  }

  private boxes(): PdfBox[] {
    return Array.from(this.pages()?.nativeElement.children ?? [], (page) => ({
      top: (page as HTMLElement).offsetTop,
      height: (page as HTMLElement).offsetHeight,
    }));
  }

  private measure(): void {
    const pages = this.pages()?.nativeElement;
    if (!pages) return;
    const viewport = this.viewport();
    // In a closed tab there is nothing to measure: every page would seem to be at the top.
    if (viewport.clientHeight === 0) {
      this.hidden = true;
      return;
    }
    const style = getComputedStyle(pages);
    const inline = parseFloat(style.paddingLeft) + parseFloat(style.paddingRight) || 0;
    const block = parseFloat(style.paddingTop) + parseFloat(style.paddingBottom) || 0;
    const room = {
      width: viewport.clientWidth - inline,
      height: viewport.clientHeight - block,
    };
    const { width, height } = this.room();
    if (room.width !== width || room.height !== height) this.room.set(room);
    if (this.hidden) this.place(this.anchor);
    this.hidden = false;
    this.look();
  }

  /** A share of a page keeps its place whatever the size; the start of one stands a gap below the edge. */
  private place(anchor: PdfAnchor): void {
    const boxes = this.boxes();
    if (boxes.length === 0) return;
    const viewport = this.viewport();
    const gap = anchor.share === 0 ? boxes[0].top : 0;
    this.anchor = anchor;
    if (viewport.clientHeight === 0) return;
    viewport.scrollTop = topOf(boxes, anchor) - gap;
    this.placed = viewport.scrollTop;
    this.near.set(pagesNear(boxes, viewport.scrollTop, viewport.clientHeight));
  }

  private centre(): void {
    const viewport = this.viewport();
    viewport.scrollLeft =
      this.middle * viewport.scrollWidth - viewport.clientWidth / 2 + leftmost(viewport);
  }

  /** What is in sight now: which pages to draw, and which one to report. */
  private look(): void {
    const boxes = this.boxes();
    if (boxes.length === 0) return;
    const viewport = this.viewport();
    const { scrollTop, clientHeight } = viewport;
    if (clientHeight === 0) return;
    this.middle =
      (viewport.scrollLeft - leftmost(viewport) + viewport.clientWidth / 2) / viewport.scrollWidth;
    this.near.set(pagesNear(boxes, scrollTop, clientHeight));
    // Near the end several pages are in sight, and the one asked for may not reach the top.
    if (this.placed !== null && Math.abs(scrollTop - this.placed) < SAME_PLACE) return;
    this.placed = null;
    this.anchor = anchorAt(boxes, scrollTop);
    this.report(pageAt(boxes, scrollTop + clientHeight / 2) + 1);
  }

  private report(page: number): void {
    this.reported = page;
    this.page.set(page);
  }

  /** A pinch on a trackpad arrives as a wheel with Ctrl. Without this the browser would zoom the whole site. */
  private onWheel(event: WheelEvent): void {
    if (!event.ctrlKey || event.deltaY === 0) return;
    event.preventDefault();
    const scale =
      this.scale() *
      Math.exp(-Math.sign(event.deltaY) * Math.min(Math.abs(event.deltaY), 25) * 0.01);
    this.zoom.set(
      Math.min(Math.max(+scale.toFixed(2), ZOOM_STEPS[0]), ZOOM_STEPS[ZOOM_STEPS.length - 1]),
    );
  }
}

/** `scrollLeft` at the left edge: right to left, it counts down from 0 at the right one. */
function leftmost(viewport: HTMLElement): number {
  const rtl = getComputedStyle(viewport).direction === 'rtl';
  return rtl ? viewport.clientWidth - viewport.scrollWidth : 0;
}

async function sizeOf(document: PdfDocument, number: number): Promise<PdfSize> {
  const { width, height } = (await document.getPage(number)).getViewport({ scale: 1 });
  return { width, height };
}
