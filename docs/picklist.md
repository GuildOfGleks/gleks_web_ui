# `gog-picklist`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

```html
<gog-picklist
  [options]="users"
  optionLabel="name"
  optionValue="id"
  [(value)]="userIds"
  filter
  reorder
/>
```

## Decisions

1. **One value, not two arrays.** PrimeNG takes `source` and `target` and changes both, so it is no form
   control and the app has to work out what is in which. Here `options` is everything and `value` is what
   is chosen, as in `gog-multiselect`.
2. **What was moved stays marked in the other list**, so it can be put in order or sent straight back.
3. **The focus stays in the list** (`aria-activedescendant`), as the row it was on leaves. A hidden status
   line says what moved, and where to.
4. **A search narrows everything**: "all" is what was found, a marked row it hides is not moved, and the
   right list is not put in order while it is searched.
5. **A tap toggles**, as a finger has no Ctrl.
6. **A value with no option is kept** and not drawn, for options that come later.
7. **The lists stack by the component's own width** (a container query at 560px), not the page's.
8. **No drag and drop** in the first version: everything has a button and a key. No `virtualize` either.

## For the schematic

`<p-picklist>` → `<gog-picklist>`, with a `TODO`: `source` and `target` become `options` (both together)
and `value` (the target's). `sourceHeader`/`targetHeader` → `sourceLabel`/`targetLabel`; `filterBy` →
`filter` (and `filterMatch` for several fields); `pTemplate="item"` → `gogPicklistOption`;
`onMoveToTarget` and its kin → `valueChange`. PrimeNG also orders the left list; here only the right one is.
