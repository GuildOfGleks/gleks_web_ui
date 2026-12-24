/*
 * `@guildofgleks/ui/pdf-viewer` -- `gog-pdf-viewer`.
 *
 * Its own entry point, and the root does not export it: a bundler resolves the `import()` of `pdfjs-dist` before it
 * drops unused code, so the root would break the build of every app that has not installed it (docs/pdf-viewer.md).
 */
export { provideGogPdfViewer } from './pdf-engine';
export type { GogPdfViewerConfig } from './pdf-engine';
export { GogPdfViewerComponent } from './pdf-viewer.component';
export type { GogPdfError, GogPdfSource } from './pdf-viewer.component';
export type { GogPdfZoom } from './pdf-layout';
