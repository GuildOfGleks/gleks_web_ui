# Frozen columns in `gog-table`

**Target: 21.23.0. Written 2026-12-23; approved by the owner the same day.** The first or the last columns stay in sight while the rest
scrolls sideways: a name at the start, the row's buttons at the end. `stickyHeader` is the other axis and works with it.

## What was checked before writing

A plain HTML table with the same layout as `gog-table` (`table-layout: fixed`, separate borders, a scrolling box with `contain`), in Chrome, Firefox
and WebKit, left to right and right to left:

- `position: sticky` with `inset-inline-start` / `-end` on cells holds at both edges, under a pinned header, with no script on scroll.
- **A row's colour can be translucent**, and a frozen cell that only repeats it lets the scrolled cells show through. Two
  layers under the cell's content fix it: the table's surface, then the row's own colour, inherited. Any `rowClass`, `rowStyle` or
  `cellClass` then works without knowing about frozen columns.
- `scroll-padding-inline` keeps a control that takes focus from ending up under a frozen column.

One file of the surveyed PrimeNG app freezes columns. The case for this is wide tables in general, not that migration.

## The API

One input on `gog-column`:

```html
<gog-table [value]="orders" stickyHeader maxHeight="480px">
  <gog-column field="number" header="No." width="120px" frozen />
  …
  <gog-column field="actions" width="96px" frozen="end">…</gog-column>
</gog-table>
```

| Input    | Type                        | Default | What it does                                                                |
| -------- | --------------------------- | ------- | --------------------------------------------------------------------------- |
| `frozen` | `'start' \| 'end' \| false` | `false` | The edge the column stays at. The bare attribute, and `true`, are `'start'` |

Bound, it can change while the table is on the page, so an app can offer "freeze this column" itself. The table has no menu for it.

## Decisions (approved by the owner, 2026-12-23)

1. **A frozen column is drawn at its edge, wherever it is declared.** `'start'` columns come first and `'end'` ones last, in their
   own order. Left in the middle, a column would travel to the edge and then stop, which reads as a fault.
2. **The table's own columns freeze with the first one**: the checkbox, the row number and the expand button are in front of it, and
   would otherwise scroll out from under it.
3. **On a narrow screen nothing is frozen**, once the frozen columns would leave less than half of the table's width to the
   rest. On a phone two frozen columns can cover everything, and the reader could not reach the others.
4. **Dragging a header moves a column within its own part**: among the frozen at the start, the frozen at the end, or the
   rest. Crossing the line would have to freeze a column, and that is the app's setting. `columnOrder` keeps its meaning.
5. **A shadow on the edge that content goes under**, and only while there is something under it.

## How it works

- **Parts.** `orderedColumns` puts the columns of the three parts together after `columnOrder` has been applied. Everything that counts by it
  (`<colgroup>`, header, filters, cells, resizing) follows by itself.
- **Offsets.** A frozen cell stands at the sum of the widths before it. The widths are measured on the `<col>` or header cells with a
  `ResizeObserver`, because a fixed layout shares spare room out and a stated `width` is not always the drawn one. Until they are measured, and
  on the server, nothing is frozen. A table with no frozen column makes no observer and no binding.
- **Layers.** Body cells, then frozen cells, then the pinned header, then where the two cross. The resize handle and the
  drop line stay above.
- **The shadow** is switched by the scroll position the table already receives from `gog-scroll`.

## Where it can go wrong

| With                                 | What must hold                                                                                                      |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------- |
| `resizable`                          | Offsets follow while a frozen column is being dragged wider                                                         |
| `reorderable`                        | The gap is looked for by where the cells are drawn, and a scrolled column can be under a frozen one                 |
| `groupBy`                            | A group's heading is one cell across the table: its text is held at the start edge. A spanning column can be frozen |
| `gogRowDetail`, empty, loading       | One cell across the table; not frozen, as now                                                                       |
| the tree column                      | Its indent and its button need the cell as their containing block; `sticky` is one                                  |
| `virtualize`                         | The other axis. A new row must come with its offsets                                                                |
| striped, hover, selected, `rowStyle` | The frozen cell has the row's colour, in all eleven themes                                                          |
| `fullWidth="false"`, no `width`      | Measured widths, so it works; `AGENTS.md` still advises a `width`                                                   |
| Tab and the arrow keys               | The focused control is never under a frozen column                                                                  |
| Right to left                        | `'start'` is the right edge                                                                                         |

## Iterations

| #   | What                                                                                                                                  | State         |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `frozen`, the parts, offsets, layers, the row's colour, the shadow, the narrow screen, focus; with `stickyHeader`, selection, filters | ✅ 2026-12-23 |
| 2   | Resizing and reordering with it, groups, tree, `virtualize`; a measurement of 10 000 rows with and without                            | ✅ 2026-12-23 |
| 3   | `migrate-primeng` turns `pFrozenColumn` and `alignFrozen` into `frozen`; README, AGENTS, PRIMENG, the showcase, the changelog         | ✅ 2026-12-23 |

Done when: the table's specs, the checks and a browser run in Chrome, Firefox and WebKit pass, left to right and right to left, and a table with no
frozen column renders the same DOM as before.

## Left out

- **Frozen rows**, a total under the table for one. A different feature, and nobody has asked.
- **A menu for the reader to freeze a column.** The app has the input for it.
- **`gogTable`**, the directive for a table the app writes itself: its cells are the app's to pin.

**Iteration 2, as it finished.** Checked by dragging in Chrome, Firefox and WebKit, and right to left in Chrome: in every frame of a resize each
held cell stood against the one before it.

- `columnOrder` holds the order as if nothing were frozen, so that a column let go of returns to its own place.
- A held column stops growing where the table would let go of all of them. A column held at the end has its handle at its start, as that
  is the side it grows to; in `resizeMode="fit"` the edge is shared with the next column, and the handle stays where it was.
- 10 000 rows, `virtualize`, eight columns of which two are held, in Chrome on the dev server, 120 frames each way, three runs of each:
  script time per frame scrolling down 6.7–8.6 ms with held columns and 7.8–8.2 ms without; sideways 4.6–4.7 and 4.6–4.8 ms. The median frame
  scrolling down was 16.7–18.0 ms with and 16.5–16.6 ms without.

**Iteration 3, as it finished.** `[frozen]` with a condition and `[alignFrozen]` with an expression become one expression. PrimeNG leaves a
frozen column where it is written, so where the converted one would move, the template gets a `TODO`.
