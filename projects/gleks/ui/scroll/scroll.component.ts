import { isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
  PLATFORM_ID,
  afterNextRender,
  afterRenderEffect,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
  viewChild,
  booleanAttribute,
} from '@angular/core';

import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GogScrollAxis,
  GogScrollOverscrollBehavior,
  GogScrollSize,
  gogWarnIfUnnamed,
  resolveLengthToken,
} from '@guildofgleks/ui/shared';

/** Snapshot of the viewport's native scroll geometry, emitted on every scroll/resize. */
export interface GogScrollMetrics {
  scrollTop: number;
  scrollLeft: number;
  scrollHeight: number;
  scrollWidth: number;
  clientHeight: number;
  clientWidth: number;
}

/** The axis `gogReachStart` / `gogReachEnd` report reaching an edge on. */
export type GogScrollDirection = 'vertical' | 'horizontal';

/** A sub-pixel overflow reading is rounding noise, not real scrollable content. */
const OVERFLOW_EPSILON = 1;
/** Portion of the viewport paged per track click, leaving visual continuity with the old view. */
const TRACK_CLICK_PAGE_RATIO = 0.9;
/** Built-in fallbacks — the bottom of each input's GOG_CONFIG.scroll ?? this chain. */
const DEFAULT_SIZE: GogScrollSize = 'normal';
const DEFAULT_AUTO_HIDE = true;
const DEFAULT_HIDE_DELAY = 800;
const DEFAULT_OVERSCROLL_BEHAVIOR: GogScrollOverscrollBehavior = 'auto';
const DEFAULT_SHOW_TRACK = true;
const DEFAULT_HORIZONTAL_WHEEL = false;
/**
 * `WheelEvent.deltaY` is only in pixels when `deltaMode` is `DOM_DELTA_PIXEL`. Firefox reports
 * lines, where a notch is about 3 — scrolling by that raw number moves three pixels and looks
 * broken. These convert a notch into something comparable to the pixel case: roughly one line of
 * text, and for the page mode the viewport's own width, resolved at the call site.
 */
const WHEEL_LINE_HEIGHT_PX = 16;

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/**
 * Drop-in replacement for a native `overflow: auto` region: the content still scrolls
 * natively (wheel, touch, keyboard, focus-into-view all keep working unmodified), only the
 * browser's own scrollbar chrome is hidden and replaced with a themeable, draggable
 * overlay thumb built from plain pointer events + `ResizeObserver` — no CDK involved, to
 * stay consistent with the rest of this library's hand-rolled overlay/positioning code.
 */
@Component({
  selector: 'gog-scroll',
  imports: [],
  templateUrl: './scroll.component.html',
  styleUrl: './scroll.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogScrollComponent {
  /** Which axes get an overlay thumb. Native scrolling on the other axis is unaffected. */
  readonly axis = input<GogScrollAxis>('vertical');
  /** Unset, falls back to `GOG_CONFIG.scroll.size`, then to `'normal'`. */
  readonly size = input<GogScrollSize | undefined>(undefined);
  /**
   * Fades the thumb out after `hideDelay` ms of inactivity; false keeps it always visible.
   * Unset, falls back to `GOG_CONFIG.scroll.autoHide`, then to `true`.
   */
  readonly autoHide = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Unset, falls back to `GOG_CONFIG.scroll.hideDelay`, then to `800`. */
  readonly hideDelay = input<number | undefined>(undefined);
  /** Pixel distance from an edge that still counts as "reached" for gogReachStart/End. */
  readonly reachThreshold = input(0);
  /**
   * Renders the viewport as its own tab stop (`tabindex="0"`, `role="region"`) per the
   * WAI-ARIA scrollable-region pattern — **while its content actually overflows**. A region with
   * nothing to scroll is a dead stop for a keyboard reader, so the stop, the role and the name
   * come and go with the overflow the component already measures for its thumb (before the first
   * measurement, on the server, it is a stop). Turn off when nesting inside a component that
   * already owns focus/keyboard handling (a listbox panel, a dialog body) so this doesn't
   * add a redundant stop — the descendants' own focus still auto-scrolls into view either way.
   */
  readonly focusable = input(true, { transform: booleanAttribute });
  /**
   * Names the viewport while it is a scrolling region. A region that scrolls and has no name warns
   * in dev mode; a `gog-table` passes its own `ariaLabel` here.
   */
  readonly ariaLabel = input('');
  /**
   * What happens when a scroll gesture reaches this instance's edge. Unset, falls back to
   * `GOG_CONFIG.scroll.overscrollBehavior`, then to `'auto'`. See `GogScrollOverscrollBehavior`
   * for what each value does.
   */
  readonly overscrollBehavior = input<GogScrollOverscrollBehavior | undefined>(undefined);
  /**
   * Whether the overlay thumb/track ever renders. Native scrolling — wheel, touch, keyboard,
   * focus-into-view, and any programmatic `scrollTo`/`scrollIntoView` — keeps working exactly
   * the same either way; this only controls the visual affordance, not `overflow` or scroll
   * containment (see `viewportOverflowY`/`X`). Off suits a viewport whose *position* is already
   * driven some other way — `gog-tabs`' `scrollActiveIntoView` is the case this exists for,
   * where a second, independent scroll indicator next to the active-tab underline reads as two
   * conflicting signals for the same thing. Unset, falls back to `GOG_CONFIG.scroll.showTrack`,
   * then to `true`.
   */
  readonly showTrack = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /**
   * Turns a vertical wheel into horizontal scrolling, for the case where the container has
   * nothing to scroll vertically. Without it, hovering a horizontal-only region and turning the
   * wheel scrolls the *page* — the browser's own behaviour, and the single most reported thing
   * about this component.
   *
   * Only ever acts when all of this holds, so it cannot take a gesture that was meant for
   * something else: this viewport is not itself scrollable vertically, the event carries no
   * horizontal delta of its own (a trackpad or `Shift`+wheel already speaks horizontal and the
   * browser handles those correctly), `ctrlKey` is clear (that is pinch-zoom), and there is
   * horizontal room left in the direction of the turn. **That last one is the whole
   * scroll-chaining story:** once the content is against its end, the event is left alone, so
   * the page picks it up exactly as it would have. Intercepting unconditionally would make the
   * wheel go dead over a scrolled-to-the-end region, which is a worse bug than the one this
   * fixes. `overscrollBehavior: 'contain'` still contains it — that boundary is the browser's
   * and this never reaches past it.
   *
   * Unset, falls back to `GOG_CONFIG.scroll.horizontalWheel`, then to `false`. Off by default
   * because it changes what an existing `axis="horizontal"` instance does with a gesture it
   * currently passes on, and one `provideGogConfig` line turns it on everywhere.
   */
  readonly horizontalWheel = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /**
   * Gives the content the viewport's own height, so that a child with `height: 100%` fills it, as it
   * would in a plain `overflow: auto` box. Taller content still scrolls. Without it the content is as
   * tall as what is in it, and a percentage has nothing to be a part of.
   */
  readonly fill = input(false, { transform: booleanAttribute });

  readonly gogScroll = output<GogScrollMetrics>();
  readonly gogReachStart = output<GogScrollDirection>();
  readonly gogReachEnd = output<GogScrollDirection>();

  protected readonly viewportRef = viewChild.required<ElementRef<HTMLDivElement>>('viewport');
  protected readonly contentRef = viewChild.required<ElementRef<HTMLDivElement>>('content');

  protected readonly showTrackV = signal(false);
  protected readonly showTrackH = signal(false);
  /**
   * Flips true once the first real measurement has run. Before that (SSR, or the client
   * frame before hydration/afterNextRender fires), an allowed axis defaults to `auto` — the
   * same safe, always-clips behavior this component had before viewportOverflowY/X existed —
   * rather than guessing `visible` from a `showTrackV`/`H` that just hasn't been measured yet.
   */
  private readonly measured = signal(false);
  /**
   * `overflow-y`/`overflow-x` on the viewport, driven by measured overflow rather than a
   * static `axis`-only class. Any axis that isn't *currently, actually* scrolling — because
   * it's disabled by `axis`, or because it's allowed but the content doesn't overflow it —
   * gets `visible`, never `hidden`/`auto`. A non-`visible` overflow value makes the viewport
   * a "scroll container" per spec regardless of whether it has anything to scroll, which
   * becomes the containing block for `position: sticky` descendants (e.g. gog-table's sticky
   * header) and a scroll-chaining boundary for wheel input. Left non-visible on a disabled or
   * unneeded axis, an instance nested inside another scroller — axis="horizontal" wrapping a
   * table that fits, itself inside a taller outer gog-scroll — would silently swallow the
   * outer axis's wheel scroll and break its sticky headers, even though this instance itself
   * never visibly scrolls that axis. `visible` whenever the axis is inert avoids both.
   */
  /** `focusable`, narrowed to when there is something to scroll. See `focusable`. */
  protected readonly isTabStop = computed(
    () => this.focusable() && (!this.measured() || this.showTrackV() || this.showTrackH()),
  );
  protected readonly viewportOverflowY = computed(() => {
    if (this.axis() === 'horizontal') return 'visible';
    if (!this.measured()) return 'auto';
    return this.showTrackV() ? 'auto' : 'visible';
  });
  protected readonly viewportOverflowX = computed(() => {
    if (this.axis() === 'vertical') return 'visible';
    if (!this.measured()) return 'auto';
    return this.showTrackH() ? 'auto' : 'visible';
  });
  /** App/subtree-wide fallbacks for the inputs above that don't set their own value. */
  private readonly globalConfig = inject(GOG_CONFIG);
  protected readonly resolvedSize = computed(
    () => this.size() ?? this.globalConfig.scroll?.size ?? DEFAULT_SIZE,
  );
  protected readonly resolvedAutoHide = computed(
    () => this.autoHide() ?? this.globalConfig.scroll?.autoHide ?? DEFAULT_AUTO_HIDE,
  );
  protected readonly resolvedHideDelay = computed(
    () => this.hideDelay() ?? this.globalConfig.scroll?.hideDelay ?? DEFAULT_HIDE_DELAY,
  );
  protected readonly resolvedOverscrollBehavior = computed(
    () =>
      this.overscrollBehavior() ??
      this.globalConfig.scroll?.overscrollBehavior ??
      DEFAULT_OVERSCROLL_BEHAVIOR,
  );
  protected readonly resolvedShowTrack = computed(
    () => this.showTrack() ?? this.globalConfig.scroll?.showTrack ?? DEFAULT_SHOW_TRACK,
  );
  protected readonly resolvedHorizontalWheel = computed(
    () =>
      this.horizontalWheel() ??
      this.globalConfig.scroll?.horizontalWheel ??
      DEFAULT_HORIZONTAL_WHEEL,
  );
  /**
   * Only applies `resolvedOverscrollBehavior` on an axis that's actually acting as a scroll
   * container — on an axis that's `visible` (see viewportOverflowY/X above) there is no
   * scroll boundary on it to contain in the first place.
   */
  protected readonly viewportOverscrollY = computed(() =>
    this.showTrackV() ? this.resolvedOverscrollBehavior() : 'auto',
  );
  protected readonly viewportOverscrollX = computed(() =>
    this.showTrackH() ? this.resolvedOverscrollBehavior() : 'auto',
  );
  protected readonly thumbSizeV = signal(100);
  protected readonly thumbPosV = signal(0);
  protected readonly thumbSizeH = signal(100);
  protected readonly thumbPosH = signal(0);
  protected readonly interacting = signal(false);
  protected readonly dragAxis = signal<GogScrollDirection | null>(null);

  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly destroyRef = inject(DestroyRef);

  private readonly zone = inject(NgZone);

  private resizeObserver: ResizeObserver | null = null;
  private childObserver: MutationObserver | null = null;
  private updateFrame: number | null = null;
  private hideTimer: ReturnType<typeof setTimeout> | null = null;

  /** Read once per token change instead of per drag/scroll tick — see refreshTokens(). */
  private thumbMinSizePx = 32;

  private dragStartPointer = 0;
  private dragStartScroll = 0;
  private dragTrackLength = 0;
  private dragThumbSizePct = 100;

  private readonly reachState: Record<GogScrollDirection, { start: boolean; end: boolean }> = {
    vertical: { start: true, end: false },
    horizontal: { start: true, end: false },
  };

  constructor() {
    if (!this.isBrowser) return;

    afterNextRender(() => {
      const viewportEl = this.viewportRef().nativeElement;
      const contentEl = this.contentRef().nativeElement;

      this.refreshTokens();

      // Not implemented by jsdom (so: absent in unit tests) and by very old browsers —
      // degrades to a single initial measurement instead of tracking live resizes.
      if (typeof ResizeObserver !== 'undefined') {
        const observer = new ResizeObserver(() => this.scheduleMeasure());
        observer.observe(viewportEl);
        observer.observe(contentEl);
        this.resizeObserver = observer;
        this.watchChildren();
      }

      this.scheduleMeasure();
    });

    // The region exists only while the content overflows, so the name is checked when it appears.
    afterRenderEffect(() => {
      if (!this.isTabStop()) return;
      gogWarnIfUnnamed(
        this.viewportRef().nativeElement,
        'gog-scroll',
        'Set ariaLabel on the gog-scroll, or on the gog-table it scrolls.',
      );
    });

    // Listened for only where it can do something. A wheel listener that may prevent the scroll makes
    // the browser wait for it on every turn, and a move over the viewport fires constantly, so a
    // viewport without `horizontalWheel`, or with no hidden track to bring up, has neither.
    afterRenderEffect((onCleanup) => {
      if (!this.resolvedHorizontalWheel()) return;
      const el = this.viewportRef().nativeElement;
      const onWheel = (event: WheelEvent) => this.onWheel(event);
      el.addEventListener('wheel', onWheel, { passive: false });
      onCleanup(() => el.removeEventListener('wheel', onWheel));
    });
    afterRenderEffect((onCleanup) => {
      const hasTrack = this.resolvedShowTrack() && (this.showTrackV() || this.showTrackH());
      if (!hasTrack || !this.resolvedAutoHide()) return;
      const el = this.viewportRef().nativeElement;
      const onActivity = () => this.onActivity();
      // Outside the zone: the signal schedules its own render, and only when it changes, where
      // inside it every pixel of movement would run change detection over the whole app.
      this.zone.runOutsideAngular(() => {
        el.addEventListener('pointerenter', onActivity, { passive: true });
        el.addEventListener('pointermove', onActivity, { passive: true });
      });
      onCleanup(() => {
        el.removeEventListener('pointerenter', onActivity);
        el.removeEventListener('pointermove', onActivity);
      });
    });

    // Re-measures on axis/size changes; guarded because this also fires once before
    // afterNextRender has run, when there is nothing yet to measure.
    effect(() => {
      this.axis();
      this.resolvedSize();
      this.fill();
      if (!this.resizeObserver) return;
      this.watchChildren();
      this.refreshTokens();
      this.scheduleMeasure();
    });

    this.destroyRef.onDestroy(() => {
      this.resizeObserver?.disconnect();
      this.childObserver?.disconnect();
      if (this.updateFrame !== null) cancelAnimationFrame(this.updateFrame);
      if (this.hideTimer !== null) clearTimeout(this.hideTimer);
    });
  }

  /** Scrolls the viewport exactly like `Element.scrollTo` — this simply forwards to it. */
  scrollTo(options: ScrollToOptions): void {
    this.viewportRef().nativeElement.scrollTo(options);
  }

  scrollToTop(behavior: ScrollBehavior = 'smooth'): void {
    this.viewportRef().nativeElement.scrollTo({ top: 0, behavior });
  }

  scrollToBottom(behavior: ScrollBehavior = 'smooth'): void {
    const el = this.viewportRef().nativeElement;
    el.scrollTo({ top: el.scrollHeight, behavior });
  }

  scrollToLeft(behavior: ScrollBehavior = 'smooth'): void {
    this.viewportRef().nativeElement.scrollTo({ left: 0, behavior });
  }

  scrollToRight(behavior: ScrollBehavior = 'smooth'): void {
    const el = this.viewportRef().nativeElement;
    el.scrollTo({ left: el.scrollWidth, behavior });
  }

  protected onScroll(): void {
    this.interacting.set(true);
    this.restartHideTimer();
    this.scheduleMeasure();
  }

  private onActivity(): void {
    this.interacting.set(true);
    this.restartHideTimer();
  }

  /**
   * See the `horizontalWheel` input for the rules. Every early return here hands the event back
   * to the browser untouched, which is the default this feature is a narrow exception to.
   */
  private onWheel(event: WheelEvent): void {
    if (!this.resolvedHorizontalWheel()) return;
    // Pinch-zoom arrives as a wheel event with ctrlKey set, on every platform.
    if (event.ctrlKey) return;
    // The device (or Shift) already produced a horizontal delta; the browser applies it
    // correctly and translating on top would double the movement.
    if (event.deltaX !== 0 || event.deltaY === 0) return;

    const viewport = this.viewportRef().nativeElement;
    // A viewport that can still scroll vertically was the target of this gesture. Checked
    // against live geometry rather than `axis`, so `axis="both"` behaves the way a reader
    // expects on both counts: the wheel scrolls down while there is down to go, and turns into
    // horizontal only once there is not.
    if (viewport.scrollHeight - viewport.clientHeight > 0) return;

    const maxScrollLeft = viewport.scrollWidth - viewport.clientWidth;
    if (maxScrollLeft <= 0) return;

    const delta = this.wheelDeltaToPixels(event, viewport.clientWidth);
    const next = clamp(viewport.scrollLeft + delta, 0, maxScrollLeft);
    // Already against the end in the direction of the turn: leave the event alone so it chains
    // to the page, which is what it would have done anyway.
    if (next === viewport.scrollLeft) return;

    event.preventDefault();
    viewport.scrollLeft = next;
  }

  private wheelDeltaToPixels(event: WheelEvent, viewportWidth: number): number {
    if (event.deltaMode === WheelEvent.DOM_DELTA_LINE) return event.deltaY * WHEEL_LINE_HEIGHT_PX;
    if (event.deltaMode === WheelEvent.DOM_DELTA_PAGE) return event.deltaY * viewportWidth;
    return event.deltaY;
  }

  protected onTrackPointerDown(event: PointerEvent, axis: GogScrollDirection): void {
    // Only the empty track background pages the view; a click that landed on the thumb
    // itself already got a dedicated handler and stopped propagation before reaching here.
    if (event.target !== event.currentTarget) return;
    event.preventDefault();

    const track = event.currentTarget as HTMLElement;
    const rect = track.getBoundingClientRect();
    const viewportEl = this.viewportRef().nativeElement;

    if (axis === 'vertical') {
      const clickRatio = (event.clientY - rect.top) / rect.height;
      const thumbCenter = this.thumbPosV() / 100 + this.thumbSizeV() / 200;
      const direction = clickRatio < thumbCenter ? -1 : 1;
      viewportEl.scrollBy({
        top: direction * viewportEl.clientHeight * TRACK_CLICK_PAGE_RATIO,
        behavior: 'smooth',
      });
    } else {
      const clickRatio = (event.clientX - rect.left) / rect.width;
      const thumbCenter = this.thumbPosH() / 100 + this.thumbSizeH() / 200;
      const direction = clickRatio < thumbCenter ? -1 : 1;
      viewportEl.scrollBy({
        left: direction * viewportEl.clientWidth * TRACK_CLICK_PAGE_RATIO,
        behavior: 'smooth',
      });
    }

    this.interacting.set(true);
    this.restartHideTimer();
  }

  protected onThumbPointerDown(event: PointerEvent, axis: GogScrollDirection): void {
    event.preventDefault();
    event.stopPropagation();

    const thumb = event.currentTarget as HTMLElement;
    thumb.setPointerCapture(event.pointerId);

    const track = thumb.parentElement as HTMLElement;
    const viewportEl = this.viewportRef().nativeElement;

    this.dragAxis.set(axis);
    this.dragStartPointer = axis === 'vertical' ? event.clientY : event.clientX;
    this.dragStartScroll = axis === 'vertical' ? viewportEl.scrollTop : viewportEl.scrollLeft;
    this.dragTrackLength = axis === 'vertical' ? track.clientHeight : track.clientWidth;
    this.dragThumbSizePct = axis === 'vertical' ? this.thumbSizeV() : this.thumbSizeH();
  }

  protected onThumbPointerMove(event: PointerEvent, axis: GogScrollDirection): void {
    if (this.dragAxis() !== axis) return;

    const viewportEl = this.viewportRef().nativeElement;
    const pointer = axis === 'vertical' ? event.clientY : event.clientX;
    const delta = pointer - this.dragStartPointer;
    // Only the track length left over once the thumb's own size is subtracted actually
    // maps to travel distance — a thumb spanning the whole track has nowhere to move.
    const freeTrackLength = this.dragTrackLength * (1 - this.dragThumbSizePct / 100);
    if (freeTrackLength <= 0) return;

    const scrollable =
      axis === 'vertical'
        ? viewportEl.scrollHeight - viewportEl.clientHeight
        : viewportEl.scrollWidth - viewportEl.clientWidth;
    const nextScroll = this.dragStartScroll + (delta / freeTrackLength) * scrollable;

    if (axis === 'vertical') {
      viewportEl.scrollTop = nextScroll;
    } else {
      viewportEl.scrollLeft = nextScroll;
    }
  }

  protected onThumbPointerUp(event: PointerEvent): void {
    const thumb = event.currentTarget as HTMLElement;
    if (thumb.hasPointerCapture(event.pointerId)) {
      thumb.releasePointerCapture(event.pointerId);
    }
    this.dragAxis.set(null);
    this.restartHideTimer();
  }

  private restartHideTimer(): void {
    if (this.hideTimer !== null) {
      clearTimeout(this.hideTimer);
      this.hideTimer = null;
    }
    if (!this.resolvedAutoHide()) return;

    this.hideTimer = setTimeout(() => {
      if (this.dragAxis() === null) this.interacting.set(false);
    }, this.resolvedHideDelay());
  }

  /** Reads the tokens that feed thumb-size math. Cheap, but still only once per change. */
  private refreshTokens(): void {
    const viewport = this.viewportRef().nativeElement;
    this.thumbMinSizePx = resolveLengthToken(viewport, '--gog-scroll-thumb-min-size', 32);
  }

  /**
   * Sideways, the content's own box says nothing: it stays as wide as the viewport while a child
   * grows past it. So the projected elements are observed too, where the axis can scroll that way, or
   * where `fill` holds the height still as well.
   */
  private watchChildren(): void {
    const observer = this.resizeObserver;
    if (!observer || this.childObserver || (this.axis() === 'vertical' && !this.fill())) return;
    const contentEl = this.contentRef().nativeElement;
    for (const child of Array.from(contentEl.children)) observer.observe(child);
    this.childObserver = new MutationObserver((records) => {
      for (const { addedNodes, removedNodes } of records) {
        removedNodes.forEach((node) => node instanceof Element && observer.unobserve(node));
        addedNodes.forEach((node) => node instanceof Element && observer.observe(node));
      }
      this.scheduleMeasure();
    });
    this.childObserver.observe(contentEl, { childList: true });
  }

  /** Coalesces scroll/resize bursts into one measurement per frame. */
  private scheduleMeasure(): void {
    if (this.updateFrame !== null) return;
    this.updateFrame = requestAnimationFrame(() => {
      this.updateFrame = null;
      this.measure();
    });
  }

  private measure(): void {
    const el = this.viewportRef().nativeElement;
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = el;

    const axis = this.axis();
    const canV = axis !== 'horizontal';
    const canH = axis !== 'vertical';
    const overflowV = canV && scrollHeight - clientHeight > OVERFLOW_EPSILON;
    const overflowH = canH && scrollWidth - clientWidth > OVERFLOW_EPSILON;

    this.showTrackV.set(overflowV);
    this.showTrackH.set(overflowH);
    this.measured.set(true);

    if (overflowV) {
      const minPct = clientHeight > 0 ? (this.thumbMinSizePx / clientHeight) * 100 : 0;
      const sizePct = clamp((clientHeight / scrollHeight) * 100, minPct, 100);
      const scrollableV = scrollHeight - clientHeight;
      const ratioV = scrollableV > 0 ? scrollTop / scrollableV : 0;
      this.thumbSizeV.set(sizePct);
      this.thumbPosV.set(ratioV * (100 - sizePct));
    }

    if (overflowH) {
      const minPct = clientWidth > 0 ? (this.thumbMinSizePx / clientWidth) * 100 : 0;
      const sizePct = clamp((clientWidth / scrollWidth) * 100, minPct, 100);
      const scrollableH = scrollWidth - clientWidth;
      const ratioH = scrollableH > 0 ? scrollLeft / scrollableH : 0;
      this.thumbSizeH.set(sizePct);
      // Under RTL `scrollLeft` counts down from zero, and zero is the right-hand end.
      const fromLeft = getComputedStyle(el).direction === 'rtl' ? 1 + ratioH : ratioH;
      this.thumbPosH.set(fromLeft * (100 - sizePct));
    }

    this.gogScroll.emit({
      scrollTop,
      scrollLeft,
      scrollHeight,
      scrollWidth,
      clientHeight,
      clientWidth,
    });
    // Only for axes this instance actually scrolls — otherwise the disabled axis is
    // trivially "at both ends" on the very first measurement and fires once for free.
    if (canV) this.checkReach('vertical', scrollTop, scrollHeight, clientHeight, overflowV);
    if (canH)
      this.checkReach('horizontal', Math.abs(scrollLeft), scrollWidth, clientWidth, overflowH);
  }

  private checkReach(
    axis: GogScrollDirection,
    position: number,
    scrollSize: number,
    clientSize: number,
    overflow: boolean,
  ): void {
    const threshold = this.reachThreshold();
    const atStart = !overflow || position <= threshold;
    const atEnd = !overflow || position + clientSize >= scrollSize - threshold;
    const state = this.reachState[axis];

    if (atStart && !state.start) this.gogReachStart.emit(axis);
    if (atEnd && !state.end) this.gogReachEnd.emit(axis);
    state.start = atStart;
    state.end = atEnd;
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogScrollComponent`. Removed in 22.0.0. */
export const ScrollComponent = GogScrollComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogScrollComponent`. Removed in 22.0.0. */
export type ScrollComponent = GogScrollComponent;
