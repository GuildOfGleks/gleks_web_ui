# Component proposals

Written 2026-12-16. **Nothing here is approved.** Each entry is a shape to show the owner and ask about;
once one is approved it gets its own plan document and leaves this file. The order is the order to take
them in.

The rule they were drawn by: convenient for whoever uses the library, not a copy of PrimeNG. Where an entry
differs from PrimeNG, it says so.

## Needed for the migration

### 1. A tree in `gog-table` — shown to the owner, waiting for an answer

3 uses in the surveyed app. Not a `gog-tree-table`, as PrimeNG has it: a mode of the table, so columns, cell
templates, sizes and the sticky header are the ones that already exist.

```html
<gog-table
  [value]="departments"
  dataKey="id"
  rowChildren="children"
  [(expandedKeys)]="openIds"
  selectionMode="multiple"
  [(selection)]="selected"
>
  <gog-column field="name" header="Department" sortable />
  <gog-column field="people" header="People" sortable />
</gog-table>
```

1. `rowChildren` turns it on. The arrow and the indent are in the first column, or in `treeColumn="name"`.
2. Sorting works within each level; a search shows matches with their parents.
3. Pages count the top level, so a branch is never cut by one.
4. `selection` holds row objects, as it does in the table today. A new `selectionMode="checkbox"` ties a parent
   to its children, as `gog-tree` does.
5. `loadChildren` fetches a branch when it is opened.
6. Not with `groupBy` (a dev-mode warning) and not with `virtualize` in the first version.

Build it on the internal `@guildofgleks/ui/shared/tree` (`GogTreeData`). To settle in the plan: `expandedRows`
already means the row detail, which is why the branches are `expandedKeys`; and the ARIA role becomes
`treegrid`, which brings its own keys.

### 2. Panel menu — a side navigation

1 use, and most admin apps have one. Proposal: `gog-nav-menu`, a vertical list of links whose groups open in
place.

```html
<gog-nav-menu ariaLabel="Main">
  <a gogNavItem routerLink="/orders" routerLinkActive="active">Orders</a>
  <gog-nav-group label="Directories" icon="folder">
    <a gogNavItem routerLink="/people">People</a>
  </gog-nav-group>
</gog-nav-menu>
```

- The links are the app's own `<a routerLink>`, as `gogCardLink` and `gogMenuItem` are, where PrimeNG takes a
  `MenuItem[]`. The library does not depend on the router.
- It is navigation, so `<nav>` with disclosure buttons, not `role="menu"`.
- A group opens by itself when it holds the current page.
- To ask: is a collapsed mode, icons alone with the groups in a menu beside them, wanted in the first version?

### 3. `gog-splitter`

4 uses. Two panes or more, and handles between them.

- `<gog-splitter [(sizes)]="sizes" direction="horizontal">` with `<gog-splitter-pane minSize="200px">`.
- The handle is a `role="separator"` that the arrow keys move, at least 24px to grab whatever it looks like.
- Remembering the sizes is the app's, through `[(sizes)]`; PrimeNG's `stateKey` writes to `localStorage` itself.

### 4. `gog-listbox`

4 uses. `gog-select`'s options, always in sight: the same `options`, `optionLabel`, `optionValue`,
`gogDropdownOption`, `filter`, and one or several values. `gog-picklist` already draws such a list inside
itself; the two should end up with one.

### Recipes, not components

Colour picker, knob, dock, data view, drag-and-drop: two uses or fewer each. A page in the docs with an example
for each. The native `<input type="color">`, `gog-table`'s or `gog-card`'s markup, and the CDK cover them.

## Ideas beyond PrimeNG

No one has asked for these. Worth a question, not a plan.

- **`gog-timeline`** — events in order down a line: an order's history, an audit log. Mostly markup and
  tokens, and the pattern apps redraw by hand most often.
- **`gog-command-palette`** — Ctrl+K: search over an app's pages and actions. `gog-dialog` and
  `gog-autocomplete` hold most of it already.
- **`gog-descriptions`** — a "label: value" block for a record's page, in one or more columns, as `<dl>`.
- **Drag and drop in `gog-tree`** — left out of its first version. Only if an app needs it, and with a way to do
  the same from the keyboard.
- **`virtualize` in `gog-tree`** — its rows are already one flat list, so `shared/virtual` fits. Worth doing at
  several thousand open rows.
