import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  ElementRef,
  inject,
  input,
  model,
  NgZone,
  numberAttribute,
  output,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GOG_CONFIG, type GogImage, gogWarnIfUnnamed } from '@guildofgleks/ui/shared';

/** Built-in defaults, used when `GOG_CONFIG.labels` leaves them unset. */
const DEFAULT_LABELS = {
  previousSlide: 'Previous slide',
  nextSlide: 'Next slide',
  goToSlide: (slide: number) => `Go to slide ${slide}`,
  slidePosition: (slide: number, count: number) => `${slide} of ${count}`,
};

/** How long the scroll has to be still to count as over, where the browser has no `scrollend`. */
const SETTLE_MS = 150;

/** What says where the reader is: a dot for each position, `"2 / 12"`, or nothing. */
export type GogCarouselIndicator = 'dots' | 'counter' | 'none';

export interface GogCarouselItemContext<T = unknown> {
  $implicit: T;
  index: number;
  /** Whether this slide is in view. */
  active: boolean;
}

/** `gogItemClick`'s payload. */
export interface GogCarouselItemClick<T = unknown> {
  item: T;
  index: number;
}

/**
 * Draws a slide, for items that are not photos or a photo that needs more than its caption:
 *
 * ```html
 * <gog-carousel [items]="rooms()" ariaLabel="Rooms">
 *   <ng-template gogCarouselItem let-room let-index="index">…</ng-template>
 * </gog-carousel>
 * ```
 */
@Directive({ selector: 'ng-template[gogCarouselItem]' })
export class GogCarouselItemDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogCarouselItemContext<T>>>(TemplateRef);
  /** The same array as `items`, only to type `let-item`. */
  readonly gogCarouselItemTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _directive: GogCarouselItemDirective<T>,
    _context: unknown,
  ): _context is GogCarouselItemContext<T> {
    return true;
  }
}

/**
 * Slides in a row, one or a few in view. A swipe, a trackpad and the arrow keys move it because it is
 * a scroll container with snapping, and the buttons and dots scroll the same container. Without a
 * `gogCarouselItem` template the items are photos, `GogImage`.
 *
 * It never moves by itself.
 */
@Component({
  selector: 'gog-carousel',
  imports: [NgTemplateOutlet, GogIconComponent],
  templateUrl: './carousel.component.html',
  styleUrl: './carousel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogCarouselComponent<T = GogImage> {
  readonly items = input<readonly T[]>([]);
  /** The first slide in view, from 0. */
  readonly activeIndex = model(0);
  /** How many slides fit in view. `1.2` shows the edge of the next one. */
  readonly itemsPerView = input(1, { transform: numberAttribute });
  /** Next from the last slide goes to the first, and back. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** Makes every slide a button, which emits `gogItemClick`. */
  readonly clickable = input(false, { transform: booleanAttribute });
  readonly showArrows = input(true, { transform: booleanAttribute });
  /** Past ten slides or so a row of dots says nothing; use `'counter'`. */
  readonly indicator = input<GogCarouselIndicator>('dots');
  /** Names the region, e.g. "Photos of room 12". */
  readonly ariaLabel = input('');

  readonly gogItemClick = output<GogCarouselItemClick<T>>();

  private readonly labels = inject(GOG_CONFIG).labels;
  private readonly zone = inject(NgZone);
  private readonly region = viewChild.required<ElementRef<HTMLElement>>('region');
  private readonly viewport = viewChild.required<ElementRef<HTMLElement>>('viewport');

  protected readonly itemTemplate = contentChild(GogCarouselItemDirective, {
    read: TemplateRef<GogCarouselItemContext<T>>,
  });

  protected readonly previousLabel = this.labels?.previousSlide ?? DEFAULT_LABELS.previousSlide;
  protected readonly nextLabel = this.labels?.nextSlide ?? DEFAULT_LABELS.nextSlide;
  protected readonly goToLabel = this.labels?.goToSlide ?? DEFAULT_LABELS.goToSlide;

  protected readonly perView = computed(() => Math.max(1, this.itemsPerView() || 1));
  /** The last slide that can be the first in view. */
  private readonly lastStart = computed(() =>
    Math.max(0, Math.ceil(this.items().length - this.perView())),
  );
  protected readonly position = computed(() =>
    Math.min(Math.max(0, Math.trunc(this.activeIndex()) || 0), this.lastStart()),
  );
  protected readonly positions = computed(() =>
    Array.from({ length: this.lastStart() + 1 }, (_, index) => index),
  );
  protected readonly movable = computed(() => this.lastStart() > 0);
  protected readonly atStart = computed(() => !this.loop() && this.position() === 0);
  protected readonly atEnd = computed(() => !this.loop() && this.position() === this.lastStart());

  private placed = false;

  constructor() {
    afterRenderEffect(() => {
      const index = this.position();
      this.perView();
      this.items();
      untracked(() => this.scrollTo(index, this.placed));
      this.placed = true;
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      gogWarnIfUnnamed(
        this.region().nativeElement,
        'gog-carousel',
        'Set ariaLabel, such as "Photos of the room".',
      );
      this.zone.runOutsideAngular(() => destroyRef.onDestroy(this.watch()));
    });
  }

  protected positionLabel(index: number): string {
    const format = this.labels?.slidePosition ?? DEFAULT_LABELS.slidePosition;
    return format(index + 1, this.items().length);
  }

  protected inView(index: number): boolean {
    return index >= this.position() && index < this.position() + this.perView();
  }

  /** A slide with no template of its own is a photo. */
  protected asImage(item: T): GogImage {
    return item as unknown as GogImage;
  }

  protected step(by: 1 | -1): void {
    const last = this.lastStart();
    const next = this.position() + by;
    if (next >= 0 && next <= last) this.activeIndex.set(next);
    else if (this.loop()) this.activeIndex.set(next < 0 ? last : 0);
  }

  protected onKeydown(event: KeyboardEvent): void {
    // Keys pressed in a slide's own content are that content's.
    const target = event.target as HTMLElement;
    const onSlide = target.classList.contains('gog-carousel__press');
    if (!onSlide && target !== this.viewport().nativeElement) return;

    const forward = this.isRtl() ? 'ArrowLeft' : 'ArrowRight';
    const back = this.isRtl() ? 'ArrowRight' : 'ArrowLeft';
    if (event.key === forward) this.step(1);
    else if (event.key === back) this.step(-1);
    else if (event.key === 'Home') this.activeIndex.set(0);
    else if (event.key === 'End') this.activeIndex.set(this.lastStart());
    else return;

    event.preventDefault();
    if (onSlide)
      this.slide(this.position())?.querySelector('button')?.focus({ preventScroll: true });
  }

  private slide(index: number): HTMLElement | undefined {
    return this.viewport().nativeElement.children[index] as HTMLElement | undefined;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.viewport().nativeElement).direction === 'rtl';
  }

  /** How far the slide's start edge is from the viewport's, in the direction `scrollBy` takes. */
  private distance(slide: HTMLElement): number {
    const from = this.viewport().nativeElement.getBoundingClientRect();
    const to = slide.getBoundingClientRect();
    return this.isRtl() ? to.right - from.right : to.left - from.left;
  }

  private scrollTo(index: number, smooth: boolean): void {
    const slide = this.slide(index);
    if (!slide) return;
    const left = this.distance(slide);
    if (Math.abs(left) < 1) return;
    const still = matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    this.viewport().nativeElement.scrollBy?.({
      left,
      behavior: smooth && !still ? 'smooth' : 'instant',
    });
  }

  /** Follows the reader's own scrolling, and keeps the slide in place when the width changes. */
  private watch(): () => void {
    const viewport = this.viewport().nativeElement;
    const stop = new AbortController();
    const listen = { passive: true, signal: stop.signal };
    let timer: ReturnType<typeof setTimeout> | undefined;

    const settled = () => {
      if (!viewport.clientWidth || !this.movable()) return;
      const atEnd =
        Math.abs(viewport.scrollLeft) + viewport.clientWidth >= viewport.scrollWidth - 1;
      const index = atEnd ? this.lastStart() : this.nearest();
      if (index !== this.position()) this.activeIndex.set(index);
    };
    if ('onscrollend' in viewport) {
      viewport.addEventListener('scrollend', settled, listen);
    } else {
      // @legacy(chrome<114 safari<26.2) Delete the timer; `scrollend` does it.
      (viewport as HTMLElement).addEventListener(
        'scroll',
        () => {
          clearTimeout(timer);
          timer = setTimeout(settled, SETTLE_MS);
        },
        listen,
      );
    }

    let width = viewport.clientWidth;
    const resize =
      typeof ResizeObserver === 'undefined'
        ? null
        : new ResizeObserver(() => {
            if (viewport.clientWidth === width) return;
            width = viewport.clientWidth;
            if (width) this.scrollTo(this.position(), false);
          });
    resize?.observe(viewport);

    return () => {
      clearTimeout(timer);
      stop.abort();
      resize?.disconnect();
    };
  }

  private nearest(): number {
    let nearest = 0;
    let least = Infinity;
    Array.from(this.viewport().nativeElement.children).forEach((slide, index) => {
      const distance = Math.abs(this.distance(slide as HTMLElement));
      if (distance < least) [nearest, least] = [index, distance];
    });
    return Math.min(nearest, this.lastStart());
  }
}
