import {
  afterRenderEffect,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  input,
  linkedSignal,
  model,
  signal,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GOG_CONFIG, type GogImage } from '@guildofgleks/ui/shared';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

/** Built-in defaults, used when `GOG_CONFIG.labels` leaves them unset. */
const DEFAULT_LABELS = {
  imageViewer: 'Image viewer',
  closeImageViewer: 'Close',
  previousImage: 'Previous image',
  nextImage: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  imageError: 'The image did not load.',
  slidePosition: (slide: number, count: number) => `${slide} of ${count}`,
};

const MAX_ZOOM = 5;
const ZOOM_STEP = 1.5;
/** What a double click zooms to. */
const DOUBLE_CLICK_ZOOM = 2.5;
/** How far a pointer moves before a press is a drag, and a drag is a swipe. */
const DRAG_PX = 6;
const SWIPE_PX = 56;

/** How long a still mouse leaves the buttons over the photo. */
const IDLE_MS = 2500;

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Where the image is: its scale, and its centre's offset from the centre of the stage. */
interface View extends Point {
  readonly zoom: number;
}

const FIT: View = { zoom: 1, x: 0, y: 0 };

/**
 * Photos over the whole window, to look at closely: next and previous, zoom, and a drag of the zoomed
 * image.
 *
 * ```html
 * <gog-image-viewer [images]="photos()" [(open)]="viewing" [(activeIndex)]="index" />
 * ```
 *
 * It is a native modal `<dialog>`: it opens over everything from wherever it stands, the page behind
 * it cannot be reached, and the focus goes back where it was on closing. It needs no outlet.
 */
@Component({
  selector: 'gog-image-viewer',
  imports: [GogIconComponent, GogSpinnerComponent],
  templateUrl: './image-viewer.component.html',
  styleUrl: './image-viewer.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogImageViewerComponent {
  readonly images = input<readonly GogImage[]>([]);
  /** Two-way: Escape, the close button and a press beside the image set it `false`. */
  readonly open = model(false);
  /** The image shown, from 0. */
  readonly activeIndex = model(0);
  /** Next from the last image goes to the first, and back. */
  readonly loop = input(false, { transform: booleanAttribute });
  /** A row of small copies under the image, to pick from. */
  readonly showThumbnails = input(false, { transform: booleanAttribute });
  /** Names the window, e.g. "Photos of room 12". Unset, `GOG_CONFIG.labels.imageViewer`. */
  readonly ariaLabel = input('');

  private readonly configured = inject(GOG_CONFIG).labels;
  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private readonly stage = viewChild<ElementRef<HTMLElement>>('stage');
  private readonly picture = viewChild<ElementRef<HTMLImageElement>>('picture');
  private readonly closeButton = viewChild<ElementRef<HTMLButtonElement>>('closeButton');
  private readonly strip = viewChild<ElementRef<HTMLElement>>('strip');

  protected readonly labels = { ...DEFAULT_LABELS, ...definedOnly(this.configured ?? {}) };
  protected readonly name = computed(() => this.ariaLabel() || this.labels.imageViewer);

  protected readonly index = computed(() =>
    Math.min(
      Math.max(0, Math.trunc(this.activeIndex()) || 0),
      Math.max(0, this.images().length - 1),
    ),
  );
  protected readonly current = computed(() => this.images()[this.index()]);
  protected readonly several = computed(() => this.images().length > 1);
  protected readonly atStart = computed(() => !this.loop() && this.index() === 0);
  protected readonly atEnd = computed(
    () => !this.loop() && this.index() === this.images().length - 1,
  );

  /** The image on the stage; opening it again or moving on starts each of these anew. */
  private readonly shown = computed(() => (this.open() ? this.current()?.src : undefined));
  protected readonly view = linkedSignal<string | undefined, View>({
    source: this.shown,
    computation: () => FIT,
  });
  protected readonly status = linkedSignal<string | undefined, 'loading' | 'ready' | 'error'>({
    source: this.shown,
    computation: () => 'loading',
  });
  protected readonly dragging = signal(false);
  protected readonly zoomed = computed(() => this.view().zoom > 1);
  /** Keeps the caption's row for every image, so that moving on does not shift the photo. */
  protected readonly captioned = computed(() => this.images().some((image) => !!image.caption));
  /** The mouse has been still: the buttons fade out. Never for the keyboard or a finger. */
  protected readonly idle = signal(false);
  private idleTimer: ReturnType<typeof setTimeout> | undefined;
  protected readonly atMaxZoom = computed(() => this.view().zoom >= MAX_ZOOM);

  private readonly pointers = new Map<number, Point>();
  private press: { from: Point; view: View; onImage: boolean; moved: boolean } | null = null;
  private pinch: { distance: number; view: View } | null = null;
  private lastPressOnImage = false;

  constructor() {
    afterRenderEffect(() => {
      const dialog = this.dialog().nativeElement;
      if (this.open() && !dialog.open) {
        dialog.showModal?.();
        this.closeButton()?.nativeElement.focus({ preventScroll: true });
      } else if (!this.open() && dialog.open) {
        dialog.close();
      }
    });
    // Closed rather than removed, so that the browser gives the focus back.
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.idleTimer);
      const dialog = this.dialog().nativeElement;
      if (dialog.open) dialog.close();
    });

    // The neighbours are fetched ahead, so moving on does not wait.
    afterRenderEffect(() => {
      if (this.status() !== 'ready' || !this.several()) return;
      for (const by of [1, -1] as const) {
        const next = this.neighbour(by);
        if (next !== null) new Image().src = this.images()[next].src;
      }
    });
    afterRenderEffect(() => {
      const strip = this.strip()?.nativeElement;
      const thumbnail = strip?.children[this.index()];
      thumbnail?.scrollIntoView?.({ block: 'nearest', inline: 'center' });
    });

    // A wheel over the stage zooms, so the page must not take it: the listener cannot be passive.
    afterRenderEffect((onCleanup) => {
      const stage = this.stage()?.nativeElement;
      if (!stage) return;
      const wheel = (event: WheelEvent) => {
        event.preventDefault();
        this.zoomTo(this.view().zoom * Math.exp(-event.deltaY * 0.002), this.fromCentre(event));
      };
      stage.addEventListener('wheel', wheel, { passive: false });
      onCleanup(() => stage.removeEventListener('wheel', wheel));
    });
  }

  protected positionLabel(): string {
    const position = this.labels.slidePosition(this.index() + 1, this.images().length);
    const alt = this.current()?.alt;
    return alt ? `${position}: ${alt}` : position;
  }

  protected transform(): string {
    const { zoom, x, y } = this.view();
    return `translate(${x}px, ${y}px) scale(${zoom})`;
  }

  protected wake(byMouse: boolean): void {
    clearTimeout(this.idleTimer);
    this.idle.set(false);
    if (byMouse) this.idleTimer = setTimeout(() => this.idle.set(true), IDLE_MS);
  }

  protected close(): void {
    this.wake(false);
    this.open.set(false);
  }

  protected step(by: 1 | -1): void {
    const next = this.neighbour(by);
    if (next !== null) this.activeIndex.set(next);
  }

  protected zoomBy(direction: 1 | -1): void {
    this.zoomTo(this.view().zoom * (direction === 1 ? ZOOM_STEP : 1 / ZOOM_STEP));
  }

  /** The browser's own Escape; the state closes it, so that `open` is never wrong. */
  protected onCancel(event: Event): void {
    event.preventDefault();
    this.close();
  }

  protected onKeydown(event: KeyboardEvent): void {
    // The window is modal: a `gog-dialog` it stands in must not act on the same key.
    event.stopPropagation();
    this.wake(false);
    if (event.ctrlKey || event.metaKey || event.altKey) return;

    const rtl = getComputedStyle(this.dialog().nativeElement).direction === 'rtl';
    switch (event.key) {
      case 'Escape':
        this.close();
        break;
      case 'ArrowRight':
        this.step(rtl ? -1 : 1);
        break;
      case 'ArrowLeft':
        this.step(rtl ? 1 : -1);
        break;
      case 'Home':
        this.activeIndex.set(0);
        break;
      case 'End':
        this.activeIndex.set(Math.max(0, this.images().length - 1));
        break;
      case '+':
      case '=':
        this.zoomBy(1);
        break;
      case '-':
        this.zoomBy(-1);
        break;
      case '0':
        this.view.set(FIT);
        break;
      // These would scroll the page behind.
      case 'ArrowUp':
      case 'ArrowDown':
      case 'PageUp':
      case 'PageDown':
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected onPointerDown(event: PointerEvent): void {
    if (event.button !== 0) return;
    const stage = this.stage()!.nativeElement;
    stage.setPointerCapture?.(event.pointerId);
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pointers.size === 1) {
      const onImage = event.target === this.picture()?.nativeElement;
      this.press = {
        from: { x: event.clientX, y: event.clientY },
        view: this.view(),
        onImage,
        moved: false,
      };
      this.lastPressOnImage = onImage;
    } else if (this.pointers.size === 2) {
      this.press = null;
      this.pinch = { distance: this.spread(), view: this.view() };
    }
  }

  protected onPointerMove(event: PointerEvent): void {
    if (!this.pointers.has(event.pointerId)) return;
    this.pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });

    if (this.pinch && this.pointers.size === 2) {
      const [a, b] = [...this.pointers.values()];
      this.dragging.set(true);
      this.zoomTo(
        (this.pinch.view.zoom * this.spread()) / this.pinch.distance,
        this.fromCentre({ clientX: (a.x + b.x) / 2, clientY: (a.y + b.y) / 2 }),
      );
      return;
    }
    if (!this.press) return;
    const dx = event.clientX - this.press.from.x;
    const dy = event.clientY - this.press.from.y;
    if (!this.press.moved && Math.hypot(dx, dy) < DRAG_PX) return;
    this.press.moved = true;
    this.dragging.set(true);

    const { zoom, x, y } = this.press.view;
    // At its own size the image follows the finger sideways only, which is the swipe.
    this.view.set(
      zoom > 1
        ? this.within({ zoom, x: x + dx, y: y + dy })
        : { zoom, x: this.several() ? dx : 0, y: 0 },
    );
  }

  protected onPointerUp(event: PointerEvent): void {
    if (!this.pointers.delete(event.pointerId)) return;
    const { press } = this;
    if (this.pointers.size === 0) this.dragging.set(false);
    if (this.pinch) {
      // The finger left behind does not start a drag.
      if (this.pointers.size === 0) this.pinch = null;
      return;
    }
    this.press = null;
    if (!press) return;
    if (!press.moved) {
      if (event.type === 'pointerup' && !press.onImage) this.close();
      return;
    }
    if (press.view.zoom > 1) return;

    const dx = event.clientX - press.from.x;
    this.view.set(FIT);
    if (event.type !== 'pointerup' || Math.abs(dx) < SWIPE_PX) return;
    const rtl = getComputedStyle(this.stage()!.nativeElement).direction === 'rtl';
    this.step(dx > 0 === rtl ? 1 : -1);
  }

  protected onDoubleClick(event: MouseEvent): void {
    if (!this.lastPressOnImage) return;
    if (this.zoomed()) this.view.set(FIT);
    else this.zoomTo(DOUBLE_CLICK_ZOOM, this.fromCentre(event));
  }

  private neighbour(by: 1 | -1): number | null {
    const count = this.images().length;
    const next = this.index() + by;
    if (next >= 0 && next < count) return next;
    return this.loop() && count > 1 ? (next + count) % count : null;
  }

  /** Scales about `point`, which stays under the pointer. */
  private zoomTo(zoom: number, point: Point = { x: 0, y: 0 }): void {
    if (this.status() !== 'ready') return;
    const view = this.view();
    const next = Math.min(MAX_ZOOM, Math.max(1, zoom));
    const by = next / view.zoom;
    this.view.set(
      this.within({
        zoom: next,
        x: point.x - (point.x - view.x) * by,
        y: point.y - (point.y - view.y) * by,
      }),
    );
  }

  /** No further than the image's own edges. */
  private within(view: View): View {
    const stage = this.stage()?.nativeElement;
    const picture = this.picture()?.nativeElement;
    if (!stage || !picture) return view;
    const limit = (size: number, room: number, at: number) => {
      const most = Math.max(0, (size * view.zoom - room) / 2);
      return Math.min(most, Math.max(-most, at));
    };
    return {
      zoom: view.zoom,
      x: limit(picture.offsetWidth, stage.clientWidth, view.x),
      y: limit(picture.offsetHeight, stage.clientHeight, view.y),
    };
  }

  private fromCentre(at: { clientX: number; clientY: number }): Point {
    const box = this.stage()!.nativeElement.getBoundingClientRect();
    return {
      x: at.clientX - box.left - box.width / 2,
      y: at.clientY - box.top - box.height / 2,
    };
  }

  private spread(): number {
    const [a, b] = [...this.pointers.values()];
    return Math.max(1, Math.hypot(a.x - b.x, a.y - b.y));
  }
}

/** A key set to `undefined` is unset, and must not hide the default under it. */
function definedOnly<T extends object>(labels: T): { [K in keyof T]?: NonNullable<T[K]> } {
  return Object.fromEntries(Object.entries(labels).filter(([, label]) => label !== undefined)) as {
    [K in keyof T]?: NonNullable<T[K]>;
  };
}
