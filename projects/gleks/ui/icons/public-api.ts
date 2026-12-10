/*
 * `@guildofgleks/ui/icons` -- every built-in glyph as `ICON_DEFS`. `gog-icon` loads this lazily, the
 * first time it is asked for a built-in that no library component renders (docs/icon-entry-point.md);
 * importing it yourself makes it eager. The root and `@guildofgleks/ui/icon` re-export it.
 */
export { ICON_DEFS } from './icon-defs';
