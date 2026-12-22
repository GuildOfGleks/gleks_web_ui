import { isPlatformBrowser } from '@angular/common';
import {
  afterRenderEffect,
  computed,
  type ElementRef,
  inject,
  PLATFORM_ID,
  type Signal,
  signal,
  untracked,
} from '@angular/core';

import { resolveLengthToken } from '@guildofgleks/ui/shared';

import { fitLabels, type GogMultiselectSummary } from './fit-labels';

/**
 * Splits `labels` into what fits on one line of `field` and a `+N` remainder, anew whenever either
 * changes. `field` is the box that holds both the text and the badge, so its width does not depend
 * on whether the badge is there. Call it from a field initialiser.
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
  /** Width available to the summary text, tracked so the split recomputes as the field resizes. */
  const fieldWidth = signal(0);
  const fieldFont = signal('');
  const badgeFont = signal('');
  const badgeGap = signal(0);

  // With nothing chosen there is nothing to fit, so an empty field measures nothing and is not
  // observed: most of a page's fields are empty, and each of them used to force a layout.
  const needed = computed(() => labels().length > 0);

  // From a ResizeObserver rather than on render alone: the field is usually full width, so the space
  // available to the summary changes when the *container* resizes, which Angular never renders for.
  afterRenderEffect({
    earlyRead: (onCleanup) => {
      const el = field()?.nativeElement;
      if (!el || !needed() || typeof ResizeObserver === 'undefined') return;

      const read = () => {
        fieldWidth.set(el.clientWidth);
        const style = getComputedStyle(el);
        fieldFont.set(style.font);
        badgeFont.set(`${style.fontWeight} ${badgeFontSize(el, style)}px ${style.fontFamily}`);
        badgeGap.set(Number.parseFloat(style.columnGap) || 0);
      };
      const observer = new ResizeObserver(read);
      observer.observe(el);
      untracked(read);
      onCleanup(() => observer.disconnect());
    },
  });

  return computed(() => {
    const all = labels();
    const width = fieldWidth();
    const font = fieldFont();
    if (all.length === 0) return { text: '', hidden: 0 };
    if (!isBrowser || width === 0 || font === '') return { text: all.join(', '), hidden: 0 };

    const measureBadge = measureWith(badgeFont());
    const gap = badgeGap();
    return fitLabels(all, width, measureWith(font), (count) => measureBadge(`+${count}`) + gap);
  });
}

const BADGE_FONT_SIZE = '--gog-multiselect-overflow-font-size';

/**
 * The badge's font sizes measured in this frame, by what they depend on. Resolving the token puts an
 * element in the page for a moment, so the next field to read its width lays the page out again: four
 * hundred fields took three seconds. Fields that say the same share one measurement.
 */
const badgeFontSizes = new Map<string, number>();

function badgeFontSize(el: HTMLElement, style: CSSStyleDeclaration): number {
  const key = `${style.getPropertyValue(BADGE_FONT_SIZE)}|${style.fontSize}`;
  let size = badgeFontSizes.get(key);
  if (size === undefined) {
    size = resolveLengthToken(el, BADGE_FONT_SIZE, Number.parseFloat(style.fontSize));
    if (!badgeFontSizes.size) requestAnimationFrame(() => badgeFontSizes.clear());
    badgeFontSizes.set(key, size);
  }
  return size;
}

/** One shared 2D context; creating a canvas per measurement is what makes this approach slow. */
let measureContext: CanvasRenderingContext2D | null = null;

function measureWith(font: string): (text: string) => number {
  measureContext ??= document.createElement('canvas').getContext('2d');
  const ctx = measureContext;
  if (!ctx) return () => 0;
  return (text: string) => {
    ctx.font = font;
    return ctx.measureText(text).width;
  };
}
