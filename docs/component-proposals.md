# Component proposals

Written 2026-12-16. **Nothing here is approved.** Each entry is a shape to show the owner and ask about;
once one is approved it gets its own plan document and leaves this file. The order is the order to take
them in.

The rule they were drawn by: convenient for whoever uses the library, not a copy of PrimeNG. Where an entry
differs from PrimeNG, it says so.

The three chosen on 2026-12-22 have left it: `gog-drawer` (21.21.0), `gog-timeline` (21.22.0) and `gog-descriptions` (21.23.0). A copy button and a
figure card were considered with them and are recipes: what is here already makes both.

## Needed for the migration

### `gog-listbox` — not chosen

The owner left it out on 2026-12-17. Do not start it without asking.

4 uses. `gog-select`'s options, always in sight: the same `options`, `optionLabel`, `optionValue`,
`gogDropdownOption`, `filter`, and one or several values. `gog-picklist` already draws such a list inside
itself; the two should end up with one.

### Recipes, not components

Colour picker, knob, dock, data view, drag-and-drop: two uses or fewer each. A page in the docs with an example
for each. The native `<input type="color">`, `gog-table`'s or `gog-card`'s markup, and the CDK cover them.

## Ideas beyond PrimeNG

No one has asked for these. Worth a question, not a plan.

- **`gog-command-palette`** — Ctrl+K: search over an app's pages and actions. `gog-dialog` and
  `gog-autocomplete` hold most of it already.
- **Drag and drop in `gog-tree`** — left out of its first version. Only if an app needs it, and with a way to do
  the same from the keyboard.
- **`virtualize` in `gog-tree`** — its rows are already one flat list, so `shared/virtual` fits. Worth doing at
  several thousand open rows.
