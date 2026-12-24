const LAYER = 'gog-pdf-viewer-page__text';
const SELECTING = `${LAYER}--selecting`;
export const END = 'gog-pdf-viewer-page__end';

/**
 * Keeps a selection from leaping while it is dragged. The text of a page is separate spans laid over a picture, and in the
 * gaps between them a browser takes the end of the page for the place under the pointer. While the pointer is down, an
 * element with nothing to select fills the gaps; Chrome and Safari need it right behind the end that moves. The way PDF.js's
 * own viewer does it.
 */
export function steadySelection(root: HTMLElement): () => void {
  const document = root.ownerDocument;
  const stop = new AbortController();
  const { signal } = stop;
  const gecko = globalThis.CSS?.supports?.('-moz-user-select', 'none') ?? false;
  let previous: Range | null = null;
  let down = false;

  const settle = (): void => {
    down = false;
    previous = null;
    for (const layer of Array.from(root.querySelectorAll(`.${SELECTING}`))) {
      layer.classList.remove(SELECTING);
      const end = layer.querySelector(`.${END}`);
      if (end) layer.append(end);
    }
  };

  root.addEventListener(
    'pointerdown',
    (event) => {
      const layer = (event.target as Element).closest(`.${LAYER}`);
      if (!layer || event.pointerType === 'touch') return;
      down = true;
      layer.classList.add(SELECTING);
    },
    { signal },
  );
  document.addEventListener('pointerup', settle, { signal });
  document.addEventListener('pointercancel', settle, { signal });
  document.defaultView?.addEventListener('blur', settle, { signal });

  document.addEventListener(
    'selectionchange',
    () => {
      const selection = document.getSelection();
      if (!down || !selection || selection.rangeCount === 0) return;
      const range = selection.getRangeAt(0);
      for (const layer of Array.from(root.querySelectorAll(`.${LAYER}`))) {
        if (range.intersectsNode(layer)) layer.classList.add(SELECTING);
      }
      if (gecko) return;

      const startMoves =
        previous !== null &&
        (range.compareBoundaryPoints(Range.END_TO_END, previous) === 0 ||
          range.compareBoundaryPoints(Range.START_TO_END, previous) === 0);
      previous = range.cloneRange();
      const node = startMoves ? range.startContainer : range.endContainer;
      const span = node.nodeType === Node.TEXT_NODE ? node.parentElement : (node as Element);
      const layer = span?.parentElement?.closest(`.${LAYER}`);
      const end = layer?.querySelector(`.${END}`);
      if (!span || !end || span === end) return;
      span.parentElement!.insertBefore(end, startMoves ? span : span.nextSibling);
    },
    { signal },
  );
  return () => {
    settle();
    stop.abort();
  };
}
