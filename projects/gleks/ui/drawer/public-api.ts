/*
 * `@guildofgleks/ui/drawer` -- `gog-drawer`, a dialog at an edge of the window (docs/drawer.md).
 *
 * It opens through `@guildofgleks/ui/dialog`, so the root does not export it either: that would put the
 * dialogs in the initial bundle of every app -- `check:layering` rule D.
 */
export { GogDrawerComponent, GogDrawerFooterDirective } from './drawer.component';
export type { GogDrawerSide } from '@guildofgleks/ui/dialog';
