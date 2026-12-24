/*
 * `@guildofgleks/ui/icons` -- every built-in glyph as `ICON_DEFS`. `gog-icon` does not
 * use it: it loads a copy of its own, `@guildofgleks/ui/shared/glyphs`, the first time it is asked for
 * a built-in that no library component renders (docs/icon-entry-point.md). The root and `@guildofgleks/ui/icon` re-export it.
 */
export { ICON_DEFS } from './icon-defs';
