# Consumer feedback and PrimeNG migration

**Target: the next minor after 21.20.0, on the `primeng-migration` branch. No release is cut
from this work until every phase below that the owner keeps in scope is done** (owner's decision,
2026-12-10). The version number is decided when the branch is ready to merge, not before — a plan
named for a version becomes a lie (see `CLAUDE.md`).

Two inputs, both written by people outside this repository and kept out of it (they are not in
English):

- **The app review** (2026-12-08) — five remarks from an agent that rebuilt a seven-page site on
  the published 21.20.0.
- **The PrimeNG migration checklist** — a survey of a real Angular 21 app on PrimeNG 21.1.10
  (297 files importing `primeng/*`) against 21.20.0, with usage counts per PrimeNG feature.

The order is the project's rule: **fixes of what already ships, then stability, then anything new.**
Everything here is additive under the 21 line's semver rule — a rename ships as a new name plus a
deprecated alias, and the alias goes in 22.0.0.

## Status

| Phase | What                                                        | State       |
| ----- | ----------------------------------------------------------- | ----------- |
| 0     | Fixes a consumer hits today                                 | done        |
| 1     | Consistency gaps in shipped components (no new component)   | done        |
| 2     | Decisions the owner takes before phases 3–5 start           | decided     |
| 3     | Missing capabilities in existing components                 | done        |
| 4     | New components                                              | done        |
| 5     | Migration tooling (schematic, compat entry point, docs map) | in progress |

---

## Phase 0 — fixes

Each item was checked against the source on 2026-12-10.

| #   | Item                                                                                                                                                                                                                                                                                                                                                       | Source       | Verified                                |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | --------------------------------------- |
| 0.1 | `AGENTS.md`'s version marker says "21.20.0 (in progress — the released version is 21.19.0)" inside the published 21.20.0 tarball. An agent reading it may treat shipped API as unreleased.                                                                                                                                                                 | review §3    | yes — line 8                            |
| 0.2 | `AGENTS.md` omits `gog-inputfield`'s `autocomplete` and `name`, both real inputs and both what password managers rely on. **Audit the rest, not just these two** — a script that diffs every component's `input()`/`model()`/`output()` against its `AGENTS.md` table, kept as a check, so the next omission fails a build instead of reaching a consumer. | review §4    | yes — `inputfield.component.ts:122,191` |
| 0.3 | **Icons do not tree-shake**: `ICON_DEFS` (all 136 glyphs, ~51 KB raw) sits in `@guildofgleks/ui/shared` and `gog-icon` indexes it by string, so any component that renders one icon pulls all of them into the initial bundle. The reporter raised their budget from 500 to 650 KB. Measure first (CLI app, one icon), then decide the shape in phase 2.   | review §1    | yes — `icon.component.ts:13,68`         |
| 0.4 | `<gog-button routerLink>` / `<gog-button href>` silently does nothing useful; the right form is `<a gogButton routerLink>`. Add a dev-mode warning, the same family as 21.19.0's missing-name warning.                                                                                                                                                     | review §5    | to check                                |
| 0.5 | `ThemeService` owns `data-theme` on `<html>` and nothing else, so an app that already uses `data-theme` for its own themes cannot run a gog preset beside it (the reporter scoped the preset to `<app-root>` as a workaround). Needs a configurable attribute and/or root element.                                                                         | checklist §3 | yes — `theme.service.ts:23,77`          |
| 0.6 | The datepicker's "Today" stays English under `locale: 'uk-UA'`. **Not a missing feature** — `GOG_CONFIG.labels.today` exists — but the reporter did not find it, so the fix is documentation: the Datepicker section of `AGENTS.md`/README says locale formats dates and `labels` translates chrome, and points at the keys.                               | checklist §2 | yes — `config.ts:401`                   |
| 0.7 | The `primeng` preset's accent is blue-600 (`#2563eb`); Aura's primary is blue-500 (`#3b82f6`), hover/active blue-600/700. Re-check against Aura and run `check:contrast`/`check:oklch` on the result.                                                                                                                                                      | checklist §3 | to check                                |

### Phase 0, as it went

- **0.7 — closed, no change to the palette.** The preset's accent is blue-600 where Aura's is
  blue-500, and that is deliberate: blue-500 under a white label is 3.68:1, under AA's 4.5:1 for
  button text; blue-600 is 5.17:1. The preset's header now says so and gives the two-line override
  for an app that must match Aura exactly during a migration, with the AA cost stated. The
  reporter's zinc surfaces and dark mode are phase 1 (1.5) and the generator (phase 5).
- **Phase 0 is complete.** `check:install` passed after 0.3; nothing since has changed the
  package's shape except 0.5's new config key and type, which are additive.

- **0.6 — done.** `AGENTS.md`'s Datepicker section says `locale` formats and `labels` translates,
  with the two set together in one example and a link to the full key list.

- **0.5 — done, as a second attribute rather than a configurable root.** A configurable root
  element was the obvious reading and would not have worked: the palettes are CSS selectors on
  `[data-theme='x']`, so a theme on `<app-root>` (the reporter's workaround) leaves overlays
  appended to `<body>` unthemed, and the reporter's app writes its own `data-theme` on `<html>`
  _and_ `<body>`. So `theme.css` and all eleven preset files declare every palette for
  `data-gog-theme` too (28 selector lines, each placed first in its group so the checks' regexes
  still find `[data-theme='x'] {`), and `GOG_CONFIG.theme.attribute` points `ThemeService` at it.
  Every colour and geometry check passed unchanged.

- **0.3 — done** (`docs/icon-entry-point.md`). The 27 glyphs components draw stay eager in
  `shared`; the other 109 moved to a new `@guildofgleks/ui/icons` entry point that `gog-icon`
  imports on first use, with SSR waiting for it and hydration keeping the server's glyph.
  `check:icon-core` gates the split; `check:install` passed with a new `/icons` page.

- **0.1 — done.** The marker reads "as of `21.21.0` — the version of the package this file shipped
  in", with no "in progress" clause to go stale. `check:release` gained rule C: it fails a publish
  whose `AGENTS.md` marker is not the version in `package.json`, so the 21.20.0 mistake cannot ship
  again.
- **0.2 — done.** `npm run check:agents-api` (new, a CI step) reads every exported component and
  directive with the TypeScript parser and fails on a public input, model or output named nowhere in
  `AGENTS.md`; 605 members checked. Its first run found **five**, not two: `gog-inputfield`'s `name`
  and `autocomplete`, `gog-textarea`'s `name`, `gog-datepicker`'s `openCalendarLabel` and
  `gog-scheduler`'s `gogSchedulerEventTypeOf`. All five are documented now. Two members are allowed
  by name, both `gog-toast` plumbing driven by `gog-toast-container`.
- **0.4 — done.** The review's premise was half right: `<gog-button routerLink>` does navigate on
  click, because Angular's `RouterLink` attaches to any element — and, finding no anchor, writes
  `tabindex="0"` on the host, so the page gains a second, nameless tab stop and loses every link
  behaviour. `gog-button` now warns in dev mode when its host carries `href`, `routerLink` or
  `tabindex`, read off attributes since the package has no router dependency; a spec drives the real
  `RouterLink`. The lab's Theming page has exactly this bug (`docs/lab-after-publish.md`).
  **Found beside it:** `gog-tabs`, `gog-toast` and the ripple called `window.matchMedia` unguarded,
  which jsdom lacks — fixed with `?.`, and a `vi.restoreAllMocks()` in a spec was enough to surface it.

## Phase 1 — consistency gaps

Not defects, but places where the library answers the same question two ways.

| #   | Item                                                                                                                                                                                                                                                                                                                                                       | Source       |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ |
| 1.1 | **Component class names without the `Gog` prefix**: 45 exported `*Component` classes (`ButtonComponent`, `CardComponent`, …) against one with it, while directives and services are `Gog*`. Add `Gog*` names, keep the old ones as deprecated aliases until 22.0.0 (`GOG_DEPRECATIONS`, `check:deprecations`). Large but mechanical; one commit per batch. | review §2    |
| 1.2 | **One `appendTo` story for every overlay.** `appendToBody` exists on the dropdown base and the datepicker only; tooltip, popover, menu decide for themselves. Survey first, then one input with one meaning everywhere.                                                                                                                                    | checklist §2 |
| 1.3 | **An overlay z-index base token** (`--gog-overlay-z-base` or similar) so gog overlays can be stacked against another library's (PrimeNG `p-overlay`, CDK `cdk-overlay`) while both live in one app.                                                                                                                                                        | checklist §2 |
| 1.4 | **`GOG_CONFIG` size for `gog-table`, `gog-accordion`, `gog-paginator`.** Their `size` is excluded from `control.size` on purpose (it means row/layout density there), so this is per-component keys, not widening `control.size`.                                                                                                                          | checklist §3 |
| 1.5 | **A dark `primeng` preset** under `color-scheme: dark`, and a documented way to bind it to an app's own dark selector (`.dark-theme`).                                                                                                                                                                                                                     | checklist §3 |
| 1.6 | `floatLabel` on every field control that wraps an input (the checklist names inputgroup, multiselect, and the future number input).                                                                                                                                                                                                                        | checklist §2 |

### Phase 1, as it went

- **1.1 — done (2026-12-14), all 46 in one commit, not in batches.** The plan counted 45; the
  real number is 46 unprefixed classes, plus `GogTooltipBubbleComponent`, which already had the
  prefix. Batches would have meant a library half-renamed across commits for no gain: the change
  is one word-bounded substitution over the library and `ui-showcase` (1235 sites in 202 files),
  and the old names keep working throughout. The 46 are: Accordion, Alert, Autocomplete, Avatar,
  AvatarGroup, Breadcrumbs, Button, ButtonToggleGroup, Calendar, Card, Checkbox, Chip,
  Collapsible, ConfirmationDialog, ContextMenu, Datepicker, Dialog, Divider, EmptyState,
  FileUpload, Icon, Inputfield, Menu, Multiselect, Paginator, Panel, Popover, Progressbar,
  RadioGroup, Rating, Scheduler, Scroll, Select, Skeleton, Slider, Spinner, SpinnerOverlay,
  Stepper, Tab, Table, Tabs, Tag, Textarea, Toast, ToastContainer, Toggle — each `+ Component`.
  - **The alias form was the decision, and the obvious one fails silently.**
    `export { GogButtonComponent as ButtonComponent }` with a JSDoc tag on the specifier works in
    the source, but ng-packagr's bundled typings drop the comment, so a consumer's editor never
    strikes the old name through — a deprecation nobody can see. Each old name is therefore an
    `export const` plus an `export type` (generic for the eight generic classes), both tagged;
    the bundled `.d.ts` keeps both comments. Verified that a consumer's AOT compiler resolves the
    `declare const` to the component: a showcase page importing `ButtonComponent` from the dist
    typings rendered all its `gog-button` hosts. `check:install` keeps one deprecated alias on
    two pages (`ButtonComponent` through the root, `DialogComponent` through a named
    re-export) so a published tarball proves it too.
  - `generate-deprecations.mjs` dedupes by name, since each alias carries two tags;
    `GOG_DEPRECATIONS` lists 46 entries, removal 22.0.0.
  - The lab is untouched (it builds against 21.20.0); its ~2270 occurrences are a
    `docs/lab-after-publish.md` entry.

- **1.2 — closed without a new input; one defect fixed instead (2026-12-14).** The survey
  disproved the premise that tooltip, popover and menu "decide for themselves": the overlays
  fall into exactly two kinds, each with one rule. `gog-menu` (and `gog-context-menu` on it),
  `gog-popover` and `gogTooltip` **always** render into `<body>`, because none has a working
  in-place mode — the menu's host is `display: contents`, and `gog-scroll`'s `contain` retargets
  `position: fixed` (`menu.component.ts` records why the menu lost its inline mode). The four
  field dropdowns render **in place by default** and into `<body>` with `appendToBody` or
  `GOG_CONFIG.dropdown.appendToBody`, and the input means the same on all four. A PrimeNG-shaped
  `appendTo: 'body' | 'self' | element` on every overlay would offer `'self'` to four components
  that cannot honour it, and an element target has no case a `<body>` portal does not cover
  (the library's dialog is not a top-layer `<dialog>`). Default inline → body for the dropdowns
  would be a behaviour change, which the 21 line does not allow. So the answer is documentation:
  README's _Overlays and the viewport_ states both rules; the schematic (phase 5) maps
  `appendTo="body"` to `appendToBody` and drops it on the always-portaled four.
  - **The defect the survey found:** every portal read a scoped theme from `data-theme` regardless
    of 0.5's `GOG_CONFIG.theme.attribute`. In exactly the app 0.5 was built for — its own
    `data-theme` on `<html>` and `<body>` — each overlay copied the app's value off `<body>`,
    and a subtree scoped with `data-gog-theme` lost its theme on every overlay. `scopedOverlayTheme`
    and both overlay classes now take the configured attribute. Four new specs, each failing
    against the old function.

- **1.3 — done (2026-12-14), and the token already existed.** `--gog-z-base` has moved the
  badge, dropdown, menu, popover, tooltip and spinner layers for several minors; what the checklist hit is
  that two layers ignored it. `DialogService` counted from a literal 1000 and the toast container
  sat at a literal 9999, so raising the base above PrimeNG's 1000–1100 put the page's own
  dropdowns over an open gog modal — and `AGENTS.md` claimed dialogs were at `+300`. Now
  `--gog-dialog-z` (`base + 1000`, new) is where the dialog stack starts, read on each open, and
  `--gog-toast-z-index` is `base + 9999`. Verified in Chrome on the showcase's Dialog page: at
  base 0 the values are unchanged (1000 / 300 / 9999); at 2000 a second dialog stands at 3001 over
  dropdowns at 2300, toasts at 11999. README and `AGENTS.md` give `--gog-z-base: 2000` as the
  PrimeNG recipe.

- **1.4 — done (2026-12-14), as the plan said: three keys, not a wider `control.size`.**
  `table.size`, `accordion.size` and the existing section's `paginator.size`, each resolving
  instance → config → the component's own default (`'lg'`, `'lg'`, `'sm'`, unchanged). The
  table's built-in paginator hard-coded `size="sm"`, which as an instance value would have beaten
  `paginator.size`; it now passes none, and gets `'sm'` from the same default. 13 specs, one file
  per component, including that `control.size` reaches none of them. The showcase's Table page
  shows both keys in its Configuration section (verified in the prerender: `gog-table--sm` and
  `md` pagination inside the scope, defaults outside).

- **1.5 — done (2026-12-14): `primeng-dark`, a separate preset, bound through `ThemeService`.**
  Aura dark: zinc surfaces (Aura's light scheme is slate, its dark one zinc), blue-400 under a
  `#18181b` label at 6.98:1, 300/200 for hover/press, statuses at 400, boundary zinc-500. A
  separate file, as `one-dark` is of `one-light`, because each palette is a self-contained
  `[data-theme]` block the checks hold to AA on its own; the character layer is copied verbatim.
  "Bind it to `.dark-theme`" cannot be CSS — the library does not know the app's class and ships
  no Sass — so it is `ThemeService`: `followSystem` with `lightTheme`/`darkTheme`, or a
  `setTheme()` beside the app's toggle. First run of every colour check passed.
  - **Found on the way: `check:oklch` had been checking one theme since 0.5.** 0.5 opened every
    palette group with `:root[data-gog-theme='x']`; the script's pattern read that as a bare
    `:root`, named every block `root` and merged all eleven into `light` — and reported
    "passed — 1 theme(s)". 0.5's note said the checks' regexes still matched, which was true of the
    four that anchor on the `[data-theme='x'] {` twin and false of this one. Fixed, and the script
    now fails if any `[data-theme='x']` its sources name comes out of the parse without a
    palette — proven against the old pattern, which it rejects naming eleven themes. All 12
    themes pass the 228 checks, so nothing slipped through in the meantime.

- **1.6 — closed: nothing was missing, one thing was unseen (2026-12-14).** All six controls that
  wrap an input already take `floatLabel` — inputfield, textarea, select, multiselect,
  autocomplete, datepicker — and multiselect's is on its showcase page. The "input group" is
  `gog-inputfield` with `gogInputAddonStart`/`End`, whose template offsets the label by the
  measured addon width; that had no example anywhere, so nobody could tell it worked. The
  Inputfield page now has a `variant × value, with addons` matrix, looked at in Chrome: the resting
  label starts after the `€` addon in `in`/`on`/`over` and floats from there. `AGENTS.md` says
  `floatLabel` is the whole of `p-floatlabel`, addons included. **The number input (phase 4)
  must ship with `floatLabel`** — it is a field control, and this rule now has a precedent per
  control.

## Phase 2 — decisions before new work

These shape everything after them. **All five were decided by the owner on 2026-12-10**; each
carries its verdict.

- **D1. PrimeNG-shaped inputs in core components, or in a compat layer?** The checklist asks for
  PrimeNG aliases on `gog-button` (`label`, `icon="pi pi-*"`, `text`, `outlined`, `rounded`,
  `raised`), on `gogTooltip` (`tooltipPosition`, `showDelay`, …), on the datepicker
  (`dateFormat` in PrimeNG syntax), on dialogs (`header`, `dismissableMask`, …). Putting them in
  core doubles every API and fixes PrimeNG's vocabulary into this library for good.
  **Recommendation: core stays as it is; the translation lives in the migration schematic
  (templates) and in `@guildofgleks/ui/primeng-compat` (services), both of which can be dropped
  once an app has migrated.** **Decided: as recommended.**
- **D2. The icon registry's shape** (from 0.3) — per-icon constants plus `provideGogIcons([...])`,
  a lazily-loaded icon entry point, or both. Whatever is chosen must not break `name="close"`
  strings in existing apps on the 21 line. **Decided: a lazily-loaded icon entry point**; per-icon
  constants are not part of it.
- **D3. `pi pi-*` strings.** Ship a PrimeIcons-named set, accept icon-font class strings, or let the
  schematic map names. The schematic is the recommendation; the other two put a second icon system
  inside the library. **Decided: as recommended — the schematic maps names.**
- **D4. `gog-table` row templates.** The checklist's largest single item: 129 files, 174 tables,
  written with `#header`/`#body` and their own `<tr>/<td>`, where `gog-table` accepts only
  `gog-column`. Either a template mode in `gog-table` or a schematic good enough to rewrite them.
  Needs its own plan document before code. **Decided: a plan document first, then code.** The plan
  is `docs/table-columns.md`, approved 2026-12-16: columns only, and it changes the order and contents of the `gog-table` list in phase 3.
- **D5. `p-chart`.** A thin Chart.js wrapper, or a documented "use Chart.js directly".
  **Decided: no wrapper — the mapping doc tells an app to use Chart.js directly.** **Reversed on 2026-12-23**: a
  chart of the library's own, with no Chart.js, is `docs/chart.md`.

## Phase 3 — capabilities in existing components

Ordered by usage count in the surveyed app. Each item is new public API: its own section in the
plan, `AGENTS.md` and the showcase in the same change.

- `gog-checkbox` **group mode** — `[value]` with an array model (38 imports, 156 bindings); `binary`
  is the current behaviour. **Done (2026-12-14)** — `docs/checkbox-group.md`.
- `DialogService.open(Component, config)` overload, an injectable dialog ref and config inside the
  opened component, `onClose` as an Observable (107 calls, 42 + 32 files on `DynamicDialogRef` /
  `DynamicDialogConfig`); check declarative `gog-dialog` against `visible`/`onHide`/`onShow`.
  **Core half done (2026-12-14)** — `docs/dialog-service-migration.md`: under D1 the PrimeNG call
  shape, ref and config go to `primeng-compat`; the core gained `DialogConfig.injector` and
  `providers`, which compat needs and which fix content opened from a lazy route. A declarative
  dialog was chosen by the owner (option 1) and built the same day — first as `gog-dialog-window`, then,
  by the owner's second decision, **renamed**: the declarative dialog is `<gog-dialog>` and the outlet
  `<gog-dynamic-dialog />` (PrimeNG's pair), a breaking rename taken knowingly in a minor because
  all three consumers run the package in test environments only.
- `ToastService` — `clear(key?)`, `sticky`; the `add`/`warn` aliases are D1's question. **Core half
  done (2026-12-14):** `sticky` already existed as `isSticky`; what was missing under
  `clear(key)` was a way to clear _some_ toasts, so the core gained `ToastConfig.group` and
  `dismissAll(group?)` — named `group`, not `key`, beside `dedupeKey`. Under D1, `add`, `warn`,
  `sticky` and `clear` are `primeng-compat`'s `MessageService`. Not done: a container rendering
  only one key's toasts (PrimeNG's `<p-toast key>`) — per-toast `position` covers the usual reason
  for a second container; revisit if the survey finds keyed containers.
- `gog-accordion` **declarative panels** (`gog-accordion-panel` / header / content) beside
  `items[]`; single-open mode with `[(value)]: string | null`; own `id` per panel. **Done (2026-12-16)** —
  `docs/accordion-panels.md`: one element, `gog-accordion-panel`, with the existing slot directives
  for a rich header and a lazy body, and `[(openId)]` rather than `value`. The schematic folds
  PrimeNG's panel, header and content elements into it.
- `gog-datepicker` **month and year views** — **done (2026-12-16)**, `docs/date-precision.md`.
- `gog-table` — **done (2026-12-16)**, `docs/table-columns.md`, which counted tables again and dropped
  cell editing, frozen columns, the lazy-load event and CSV export. The first list was: global filter (35), cell editing (54), column resize (62), row expansion
  (30), row context menu (16, `gog-context-menu` exists), row grouping (12), one lazy-load event
  `{first, rows, sortField, sortOrder, filters}` (11), a sort-icon directive for custom headers,
  frozen columns, CSV export. Most of this depends on D4.
- An input group that wraps a button or a select, not only an inputfield — **done (2026-12-16)**,
  `docs/input-group.md`.

## Phase 4 — new components

| Priority | Component                                                             | Usage in the surveyed app                 |
| -------- | --------------------------------------------------------------------- | ----------------------------------------- |
| P0       | inline `gog-badge` — **done**, `docs/inline-badge.md`                 | 17 imports, 22 tags                       |
| P0       | a confirm service over `DialogService` — **done**, `docs/confirm.md`  | 42 files, ~53 calls                       |
| P1       | number input with locale formatting — **done**, `docs/numberfield.md` | 18 imports                                |
| P1       | picklist — **done**, `docs/picklist.md`                               | 14                                        |
| P1       | confirm popup — **done**, `anchor` in `docs/confirm.md`               | 6                                         |
| P1       | menubar, tiered menu, split button — **done**, `docs/menus.md`        | 4 / 2 / 3                                 |
| P1       | tree — **done**, `docs/tree.md`                                       | 2                                         |
| P1       | tree select — **done**, `docs/tree-select.md`                         | 2                                         |
| P1       | tree table — **done**, `docs/table-tree.md`                           | 3                                         |
| P1       | panel menu — **done**, `docs/nav-menu.md`                             | 1                                         |
| P2       | splitter — **done**, `docs/splitter.md`                               | 4                                         |
| P2       | listbox — not built, the owner left it out on 2026-12-17              | 4                                         |
| P2       | colour picker, knob, dock, data view, drag-and-drop                   | ≤ 2 each — recipe in docs, not components |

Shapes proposed for what is not done yet are in `docs/component-proposals.md`; none is approved.

`p-togglebutton` needs no component: `gog-button`'s `ariaPressed` or a one-option
`gog-button-toggle-group` covers it — documentation.

## Phase 5 — migration tooling

- **`ng g @guildofgleks/ui:migrate-primeng`** — **built 2026-12-17, `docs/migrate-primeng.md`** (it
  uses `HtmlParser` rather than `parseTemplate`; that file says why). As planned: `--components`, `--path`, `--dry-run`; templates
  parsed with `@angular/compiler`'s `parseTemplate`, TypeScript through its AST, never regex;
  anything it cannot convert gets a `TODO(gog-migrate)` comment and a line in a generated report.
  Order of rules: button + tooltip (~1700 sites, simple) → divider/tag/chip/skeleton/badge/
  spinner/progressbar/toggleswitch → card/panel/fieldset/tabs/accordion → inputs with float label,
  icon field, input group → select/multiselect/datepicker/autocomplete → dialog/toast/confirm
  (TypeScript) → table last.
- **`@guildofgleks/ui/primeng-compat`** — **done 2026-12-18**, `docs/primeng-compat.md`. The plan was: `ConfirmationService`,
  `MessageService`, `DialogService`/`DynamicDialogRef`/`DynamicDialogConfig` with PrimeNG's
  signatures over gog, so ~120 TypeScript files change only an import on day one. The core hooks
  it needs exist since phase 3: `DialogConfig.providers` to inject `DynamicDialogRef` /
  `DynamicDialogConfig` into content, `dismissAll(group)` under `clear(key)`, `isSticky` under
  `sticky`. A new entry
  point triggers `check:install` and needs a `SMOKE` page.
- **`ng-update` migrations** for the library's own future breaking changes
  (`"ng-update": { "migrations": … }`), so 22.0.0's alias removals arrive as a migration.
- **A PrimeNG → gog mapping** — **done 2026-12-22**, as `PRIMENG.md` inside the package, with the recipes and the
  styling table below; the schematic's tests hold it to the rules and to `theme.css`. The plan was (selector, inputs, outputs, templates, and what is
  ignored). Already-equivalent pairs: fieldset → `gog-panel` collapsible, message → `gog-alert`,
  selectbutton → `gog-button-toggle`, scrollpanel → `gog-scroll`, progressspinner → `gog-spinner`,
  toggleswitch → `gog-toggle`, inputmask → `gogMask`, overlaybadge → `gogBadge`, password →
  `gog-inputfield type="password"`, iconfield/inputicon → `iconStart`/`iconEnd`, inputgroup addon
  → `gogInputAddonStart`/`End`. The lab page for it goes into `docs/lab-after-publish.md`, not
  into the lab.
- **Documented, stable styling hooks** — **done 2026-12-22**, _Stylesheets_ in `PRIMENG.md`. The surveyed app has 1840 `.p-*` selectors in 147 files.
  The token contract is the answer for most of them; the doc says which token replaces which kind
  of override.
- **A theme generator from a PrimeNG `definePreset(Aura, …)`** to `--gog-*` CSS, including a
  surface palette from zinc/slate/gray — after 0.7 and 1.5 settle what the preset is.

## Already verified by the reporter

Both libraries build in one app; `gog-` classes do not collide with the app's. Two pages were
converted by hand (an accordion page and a table page with dynamic columns) — the friction they
hit is what 1.x and the accordion/checkbox items above record.
