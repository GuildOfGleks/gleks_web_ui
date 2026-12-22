# Where to start

**Branch `primeng-migration`, 21.21.0 open (planned), last session 2026-12-22.** The work is
`docs/primeng-migration.md` — consumer feedback from an app review plus a PrimeNG migration
checklist, turned into six phases. Its status table is the authority; this file says where to pick
up and what is easy to miss.

## Before phase 5: the owner's feedback of 2026-12-17

From a look at the showcase. Each is done when its line says so.

| #   | What                                                                                                   | State                                                                                             |
| --- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------- |
| 1   | `gog-split-button`: the menu opens under the chevron, on a full-width button too                       | done: from the end of the small button, as wide as its text                                       |
| 2   | Whether the sizes `lg` and `slg` are worth keeping                                                     | decided: `lg` stays, `slg` is deprecated until 22.0.0                                             |
| 3   | `gog-otp`: the first click lit the last cell for a moment; a cell shape, rectangle (default) or square | done: `cellShape`, and the press is read before the focus                                         |
| 4   | `gog-file-upload`: choosing and dropping several files at once, as a setting                           | was there as `multiple`; now shown first in the showcase, and the prompt says "a file" without it |
| 5   | `gog-rating`: the reader can choose half stars, as a setting                                           | done: `allowHalf`                                                                                 |
| 6   | `gog-tree`: guide lines, as an option; `multiple` selected one row at a time without Ctrl              | done: `guides`; a click in `multiple` adds and takes away, with no Ctrl                           |
| 7   | `gog-table`: a dragged column's header follows the pointer                                             | done                                                                                              |
| 8   | The showcase has no example of the confirmation popup                                                  | done: a Confirmation page                                                                         |
| 9   | A confirmation popover: a short text and two buttons                                                   | was there as `ConfirmService` with `anchor`; now on the Confirmation page                         |
| 10  | `gog-split-button`: a mode with no gap between its two buttons                                         | done: `joined`                                                                                    |

## First thing to do

**Phase 5, the rest of the migration tooling.** The `migrate-primeng` schematic is built
(`docs/migrate-primeng.md`). Its part 4 and `primeng-compat` are done (2026-12-18, `docs/primeng-compat.md`); next is a trial run on a second real app. Phase 4 has no component left to build: the tree in `gog-table`
(`docs/table-tree.md`), `gog-nav-menu` (`docs/nav-menu.md`) and `gog-splitter` (`docs/splitter.md`) were done on
2026-12-17, and the owner left `gog-listbox` out. What remains of it is the recipes in
`docs/component-proposals.md`, which can go with phase 5's mapping page.

## Done on the branch

- **Phase 0** (fixes) and **phase 1** (consistency gaps) — done; **phase 2** (owner decisions
  D1–D5) — decided. D1 is the one that shapes everything after it: PrimeNG's vocabulary does not
  go into core components; it goes into the migration schematic and a
  `@guildofgleks/ui/primeng-compat` entry point (phase 5).
- **Phase 3, all eight items** (2026-12-14 and 2026-12-16), each with its own plan:
  - `gog-checkbox` group mode — `[value]` with an array control (`docs/checkbox-group.md`).
  - `DialogConfig.injector` / `providers` (`docs/dialog-service-migration.md`).
  - **The declarative dialog `<gog-dialog [(open)]>`, and the outlet renamed
    `<gog-dynamic-dialog />`** — same plan. **A breaking rename in a minor**, the owner's
    knowing decision: all three consumers run the package in test environments only. The
    CHANGELOG says so under _Changed_. `check:install` passed after it.
  - `ToastConfig.group` / `dismissAll(group?)` — the core half of PrimeNG's `clear(key)`.
  - **`gog-table`**, all seven iterations of `docs/table-columns.md` (the D4 plan).
  - `gog-input-group` (`docs/input-group.md`). **It is a new entry point, so 21.21.0 needs
    `check:install` again before it is published.**
  - `gog-datepicker` `precision` and the months and years behind the title (`docs/date-precision.md`).
  - `gog-accordion-panel` and `[(openId)]` (`docs/accordion-panels.md`).

## What is left, in order

1. **Phase 4** — the recipes only.
2. **What a second PrimeNG app asked for** (`docs/backlog.md`, _Features_): done (2026-12-22):
   `maximizable` on `gog-dialog`, the second header row, which was filters, and the missing `migrate-primeng` rules,
   run over a copy of a real app. Its last wish, a filter by one column, is `showColumnFilters` on `gog-table`.
3. **Phase 5** — the PrimeNG → gog mapping page with the recipes, and which token replaces which `.p-*` override.
   `ng-update` migrations and the theme generator can wait for a later version; the owner has not decided.
4. **Before the owner publishes** — `npm run check:install`, once, after the last new entry point (the new
   schematic triggers it too). New in
   21.21.0 so far: input-group, numberfield, otp, picklist, menubar, split-button, tree, tree-select, nav-menu, splitter, carousel, image-viewer, video-player, and the
   internal `shared/tree`. The script's `SMOKE` table may want pages for them.
5. **Never checked**: a real screen reader, a real phone, and Firefox below 121, for anything new in 21.21.0.
   The confirm popup, the menus, the tree and the tree select were run in Chrome 109 and 149.

## Easy to miss

- **The lab must rename its dialog outlet in the same commit that moves it to 21.21.0** —
  `<gog-dialog />` in its `app.html` and the theme generator's page would otherwise become a
  closed declarative dialog and every dialog on the site would vanish. It is the first entry of
  21.21.0's section in `docs/lab-after-publish.md`.
- **Running `prettier --write docs/*.md` reformats nine unrelated plan documents.** Name the files.
- **`check:install` compares exports, not selectors** — a tag rename is invisible to it.
- **The specimen page needs every component at least twice** (`specimen-page.spec.ts`); a new
  component fails the showcase tests until it appears there.

**Deferred by the owner on 2026-10-05:**

- **The lab's bundle budget** — dealt with the same day instead: FontAwesome removed (−100.7 kB
  initial) and the limits raised to 1.1 MB / 1.3 MB (`docs/backlog.md`, Rough edges).
- **The two screen-reader Defects** — NVDA, JAWS and VoiceOver are unchecked; Orca, the owner's,
  hears neither problem (Orca on Fedora needs Chrome started after Orca, with
  `--force-renderer-accessibility` and `toolkit-accessibility` on, or it hears no page at all).

**Deferred by the owner on 2026-09-13 — do not start these without asking:**

- **`themes.md` iteration 4** (five unbuilt theme slots) — later.

**Input masking** was taken off that list on 2026-11-07 and built into 21.20.0
(`docs/input-mask.md`, all four iterations done 2026-11-08).

**Superseded on 2026-11-07:** the 2026-09-13 decision that no existing component moves to an
entry point was reopened by a real app's measurement, and every component now has one, re-exported
by the root (`docs/component-entry-points.md`, all iterations done, in 21.20.0).

## Two lessons worth more than the fixes

- **Inside an effect, a method call subscribes to everything that method reads.** `gog-table`'s
  reset effect called `reset()`, which reads the measurement signal — so measuring re-triggered the
  effect, which cleared the measurement. Nothing looked wrong; only the scroll height was quietly
  the estimate times the row count.
- **A check whose findings are half wrong is worse than no check.** `check:tokens` rule K reported
  eight live tokens as dead because it knew one of the two ways TypeScript spells a token.
  `check:glyph-box` reported a checkbox because it measured the content box instead of the border
  box, and its findings depended on visit order until each route got its own browser context.
  Every one was caught by not believing the first run.

## The verification trap, paid for twice

A hidden Chrome tab pauses `requestAnimationFrame`, and several components measure in one. A
scripted check in a hidden tab reads the seed and reports it as the measurement — it does not fail,
it lies. Worse for the table: a frame scheduled before the tab was hidden never fires, and the
`measureFrame !== null` guard then wedges every later measurement. Foreground the tab, or shim
`requestAnimationFrame` to `setTimeout` and wait in seconds.

`check:glyph-box` sidesteps all of it by driving the installed Chrome through Playwright
(`channel: 'chrome'`, no browser download) against the prerendered showcase — needs
`npm run build:showcase` first.
