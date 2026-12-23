import {
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  signal,
  viewChild,
} from '@angular/core';

import {
  GOG_CONFIG,
  type GogOrientation,
  nextGogControlId,
  resolveCssLengthPx,
} from '@guildofgleks/ui/shared';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';

import { type MeasuredPane, moveHandle, shareOut } from './splitter-sizes';

/** One arrow key's step on a handle, in px, and the larger one with Shift. */
const STEP = 10;
const LARGE_STEP = 50;

/** One part of a `gog-splitter`. It scrolls by itself when its content does not fit. */
@Component({
  selector: 'gog-splitter-pane',
  imports: [GogScrollComponent],
  templateUrl: './splitter-pane.component.html',
  styleUrl: './splitter-pane.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogSplitterPaneComponent {
  /** How small the pane can be made, along the splitter: any CSS length. */
  readonly minSize = input('');
  /** How large it can be made: any CSS length. */
  readonly maxSize = input('');
  /** Names the pane, and with it the handle after it: "Resize Files". */
  readonly ariaLabel = input('');

  protected readonly splitter: GogSplitterComponent = inject(GogSplitterComponent);
  /** @internal */
  readonly id = nextGogControlId('gog-splitter-pane');
  /** @internal */
  readonly box = viewChild.required<ElementRef<HTMLElement>>('box');
  protected readonly index = computed(() => this.splitter.panes().indexOf(this));
}

/**
 * Two panes or more, with handles between them that the reader drags or moves with the arrow keys.
 *
 * ```html
 * <gog-splitter [(sizes)]="sizes" style="height: 400px">
 *   <gog-splitter-pane ariaLabel="Files" minSize="200px">…</gog-splitter-pane>
 *   <gog-splitter-pane ariaLabel="Preview">…</gog-splitter-pane>
 * </gog-splitter>
 * ```
 *
 * A splitter in a pane divides it further.
 */
@Component({
  selector: 'gog-splitter',
  template: '<ng-content />',
  styleUrl: './splitter.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class.gog-splitter--vertical]': "orientation() === 'vertical'" },
})
export class GogSplitterComponent {
  /**
   * `'horizontal'` puts the panes side by side. `'vertical'` puts them one under another, and then the
   * splitter needs a height, its own or its container's.
   */
  readonly orientation = input<GogOrientation>('horizontal');
  /**
   * Each pane's share in percent, in their order: `[(sizes)]="sizes"`. Empty, the panes are equal; a
   * pane it does not cover gets the average. Emits once per drag, at its end, so it can be saved as it
   * comes.
   */
  readonly sizes = model<readonly number[]>([]);

  /** @internal */
  readonly panes = contentChildren<GogSplitterPaneComponent>(
    forwardRef(() => GogSplitterPaneComponent),
  );

  private readonly labels = inject(GOG_CONFIG).labels;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly drag = signal<{
    readonly index: number;
    readonly pointerId: number;
    readonly start: number;
    readonly direction: 1 | -1;
    readonly panes: readonly MeasuredPane[];
    /** `null` until it moves, so that a press alone changes nothing. */
    readonly sizes: readonly number[] | null;
  } | null>(null);
  private readonly shares = computed(() =>
    shareOut(this.drag()?.sizes ?? this.sizes(), this.panes().length),
  );
  /** @internal */
  readonly draggedHandle = computed(() => this.drag()?.index ?? null);

  /** @internal */
  shareOf(index: number): number | null {
    return this.shares()[index] ?? null;
  }

  /** @internal */
  valueOf(index: number): number {
    return Math.round(this.shares()[index] ?? 0);
  }

  /** @internal */
  paneId(index: number): string | null {
    return this.panes()[index]?.id ?? null;
  }

  /** @internal */
  handleLabel(index: number): string {
    const pane = this.panes()[index]?.ariaLabel() ?? '';
    return this.labels?.resizePane?.(pane) ?? (pane ? `Resize ${pane}` : 'Resize');
  }

  /** @internal */
  onPointerDown(index: number, event: PointerEvent): void {
    if (event.button !== 0 || this.drag()) return;
    // Over a frame in a pane too, the moves come to the handle.
    (event.currentTarget as HTMLElement).setPointerCapture?.(event.pointerId);
    this.drag.set({
      index,
      pointerId: event.pointerId,
      start: this.along(event),
      direction: this.direction(),
      panes: this.measure(),
      sizes: null,
    });
  }

  /** @internal */
  onPointerMove(event: PointerEvent): void {
    const drag = this.drag();
    if (drag?.pointerId !== event.pointerId) return;
    const delta = (this.along(event) - drag.start) * drag.direction;
    if (!delta && !drag.sizes) return;
    this.drag.set({ ...drag, sizes: moveHandle(drag.panes, drag.index, delta) });
  }

  /** @internal */
  onPointerUp(event: PointerEvent): void {
    const drag = this.drag();
    if (drag?.pointerId !== event.pointerId) return;
    this.drag.set(null);
    if (drag.sizes) this.sizes.set(drag.sizes);
  }

  /** @internal */
  onPointerCancel(event: PointerEvent): void {
    if (this.drag()?.pointerId === event.pointerId) this.drag.set(null);
  }

  /** @internal */
  onKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.drag()) {
      event.preventDefault();
      // Not also the dialog's this splitter may sit in.
      event.stopPropagation();
      this.drag.set(null);
      return;
    }
    if (this.drag() || event.altKey || event.ctrlKey || event.metaKey) return;
    const step = (event.shiftKey ? LARGE_STEP : STEP) * this.direction();
    const [back, forward] =
      this.orientation() === 'vertical' ? ['ArrowUp', 'ArrowDown'] : ['ArrowLeft', 'ArrowRight'];
    const deltas: Partial<Record<string, number>> = {
      [back]: -step,
      [forward]: step,
      Home: -Infinity,
      End: Infinity,
    };
    const delta = deltas[event.key];
    if (delta === undefined) return;
    event.preventDefault();
    this.sizes.set(moveHandle(this.measure(), index, delta));
  }

  private along(event: PointerEvent): number {
    return this.orientation() === 'vertical' ? event.clientY : event.clientX;
  }

  private direction(): 1 | -1 {
    const reversed =
      this.orientation() === 'horizontal' && getComputedStyle(this.host).direction === 'rtl';
    return reversed ? -1 : 1;
  }

  private measure(): MeasuredPane[] {
    const vertical = this.orientation() === 'vertical';
    const whole = vertical ? this.host.clientHeight : this.host.clientWidth;
    return this.panes().map((pane) => {
      const element = pane.box().nativeElement;
      const box = element.getBoundingClientRect();
      // The computed limits, so that any unit the browser knows has become px, or stayed a `%`.
      const style = getComputedStyle(element);
      return {
        size: vertical ? box.height : box.width,
        min: resolveCssLengthPx(vertical ? style.minHeight : style.minWidth, whole) ?? 0,
        max: resolveCssLengthPx(vertical ? style.maxHeight : style.maxWidth, whole) ?? Infinity,
      };
    });
  }
}
