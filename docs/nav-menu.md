# `gog-nav-menu`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-17; done.

## Decisions

1. **The entries are the app's own links**, as in `gog-menu` and `gog-menubar`. PrimeNG's panel menu takes a
   `MenuItem[]`.
2. **Navigation, not a menu**: `role="navigation"`, links, and a button with `aria-expanded` over each group.
   PrimeNG's is a tree widget with one tab stop, which hides from a screen reader that these are links.
3. **`aria-current` is the one source for the current page.** It is what assistive tech needs anyway, the
   router writes it (`ariaCurrentWhenActive`), and the library then needs no dependency on the router. The
   groups watch it with a `MutationObserver`.
4. **A group opens when its current page changes, not while it has one**, so the reader can close it. Closed,
   its heading shows that the page is inside.
5. **No collapsed mode** with icons alone in the first version, the owner's choice. It can be added beside
   what there is.
6. Several groups may be open at once. PrimeNG closes the others unless `multiple`; `[(open)]` is there for
   an app that wants that.

## For the schematic

`<p-panelMenu [model]>` → `<gog-nav-menu>` with the model written out as markup: an item with `items` is a
`gog-nav-group`, one with `routerLink` an `<a gogNavItem>` with `routerLinkActive ariaCurrentWhenActive="page"`,
one with `command` a `<button gogNavItem>`. A model built at runtime is a `TODO`, with an `@for` in the note.
