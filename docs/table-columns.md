# `gog-table` and tables written with their own rows

**Target: the minor `docs/primeng-migration.md` is building. This is the plan D4 asked for, approved by the owner on 2026-12-16.** PrimeNG's `p-table` is written with `#header` and `#body` templates
holding the app's own `<tr>` and `<td>`. `gog-table` takes `gog-column` children and draws the rows
itself. D4 offered two ways across: a template mode in `gog-table`, or a schematic good enough to
rewrite the markup as columns.

**Recommendation: no template mode.** Columns stay the only model of `gog-table`. They gain the few
inputs the surveyed tables need, the schematic rewrites the markup, and the tables that are not
columns at all get `table[gogTable]`, which styles a table the app writes itself.

## What the tables look like

Counted on 2026-12-16 by parsing every template of the surveyed app with `@angular/compiler`'s
`parseTemplate`: 159 `p-table` in 128 files (the checklist, older, says 174 in 129). A second app
was counted too; all 7 of its tables fit columns.

| Shape                                                                               | Tables  |
| ----------------------------------------------------------------------------------- | ------- |
| One header row, one body row, as many `<td>` as `<th>`                              | 77      |
| The same, with cells from a loop, behind a condition, or both                       | 38      |
| **Columns already**                                                                 | **115** |
| A stray element beside the `<tr>`: an empty `<div>` in 10, a toast and popover in 1 | 11      |
| A second header row: filter controls in most                                        | 8       |
| No header template                                                                  | 7       |
| **Columns after a small addition**                                                  | **141** |
| Several or conditional body rows, hand-written `colspan`/`rowspan`, and the rest    | 18      |

Columns from a loop and behind `@if` work in `gog-table` today, inside an `<ng-container>` too, and
reordering the loop's array reorders the columns. Checked with a temporary spec, not assumed; it
becomes a permanent one in iteration 1.

## Why not a template mode

- **Every feature would exist twice.** Sorting, selection, row numbers, resizing, expansion,
  grouping and windowing work on columns because the table owns the cells. Over an app's own `<tr>`
  each needs a directive for the app to place correctly, which is what `pSortableColumn`,
  `pResizableColumn`, `pRowToggler` and `pSelectableRow` are.
- **`gog-table`'s styles would not reach the cells.** They are scoped to its own template, and
  projected `<td>` elements carry the app's scope. The table's stylesheet would have to become
  global, or every cell would need a directive.
- **Accessibility moves to the app.** `scope`, `aria-sort`, the sort `<button>` and the row
  indices are correct today because no one writes them by hand.
- **It would serve 18 tables of 159**, and 5 of those use no feature of `p-table` at all: they are
  plain tables that borrowed its look.

## The API

```html
<gog-table [value]="orders()" [rowClass]="rowClass" striped>
  <gog-column field="id" header="No." align="end" sortable />
  <gog-column field="client" header="Client">
    <ng-template gogColumnFilter><gog-inputfield [(value)]="clientFilter" /></ng-template>
  </gog-column>
</gog-table>

<table gogTable size="sm">
  <tbody>
    <tr>
      <th scope="row">Blocked</th>
      <td>No</td>
    </tr>
  </tbody>
</table>
```

| New API                  | Type                                                      | Default   | Tables that need it        |
| ------------------------ | --------------------------------------------------------- | --------- | -------------------------- |
| `gog-column` `align`     | `'start' \| 'center' \| 'end'`, header and cells          | `'start'` | 64 align a cell            |
| `gog-column` `cellClass` | `string \| ((row: unknown, index: number) => string)`     | `''`      | 40 put a class on a `<td>` |
| `gog-table` `rowClass`   | `(row: T, index: number) => string`                       | `null`    | 25 bind a class on the row |
| `gog-table` `rowStyle`   | `(row: T, index: number) => Record<string, string>`       | `null`    | 29 bind a style on the row |
| `gog-table` `striped`    | `boolean`                                                 | `false`   | 36                         |
| `gog-table` `showHeader` | `boolean`                                                 | `true`    | 7                          |
| `gogColumnFilter`        | template in a column; since iteration 5, see there        |           | 8 have a second header row |
| `table[gogTable]`        | directive, with `size`, `striped` and `showColumnBorders` |           | up to 18                   |

## Decisions (approved by the owner, 2026-12-16)

1. **No template mode**, for the reasons above.
2. **`table[gogTable]` is the way out for a table that is not columns.** It gives the look and
   nothing else, as `[gogButton]` does for a consumer's own `<a>`. Its rules go into a global
   stylesheet on the same tokens.
3. **`rowStyle` beside `rowClass`, because of a trap.** A row drawn by `gog-table` does not carry
   the app component's style scope, so a class from that component's own stylesheet will not match
   it, where in a `p-table` body template it did. Global and utility classes work. The documentation
   says so next to `rowClass`, and `rowStyle` covers the rest without a class.
4. **Handlers and tooltips on a `<td>` move inside the cell** (48 tables). The schematic wraps the
   cell's content in an element that carries them. `gog-column` gets no event outputs.
5. **`#caption` has no slot** (40 tables). It is markup above the table; the schematic puts it
   there.
6. **No editing engine.** 6 tables use PrimeNG's editing directives, and every `editMode` in the app
   is `row`. A cell template already shows a field when the
   app says the row is being edited. This is a documented recipe, and it takes cell editing off
   phase 3's list.
7. **Three more items come off phase 3's list**: the combined lazy-load event (5 tables;
   `gogSortChange`, `gogPageChange` and `pageSizeChange` carry the same facts), frozen columns
   (1 table) and CSV export (1 file). The sort-icon directive goes too: it only makes sense in a
   template mode.
8. **Column reordering comes onto the list.** 26 tables use it, every one together with
   resizing, and the checklist did not name it.

## Iterations

The order is by the number of tables, counted above. The checklist counted occurrences, which put
editing near the top. Each feature iteration opens with its own API section here, approved before
its code.

| #   | What                                                                                      | Tables  | State |
| --- | ----------------------------------------------------------------------------------------- | ------- | ----- |
| 0   | This plan approved                                                                        |         | done  |
| 1   | The column and row inputs above, `striped`, `showHeader`, `gogColumnFilter`               | 141     | done  |
| 2   | `table[gogTable]`                                                                         | 18      | done  |
| 3   | Column resizing and reordering, with outputs an app can persist (27 listen to the resize) | 37 / 26 | done  |
| 4   | Row expansion: a detail template, `[(expandedRows)]`, single or multiple                  | 30      | done  |
| 5   | Global filter over named fields                                                           | 18      | done  |
| 6   | Row context menu: `rowOf(element)`, for the `gogContextMenuResolve` that already exists   | 7       | done  |
| 7   | Row grouping: a heading row, or one cell spanning the group                               | 6       | done  |

85 of the 159 need none of 3 to 7, editing or frozen columns, so the schematic can start on them
after iteration 1.

## Iteration 3 — resizing and reordering (approved by the owner, 2026-12-16)

```html
<gog-table [value]="rows" resizable reorderable [(columnWidths)]="widths" [(columnOrder)]="order">
  <gog-column field="name" header="Name" minWidth="120px" />
  <gog-column field="actions" [resizable]="false" />
</gog-table>
```

- **Resizing — done.** `resizable` on the table, `[resizable]="false"` on a column; pointer and arrow
  keys. `resizeMode` is `'expand'` by default, which is what 28 of the 31 tables that set a mode use,
  or `'fit'`. `[(columnWidths)]` is px by `field` and emits at the end of a drag.
- **Reordering — done.** `reorderable` on the table; a header is dragged, or moved with
  Ctrl+Shift+ArrowLeft/ArrowRight, as Alt+ArrowLeft is Back in a browser. `[(columnOrder)]` is a list of
  `field`s. Mouse and pen only: a finger's drag scrolls the table.
- **Where either is saved is the app's.** PrimeNG's `stateKey` is used once in the surveyed app.

## Iteration 4 — row detail (approved by the owner, 2026-12-16; done)

```html
<gog-table [value]="orders()" dataKey="id" [(expandedRows)]="open" expandMode="single">
  <ng-template gogRowDetail let-order><app-order-lines [order]="order" /></ng-template>
</gog-table>
```

- **Convenience over likeness**, which is the owner's rule for all of this. Where it differs from
  `p-table`: the open rows are a list of rows, as `selection` is, not a map of keys to `true`; the
  button and its column come with the template, so there is no toggler directive to place and no
  icon to switch by hand; and the detail is the content alone, with no `<tr>` and `colspan` to write.
- **`rowExpandable`** decides per row whether there is a button.
- **No `virtualize` with it yet.** The table warns and renders every row of the page. The window
  measures rows, so an open detail would have to be counted with the row it follows.

## Iteration 5 — searching the rows (approved by the owner, 2026-12-16; done)

```html
<gog-table [value]="orders()" [filter]="search()" [filterFields]="['client.phone']">
  <gog-column field="actions" [filterable]="false" />
</gog-table>
```

- **An input and not a method.** `p-table` is filtered by calling `filterGlobal` on a reference to
  it, and finds nothing until `globalFilterFields` lists every field. Here the text is bound, and the
  columns are the fields.
- **It searches values, not templates**, as the template is not readable. The schematic has to turn
  `globalFilterFields` into `filterFields` for the fields that are not columns, and into
  `[filterable]="false"` for the columns it does not name.

### Column filters (decided by the owner, 2026-12-22; done)

`gogColumnFilter` first only placed a control and left the filtering to the app. The owner's decision:
**one setting on the table, on or off; on, the filters are seen, and off, they are not.**

- `showColumnFilters` draws a field for every column, so the common case is one word. The template became
  the way to put another control there, with `value` and `set` in its context.
- **Off, nothing is filtered by a column**, though the values are kept: rows that are gone with nothing on
  the page to say why would look lost.
- The values are one model by `field`, `columnFilters`, as `columnWidths` is: that is what an app saves, and
  what it sends with a request under `lazy`.
- It changes `gogColumnFilter`, which no release has had yet: a template without the setting shows nothing and
  warns in dev mode.

## Iteration 6 — the row under a context menu (approved by the owner, 2026-12-16; done)

```html
<gog-table
  #table
  [value]="orders()"
  [gogContextMenu]="menu"
  [gogContextMenuResolve]="table.rowOf"
></gog-table>
```

`rowOf` is a property holding a function, so a template can pass it on as it is. There is no directive
to put on each row and no `contextMenuSelection` to bind: the menu is handed the row. The schematic
turns `[contextMenu]="cm"` and `pContextMenuRow` into the two bindings above.

## Iteration 7 — row groups (approved by the owner, 2026-12-16; done)

```html
<gog-table [value]="people()" groupBy="team" groupDisplay="heading">
  <ng-template gogRowGroup let-team let-rows="rows">{{ team }}: {{ rows.length }}</ng-template>
</gog-table>
```

- **The table groups; the app does not sort first.** `p-table` draws a heading wherever the value
  changes, so unsorted data gets the same heading several times.
- **`'span'` needs no `rowspan` in the template.** The column draws its cell once.
- **No collapsing**, by the owner's decision: nothing in the surveyed app uses it.
- **No `virtualize` with it yet**, as with row details and for the same reason.

## What the schematic must do (phase 5)

- **Pair headers with cells by position**; a loop in the header pairs with the loop over the same
  array in the body, and `let-columns` becomes the expression `[columns]` was bound to.
- **Write `[showRowNumbers]="false"`.** `gog-table` numbers rows by default and `p-table` does not.
- **Turn `customSort` into a `TODO`.** Of the handlers read, some sort on the server, which is
  `lazy` here, and one calls a shared helper that sorts the array itself, which is the default
  `comparator` or a custom one. The template does not say which.
- **Drop an empty element beside the `<tr>`**, and leave a `TODO` on any other.
- **Leave the 18 alone**, with a `TODO` naming `table[gogTable]` and the reason.

## Traps to cover

- **Windowing** measures `.gog-table__row`. An expanded detail or a group heading adds height that
  belongs to no row, so each has to be counted with the row it follows. `striped` must use the row's
  index in the page: `:nth-child` would flip the stripes as the window moves.
- **A filter row under `stickyHeader`** pins both rows at `top: 0`, one over the other. The second
  needs the first one's measured height.
- **`striped` against hover, press and selection.** The stripe must lose to all three, and
  `check:contrast` has to measure text on it in every theme.
- **`align` is logical**, so `end` follows RTL, and a sortable header has to align its inner
  flex box as well as its text.

## How it was counted

A table fits when its header template has one `<tr>`, its body template has one `<tr>` at the top
level, and no cell in either has `colspan` or `rowspan`. Tables nested in other templates are
counted once each. The numbers say what the markup is shaped like, not that each converted table
was looked at: the first real measure is the schematic run on the app.
