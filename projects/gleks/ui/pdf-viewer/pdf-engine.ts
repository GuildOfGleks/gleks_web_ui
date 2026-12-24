import {
  type EnvironmentProviders,
  InjectionToken,
  isDevMode,
  makeEnvironmentProviders,
} from '@angular/core';
import type * as PdfJs from 'pdfjs-dist';

export type PdfEngine = Pick<
  typeof PdfJs,
  'GlobalWorkerOptions' | 'TextLayer' | 'getDocument' | 'version'
>;
export type PdfDocument = PdfJs.PDFDocumentProxy;
export type PdfPage = PdfJs.PDFPageProxy;
export type PdfTask = PdfJs.PDFDocumentLoadingTask;

export interface GogPdfViewerConfig {
  /**
   * Where the app serves the engine's own files from: the worker, `cmaps/` and `standard_fonts/`. Relative to
   * `<base href>`. Default `'pdfjs/'`.
   */
  readonly assetsUrl?: string;
}

export const PDF_CONFIG = new InjectionToken<GogPdfViewerConfig>('GOG_PDF_VIEWER_CONFIG', {
  factory: () => ({}),
});

/** Needed only when the engine's files are not in `pdfjs/`. */
export function provideGogPdfViewer(config: GogPdfViewerConfig): EnvironmentProviders {
  return makeEnvironmentProviders([{ provide: PDF_CONFIG, useValue: config }]);
}

/** How the engine arrives. A token so that a spec can stand in for it. */
export const PDF_ENGINE = new InjectionToken<() => Promise<PdfEngine>>('GOG_PDF_ENGINE', {
  factory: () => () => import('pdfjs-dist/legacy/build/pdf.mjs'),
});

/** The engine or its worker did not start: something in the app's setup, and not in the file. */
export class PdfEngineError extends Error {}

/**
 * The versions this viewer is written for and known to be safe with. 5.6.83 up to 6.2.108 lets a prepared PDF run its
 * script on the page (CVE-2026-16633), and so does everything before 4.2.67 (CVE-2024-4367).
 */
const SUPPORTED = /^4\.(1\d|[2-9]\d)\./;

export async function startEngine(
  load: () => Promise<PdfEngine>,
  assetsUrl: string,
): Promise<PdfEngine> {
  let engine: PdfEngine;
  try {
    engine = await load();
  } catch (error) {
    throw new PdfEngineError(`pdfjs-dist did not load: ${String(error)}`);
  }
  if (!SUPPORTED.test(engine.version)) {
    throw new PdfEngineError(
      `pdfjs-dist ${engine.version} is not supported. Install pdfjs-dist@4.10.38.`,
    );
  }
  engine.GlobalWorkerOptions.workerSrc = `${assetsUrl}pdf.worker.min.mjs`;
  return engine;
}

/**
 * A PDF is a stranger's file: nothing in it may be evaluated, and XFA forms, which bring HTML of their own, are off.
 */
export function openDocument(
  engine: PdfEngine,
  source: string | Uint8Array,
  assetsUrl: string,
): PdfTask {
  return engine.getDocument({
    ...(typeof source === 'string' ? { url: source } : { data: source }),
    isEvalSupported: false,
    enableXfa: false,
    cMapUrl: `${assetsUrl}cmaps/`,
    cMapPacked: true,
    standardFontDataUrl: `${assetsUrl}standard_fonts/`,
    // An image that did not decode is an empty place on the page, and only the engine says why.
    verbosity: isDevMode() ? 1 : 0,
  });
}

/** The engine tells its failures apart by name. A worker that did not start has no name of its own. */
export function reasonOf(error: unknown): 'network' | 'broken' | 'engine' {
  if (error instanceof PdfEngineError) return 'engine';
  const { name = '', message = '' } = (error ?? {}) as Partial<Error>;
  if (/worker/i.test(message)) return 'engine';
  if (name === 'MissingPDFException' || name === 'UnexpectedResponseException') return 'network';
  if (/fetch|network|load failed/i.test(message)) return 'network';
  return 'broken';
}

export function explainEngineError(error: unknown, assetsUrl: string): void {
  if (!isDevMode()) return;
  console.error(
    `[gog-pdf-viewer] The PDF engine did not start: ${error instanceof Error ? error.message : String(error)}\n` +
      `Its files have to be served from ${assetsUrl}, and .mjs as text/javascript. In the "assets" of angular.json:\n` +
      `  { "glob": "pdf.worker.min.mjs", "input": "node_modules/pdfjs-dist/legacy/build", "output": "pdfjs" },\n` +
      `  { "glob": "**/*", "input": "node_modules/pdfjs-dist/cmaps", "output": "pdfjs/cmaps" },\n` +
      `  { "glob": "**/*", "input": "node_modules/pdfjs-dist/standard_fonts", "output": "pdfjs/standard_fonts" }`,
  );
}
