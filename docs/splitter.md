# `gog-splitter`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-17; done.

## Decisions

1. **`orientation`, not `direction`** as was proposed: six components already say it that way, and `direction`
   here is where a dropdown opens.
2. **`sizes` is one array on the splitter, in percent**, emitted once per drag, as `columnWidths` is. The
   limits are on the pane and in any CSS length: "at least 200px" is what a side panel needs, where PrimeNG
   takes percent alone.
3. **Nothing is stored.** PrimeNG's `stateKey` writes to `localStorage` itself.
4. **The gap is the handle, 24px of it.** A thin line with a wider invisible target would lie over the scrollbar
   of the pane beside it.
5. **A handle moves its two neighbours only**, and does not push a pane further on.
6. The browser holds the limits (`min-width` on a flex item), so the server renders the right layout and
   nothing is measured until a drag or a key.

## For the schematic

`<p-splitter [panelSizes] [minSizes]>` with `<ng-template #panel>` → `<gog-splitter [sizes]>` with a
`gog-splitter-pane` each, `minSizes[i]` as `minSize="i%"`. `layout` → `orientation`; `(onResizeEnd)` →
`(sizesChange)`; `gutterSize` → `--gog-splitter-handle-size`; `stateKey` is a `TODO`.
