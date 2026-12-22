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
  effect,
  ElementRef,
  inject,
  input,
  model,
  NgZone,
  numberAttribute,
  output,
  signal,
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
  pauseSlides: 'Pause the slides',
  playSlides: 'Play the slides',
};

/** How long the scroll has to be still to count as over, where no `scrollend` says so. */
const SETTLE_MS = 150;

/** Copies past each end of an endless row beyond those in view: room for a few quick presses. */
const SPARE_COPIES = 3;

/** A rendered slide. `at` is its place in the row, below 0 and past the end for the copies. */
interface Cell<T> {
  readonly at: number;
  readonly index: number;
  readonly item: T;
}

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
 * It moves by itself only with `autoplayInterval`, and then has a button that stops it.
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
  /**
   * An endless row: past the last slide comes the first again, for a swipe as well as for the arrows,
   * and `activeIndex` starts over. Without it the row stops at its ends.
   */
  readonly loop = input(false, { transform: booleanAttribute });
  /**
   * Goes on to the next slide by itself every so many milliseconds; `0` never does. It waits while the
   * pointer or the keyboard's focus is on it, and starts paused for a reader who asked for less
   * motion. Without `loop` it stops at the last slide.
   */
  readonly autoplayInterval = input(0, { transform: numberAttribute });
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
  protected readonly pauseLabel = this.labels?.pauseSlides ?? DEFAULT_LABELS.pauseSlides;
  protected readonly playLabel = this.labels?.playSlides ?? DEFAULT_LABELS.playSlides;
  protected readonly goToLabel = this.labels?.goToSlide ?? DEFAULT_LABELS.goToSlide;

  protected readonly perView = computed(() => Math.max(1, this.itemsPerView() || 1));
  protected readonly movable = computed(() => this.items().length > this.perView());
  /** The last slide that can be the first in view; in an endless row any can. */
  private readonly lastStart = computed(() => {
    const count = this.items().length;
    if (!this.movable()) return 0;
    return this.loop() ? count - 1 : Math.ceil(count - this.perView());
  });
  protected readonly position = computed(() =>
    Math.min(Math.max(0, Math.trunc(this.activeIndex()) || 0), this.lastStart()),
  );
  protected readonly positions = computed(() =>
    Array.from({ length: this.lastStart() + 1 }, (_, index) => index),
  );

  /** Not before the browser has it: a row that starts with copies would first show those. */
  private readonly rendered = signal(false);
  /** How many copies stand before the first slide, and after the last. */
  private readonly copies = computed(() =>
    this.loop() && this.movable() && this.rendered()
      ? Math.min(this.items().length, Math.ceil(this.perView()) + SPARE_COPIES)
      : 0,
  );
  protected readonly cells = computed<readonly Cell<T>[]>(() => {
    const items = this.items();
    const copies = this.copies();
    return Array.from({ length: items.length + 2 * copies }, (_, i) => {
      const at = i - copies;
      const index = (at + items.length) % items.length;
      return { at, index, item: items[index] };
    });
  });

  protected readonly atStart = computed(() => !this.loop() && this.position() === 0);
  protected readonly atEnd = computed(() => !this.loop() && this.position() === this.lastStart());

  protected readonly autoplays = computed(() => this.autoplayInterval() > 0 && this.movable());
  /** What the button says: the reader's wish, which the pointer and the focus only interrupt. */
  protected readonly playing = signal(true);
  protected readonly hovered = signal(false);
  protected readonly focused = signal(false);
  protected readonly running = computed(
    () =>
      this.autoplays() && this.rendered() && this.playing() && !this.hovered() && !this.focused(),
  );

  private placed = false;
  /** A scroll of the component's own is under way; the reader's hand takes it over. */
  private moving = false;
  /** Which way the reader asked to go, for a row where both lead to the same slide. */
  private heading: 1 | -1 | 0 = 0;

  constructor() {
    let copies = 0;
    afterRenderEffect(() => {
      const index = this.position();
      this.perView();
      this.items();
      const smooth = this.placed && copies === this.copies();
      copies = this.copies();
      untracked(() => this.scrollTo(index, smooth));
      this.placed = true;
      this.heading = 0;
    });

    // Each slide gets its whole time, whoever brought it.
    effect((onCleanup) => {
      const interval = this.autoplayInterval();
      this.position();
      this.items();
      if (!this.running()) return;
      let timer: ReturnType<typeof setTimeout>;
      const wait = () => {
        timer = setTimeout(() => (this.canBeSeen() ? this.advance() : wait()), interval);
      };
      this.zone.runOutsideAngular(wait);
      onCleanup(() => clearTimeout(timer));
    });

    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (this.lessMotion()) this.playing.set(false);
      this.rendered.set(true);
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
    const count = this.items().length;
    const ahead = index - this.position();
    const steps = this.loop() ? (ahead + count) % count : ahead;
    return steps >= 0 && steps < this.perView();
  }

  /** A slide with no template of its own is a photo. */
  protected asImage(item: T): GogImage {
    return item as unknown as GogImage;
  }

  /** A slide and its copies are one to the reader: only the one in view, or else the original, is live. */
  protected isSpare({ at }: Cell<T>): boolean {
    const count = this.items().length;
    const end = this.position() + this.perView();
    if (!this.copies()) return false;
    return at < 0 || (at >= count ? at >= end : at + count < end);
  }

  protected step(by: 1 | -1): void {
    const last = this.lastStart();
    const next = this.position() + by;
    if (next >= 0 && next <= last) this.activeIndex.set(next);
    else if (this.loop()) this.activeIndex.set(next < 0 ? last : 0);
    else return;
    this.heading = by;
  }

  protected togglePlaying(): void {
    if (!this.playing() && this.atEnd()) this.activeIndex.set(0);
    this.playing.update((playing) => !playing);
  }

  /** The keyboard's focus holds the slides, except on the button that starts them. */
  protected onFocusIn(event: FocusEvent): void {
    const target = event.target as HTMLElement;
    this.focused.set(
      !target.classList.contains('gog-carousel__toggle') && target.matches(':focus-visible'),
    );
  }

  private advance(): void {
    if (!this.atEnd()) this.step(1);
    if (this.atEnd()) this.playing.set(false);
  }

  /** Not in another tab, out of sight, or behind a modal, which may be showing the same photo. */
  private canBeSeen(): boolean {
    const region = this.region().nativeElement;
    const { top, bottom } = region.getBoundingClientRect();
    const behind = Array.from(document.querySelectorAll('dialog[open]')).some(
      (dialog) => !dialog.contains(region),
    );
    return !document.hidden && !behind && bottom >= 0 && top <= innerHeight;
  }

  private lessMotion(): boolean {
    return !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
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
    return this.viewport().nativeElement.children[index + this.copies()] as HTMLElement | undefined;
  }

  private isRtl(): boolean {
    return getComputedStyle(this.viewport().nativeElement).direction === 'rtl';
  }

  /** How far the slide's start edge is from the viewport's, in the direction `scrollLeft` grows. */
  private distance(slide: HTMLElement): number {
    const from = this.viewport().nativeElement.getBoundingClientRect();
    const to = slide.getBoundingClientRect();
    return this.isRtl() ? to.right - from.right : to.left - from.left;
  }

  private scrollTo(index: number, smooth: boolean): void {
    const slide = this.slide(index);
    if (!slide) return;
    if (this.copies()) this.turn(index);
    const left = this.distance(slide);
    if (Math.abs(left) < 1) return;
    this.moving = true;
    this.move(left, smooth && !this.lessMotion() ? 'smooth' : 'instant');
  }

  /**
   * Moves an endless row by its whole length, which nobody can see, so that the way to the slide is
   * the one asked for, or else the shorter one.
   */
  private turn(index: number): void {
    const count = this.items().length;
    const start = this.distance(this.slide(0)!);
    const length = this.distance(this.slide(count)!) - start;
    if (!length) return;
    const now = (-start / length) * count;
    const copies = this.copies();
    const ways = [0, -1, 1]
      .map((turns) => ({ turns, from: now + turns * count }))
      .filter(
        ({ turns, from }) => !turns || (from >= -copies && from <= count + copies - this.perView()),
      )
      .map(({ turns, from }) => ({ turns, way: index - from }));
    const asked = ways.filter(({ way }) => way * this.heading > 0.01);
    const { turns } = (asked.length ? asked : ways).reduce((best, next) =>
      Math.abs(next.way) < Math.abs(best.way) - 0.01 ? next : best,
    );
    if (turns) this.shift(turns * length);
  }

  /** Without snapping, which would also straighten a row that is between two slides. */
  private shift(left: number): void {
    this.viewport().nativeElement.style.scrollSnapType = 'none';
    this.move(left, 'instant');
  }

  /** Not `scrollBy`, which `scroll-snap-stop` holds at the next slide. */
  private move(by: number, behavior: ScrollBehavior): void {
    const viewport = this.viewport().nativeElement;
    viewport.scrollTo?.({ left: viewport.scrollLeft + by, behavior });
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
        !this.copies() &&
        Math.abs(viewport.scrollLeft) + viewport.clientWidth >= viewport.scrollWidth - 1;
      const index = atEnd ? this.lastStart() : this.nearest();
      if (index === this.position()) {
        this.moving = false;
        // Back from a copy to the slide itself, so that there is always more to come.
        if (this.copies()) this.scrollTo(index, false);
        viewport.style.scrollSnapType = '';
      }
      // Still on its way: one move cut short by the next one ends between slides.
      else if (!this.moving) this.activeIndex.set(index);
    };
    const taken = () => {
      this.moving = false;
      viewport.style.scrollSnapType = '';
    };
    const settleSoon = () => {
      clearTimeout(timer);
      timer = setTimeout(() => {
        timer = undefined;
        settled();
      }, SETTLE_MS);
    };
    viewport.addEventListener('wheel', taken, listen);
    viewport.addEventListener('touchstart', taken, listen);
    if ('onscrollend' in viewport) {
      viewport.addEventListener(
        'scrollend',
        () => {
          clearTimeout(timer);
          timer = undefined;
          settled();
        },
        listen,
      );
      // WebKit sends no `scrollend` after a turn of the wheel that it does not animate.
      viewport.addEventListener('wheel', settleSoon, listen);
      viewport.addEventListener('scroll', () => timer !== undefined && settleSoon(), listen);
    } else {
      // @legacy(chrome<114 safari<26.2) Delete the timer; `scrollend` does it.
      (viewport as HTMLElement).addEventListener('scroll', settleSoon, listen);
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
    const count = this.items().length;
    return this.copies()
      ? (nearest - this.copies() + count) % count
      : Math.min(nearest, this.lastStart());
  }
}
