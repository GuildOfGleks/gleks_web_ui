import { isPlatformBrowser } from '@angular/common';
import {
  afterNextRender,
  computed,
  DestroyRef,
  type ElementRef,
  inject,
  PLATFORM_ID,
  type Signal,
  signal,
} from '@angular/core';

import { fitLabels, type GogMultiselectSummary } from './fit-labels';

/**
 * Splits `labels` into what fits on one line of `field` and a `+N` remainder, anew whenever either
 * changes. Call it from a field initialiser.
 *
 * Measured with `canvas.measureText` rather than by rendering candidates and reading back
 * layout: the greedy fit is O(n) over the labels and costs no reflow, where a DOM-based probe
 * would thrash layout on every keystroke-sized change.
 */
export function gogLabelSummary(
  labels: Signal<string[]>,
  field: Signal<ElementRef<HTMLElement> | undefined>,
): Signal<GogMultiselectSummary> {
  const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  const destroyRef = inject(DestroyRef);
  /** Width available to the summary text, tracked so the split recomputes as the field resizes. */
  const fieldWidth = signal(0);
  const fieldFont = signal('');

  // Measured entirely from a ResizeObserver rather than an after-render hook: the field is
  // usually full width, so the space available to the summary changes when the *container*
  // resizes — something Angular never renders for. `observe()` also fires once immediately,
  // which covers the initial measurement, so one mechanism handles both.
  afterNextRender(() => {
    const el = field()?.nativeElement;
    if (!el || typeof ResizeObserver === 'undefined') return;

    const read = () => {
      fieldWidth.set(el.clientWidth);
      fieldFont.set(getComputedStyle(el).font);
    };
    const observer = new ResizeObserver(read);
    observer.observe(el);
    read();
    destroyRef.onDestroy(() => observer.disconnect());
  });

  return computed(() => {
    const all = labels();
    const width = fieldWidth();
    const font = fieldFont();
    if (all.length === 0) return { text: '', hidden: 0 };
    if (!isBrowser || width === 0 || font === '') return { text: all.join(', '), hidden: 0 };

    return fitLabels(all, width, measureWith(font));
  });
}

/** One shared 2D context; creating a canvas per measurement is what makes this approach slow. */
let measureContext: CanvasRenderingContext2D | null = null;

function measureWith(font: string): (text: string) => number {
  measureContext ??= document.createElement('canvas').getContext('2d');
  const ctx = measureContext;
  if (!ctx) return () => 0;
  ctx.font = font;
  return (text: string) => ctx.measureText(text).width;
}
