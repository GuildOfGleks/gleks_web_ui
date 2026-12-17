# Nested rows in `gog-table`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-17; done.

## Decisions

1. **A mode of the table, not a `gog-tree-table`.** Columns, cell templates, sizes and the sticky header are
   the ones that exist. PrimeNG has a second component, and wants `TreeNode` objects with the row in `data`.
2. **`expandedKeys`, beside `expandedRows`.** The second already means the row detail, and both work in one
   table.
3. **`selectionCascade`, not `selectionMode="checkbox"`** as was first proposed: `'multiple'` already draws a
   column of checkboxes, so a mode by that name would not say what it adds.
4. **Pages, totals and row numbers count the top level.** A page never cuts a branch, and under `lazy`
   `totalRecords` is what a server can count.
5. **It stays a `table`, not a `treegrid`.** The proposal expected the second. That role promises arrow keys
   from cell to cell, which this table has declined before (`statesSelectionInText`), and it would put a screen
   reader into a mode where plain text in cells is harder to reach. A button with `aria-expanded` needs none
   of it; `aria-level` is not allowed outside a `treegrid`, so the level is hidden words. Not yet heard in a
   real screen reader.
6. **`dataKey` is required**, with a warning and an ordinary table without it: an open row is a key.
7. **Not with `groupBy` or `virtualize`**, in the first version. The window's cached heights belong to row
   indices, and opening a branch moves them all.

## How it is built

- On `GogTreeData` of `shared/tree`, as `gog-tree` and `gog-tree-select` are. The search and the checkbox
  flip moved there from `gog-tree`, so there is one copy of each.
- `pageRows` is the page of top-level rows; `visibleRows` is that page with its open branches written out.
  Everything that counts rows on the page (stripes, `rowOf`, the click's index) works on the second unchanged.
- The class has a second type parameter for the keys, `unknown` by default. `string | number`, as `gog-tree`
  has, broke a spec that holds a `ComponentFixture<GogTableComponent<T>>`, and would break a consumer's too.

## For the schematic

`<p-treeTable [value]="nodes">` → `<gog-table [value]>` with `dataKey`, `rowChildren="children"`. PrimeNG's
`node.data.name` is `field="data.name"` here, since a field is a path, so the nodes need no rewriting;
`key` → `dataKey="key"`, and a `TODO` where it is not set. `[(selectionKeys)]` is a map of states there and
rows here: a `TODO`. `selectionMode="checkbox"` → `selectionMode="multiple"` with `selectionCascade`;
`(onNodeExpand)` with a fetch in it → `[loadChildren]`; `<p-treeTableToggler>` goes, as the table draws it.
