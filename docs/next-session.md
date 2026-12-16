# Where to start

**Branch `primeng-migration`, 21.21.0 open (planned), last session 2026-12-16.** The work is
`docs/primeng-migration.md` — consumer feedback from an app review plus a PrimeNG migration
checklist, turned into six phases. Its status table is the authority; this file says where to pick
up and what is easy to miss.

## First thing to do

**Ask the owner about the tree mode of `gog-table`.** The proposal was shown at the end of the last session and
not answered: entry 1 of `docs/component-proposals.md`. Once approved: a plan document, then code, on
`shared/tree`. The same file has shapes for what comes after it: the side navigation, the splitter, the listbox.

Everything up to `gog-tree-select` is committed and pushed.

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

1. **Phase 4** — new components, P0 first: both P0 items are done (2026-12-16):
   `ConfirmService` (`docs/confirm.md`) and `gog-badge` (`docs/inline-badge.md`). The P1 list has started:
   `gog-numberfield` is done (`docs/numberfield.md`). `gog-otp`, the
   owner's request, is done too (`docs/otp.md`). `gog-picklist` is done (`docs/picklist.md`).
   The confirm popup is `ConfirmService`'s `anchor`. The menus are done (`docs/menus.md`).
   `gog-tree` is done (`docs/tree.md`), and so is `gog-tree-select` (`docs/tree-select.md`). Left: the
   tree table, the panel menu, then the P2 pair, splitter and listbox, and the recipes
   (`docs/component-proposals.md`).
2. **Phase 5** — the `migrate-primeng` schematic, `primeng-compat` (which builds on
   `DialogConfig.providers` and `dismissAll(group)`), `ng-update` migrations, and the
   PrimeNG → gog mapping page.
3. **Before the owner publishes** — `npm run check:install`, once, after the last new entry point. New in
   21.21.0 so far: input-group, numberfield, otp, picklist, menubar, split-button, tree, tree-select, and the
   internal `shared/tree`. The script's `SMOKE` table may want pages for them.
4. **Never checked**: a real screen reader, a real phone, and Firefox below 121, for anything new in 21.21.0.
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
