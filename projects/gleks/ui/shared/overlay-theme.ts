import type { GogThemeAttribute } from './config';

/**
 * Which theme an overlay rendered into `<body>` has to carry, if any.
 *
 * Read from `attribute` — the one `ThemeService` owns, `data-theme` unless
 * `GOG_CONFIG.theme.attribute` says `data-gog-theme` — and written back under the same name. With
 * `data-gog-theme`, an app's own `data-theme` is not the library's: the app that needed the setting
 * wrote its own on `<html>` *and* `<body>`, and reading that one made every portal copy the app's
 * value, as if `<body>` were a scoped theme, while a subtree scoped with `data-gog-theme` lost its
 * theme on every overlay.
 *
 * A panel or tooltip bubble is appended to `<body>`, which puts it outside whatever subtree it
 * was opened from. `data-theme` can be scoped to any subtree — several themes rendering side by
 * side is a documented use — so an overlay opened inside one of those has to be told which theme
 * it belongs to, or it silently picks up the document's instead.
 *
 * **But only when the theme really is scoped.** When the nearest themed ancestor is the document
 * element, copying the attribute is not merely redundant, it is actively wrong: the overlay
 * already inherits everything from `<html>` through `<body>`, and re-stating `data-theme` on it
 * makes it match `theme.css`'s derived layer (`:root, [data-theme]`) *locally*. That re-declares
 * every component token on the overlay itself, resolved against the plain preset palette — which
 * discards anything set on `<html>` that is not part of that preset. Custom properties written
 * inline on `:root` are the case that bites: a live theme editor sets them there, the page
 * follows, and every portal keeps rendering the un-edited theme.
 *
 * So: return the theme only for a genuinely scoped ancestor, and let inheritance do the work
 * otherwise.
 *
 * Known limitation, currently unreachable: a *scoped* theme that is itself being edited through
 * inline custom properties would still lose those on the overlay, since only the attribute is
 * carried across. Copying resolved values instead would mean reading ~1200 properties on every
 * open, which is not worth it for a case nothing does yet.
 */
export function scopedOverlayTheme(
  themeSource: Element | null,
  documentElement: Element,
  attribute: GogThemeAttribute = 'data-theme',
): string | null {
  const themedAncestor = themeSource?.closest(`[${attribute}]`);
  if (!themedAncestor || themedAncestor === documentElement) return null;

  return themedAncestor.getAttribute(attribute);
}
