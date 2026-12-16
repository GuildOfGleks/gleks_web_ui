# `gog-tree`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

## Decisions

1. **The app's objects as they are.** PrimeNG wants `TreeNode` with `label`, `data` and `children`; here the
   fields are named, as `optionLabel` is.
2. **Keys, not objects, for what is selected and what is open**, so a refresh of the data loses neither.
   PrimeNG keeps `expanded` on the node and the node objects in `selection`.
3. **A checkbox is worked out from the leaves up.** Writing gives the key of every checked node; reading also
   takes a parent alone, or the leaves alone. A parent's key speaks for children that arrive later.
4. **A search never touches `expanded`.** What it opens, and what the reader opens meanwhile, goes with the
   query.
5. **`loadChildren` answers with the children**, and the tree keeps them: `nodes` is never changed. Its
   observable is typed by shape, as the package has no dependency on rxjs.
6. **Rows are flat in the DOM**, with their level in ARIA, and the focus stays on the tree
   (`aria-activedescendant`), as in `gog-picklist`.
7. **No drag and drop and no `virtualize`** in the first version.

## For the schematic

`<p-tree [value]>` → `<gog-tree [nodes]>` with `nodeLabel="label"` and `nodeKey="key"` — and a `TODO` where
`key` is not set. `[(selection)]` holds nodes in PrimeNG and keys here: a `TODO`. `[filter]`, `filterBy` →
`filter`, `filterMatch`; `scrollHeight` → `maxHeight`; `(onNodeSelect)` → `(gogNodeClick)`; `(onNodeExpand)` with a
fetch in it → `[loadChildren]`; `pTemplate="default"` → `gogTreeNode`.
