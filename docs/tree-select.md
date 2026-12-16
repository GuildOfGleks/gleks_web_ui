# `gog-tree-select`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

## Decisions

1. **`value` holds keys**, as `gog-tree`'s `selection` does: one or `null` with `'single'`, an array
   otherwise. PrimeNG puts node objects there, and a map of states with checkboxes.
2. **The field names a node checked whole once**, not everything under it.
3. **A plain click toggles with `'multiple'`.** On a bare tree it selects only that row and Ctrl adds; a
   dropdown is never used that way.
4. **`leavesOnly` belongs to the tree**, and the field passes it on. A checked branch that was never loaded
   keeps its own key in the value, as nobody knows its leaves yet.
5. **A chosen key without a node is shown**, as itself or through `missingLabel`. With lazy branches that is
   the usual state of a saved form, and an empty-looking field would be a lie.
6. **The way to what is chosen is opened with the panel.**

## How it is built

- `GogDropdownBase` was split: `GogDropdownFieldBase` is the field and the panel, and the listbox is on top of
  it. Extending the whole would have given this component `options`, `optionLabel` and five more inputs that
  do nothing.
- `shared/tree` (internal) holds `GogTreeData`: the nodes read through their accessors, the checkbox states,
  and the children `loadChildren` brought. The field owns it and hands it to the tree in its panel through
  `GOG_TREE_HOST`, so a loaded branch outlives the panel. The tree table is to use it too.
- The field's styles are `gog-multiselect`'s stylesheet, by `styleUrls`, with its classes and tokens.
- An appended panel that opens upwards is held by its bottom edge: branches open while it is up, so its
  height cannot be estimated as a list's is.

## For the schematic

`<p-treeSelect [options]>` → `<gog-tree-select [nodes]>` with `nodeLabel="label"`, `nodeKey="key"`;
`[(ngModel)]` holds nodes there and keys here: a `TODO`. `display="chip"` has no counterpart; `[filter]`,
`filterBy` → `filter`, `filterMatch`; `[showClear]` → `clearable`; `appendTo="body"` → `appendToBody`;
`scrollHeight` → `dropdownMaxHeight` or the token; `(onNodeExpand)` with a fetch in it → `[loadChildren]`.
