import { isDevMode, signal } from '@angular/core';
import { GogBuiltinIconName } from '@guildofgleks/ui/shared';

/**
 * The built-in glyphs no library component renders, loaded on first use. Internal to
 * `@guildofgleks/ui/icon`: `public-api.ts` does not export this file. See
 * `docs/icon-entry-point.md`.
 */

/**
 * Every built-in glyph, once `@guildofgleks/ui/shared/glyphs` has arrived; `null` before. Module-level, so
 * the chunk is requested once per page however many icons ask for it, and every icon waiting on it
 * redraws when it lands.
 */
export const catalogue = signal<Readonly<Record<GogBuiltinIconName, string>> | null>(null);

let request: Promise<void> | null = null;

/**
 * Loads the catalogue. The dynamic `import()` is what keeps the glyphs no library component renders
 * out of an app's initial bundle: its bundler gives `@guildofgleks/ui/shared/glyphs` a chunk of its
 * own, fetched the first time an icon asks for one of them. Not `/icons`, which the root and `/icon`
 * re-export: that static edge would make it eager. A failed request is forgotten, so the next
 * icon that asks tries again rather than inheriting a rejected promise for the page's life.
 */
export function loadCatalogue(): Promise<void> {
  request ??= import('@guildofgleks/ui/shared/glyphs').then(
    (module) => catalogue.set(module.GLYPHS),
    (error: unknown) => {
      request = null;
      if (isDevMode()) console.warn('[gog-icon] Could not load the icon catalogue.', error);
    },
  );
  return request;
}

/** For specs: forget the loaded catalogue, so "before it arrives" can be tested again. */
export function resetCatalogue(): void {
  catalogue.set(null);
  request = null;
}
