/*
 * `@guildofgleks/ui/shared/glyphs` -- internal: the copy of `ICON_DEFS` that `gog-icon` loads lazily.
 *
 * A copy, because a bundler follows a static import or re-export to a module that is in the build,
 * whether or not the name is used. `@guildofgleks/ui/icons` is re-exported by the root and by
 * `/icon`, so while `gog-icon` loaded that one, every chunk that held `gog-icon` imported the whole
 * catalogue with it (docs/icon-entry-point.md). **Nothing may import this entry point statically**:
 * `check:layering` rule I.
 */
export { GLYPHS } from './glyphs.generated';
