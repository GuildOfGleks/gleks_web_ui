# Submenus, `gog-menubar`, `gog-split-button`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

## Decisions

1. **No `MenuItem[]`.** PrimeNG's menus take an array with `command`, `routerLink`, `visible` and the rest.
   Here an entry is the consumer's own button or link, as in `gog-menu` since 21.5.0, so `routerLink`, `@if`
   and icons need nothing from the library.
2. **A submenu is no new component**: `gogMenuTrigger` on a `gogMenuItem`. The parent is found from the DOM
   when the menu opens, not through injection, so items stamped from a template (`gog-context-menu`) work.
3. **A hover opens a submenu and never takes the focus into it**; a click on an item it already opened
   leaves it open. The pointer may cross other items on the way there for 300ms.
4. **The bar folds by measuring its items**, not at a breakpoint: the same bar lives in a header and in a
   narrow column. The items are projected once and stay the same elements in both shapes.
5. **The split button's menu lines up with the whole control.** Its second button refuses while loading
   without becoming `disabled`, which would drop the focus the menu had just handed back to it.
6. `shared/menu-host.ts` is how `gog-menu` learns of the last two without importing them: the owner of a
   trigger registers what it wants to hear.

## For the schematic

- `<p-menubar [model]>` → `<gog-menubar>` with the model written out as markup, and a `TODO` where the array
  is built at runtime. `pTemplate="start"` and `"end"` go beside the bar, in the app's own flex row.
- `<p-tieredMenu [model] popup>` and `<p-menu>` → `gog-menu`; `menu.toggle($event)` → `[gogMenuTrigger]`.
- `<p-splitButton label icon [model] (onClick)>` → `<gog-split-button [menu] (gogClick)>`; `outlined`/`text` →
  `variant`; `menuButtonDisabled` has no counterpart.
