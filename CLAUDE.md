# gleks_web_ui — agent entry point

Angular v21 workspace holding the `@guildofgleks/ui` component library and two apps that
consume it.

| Project (CLI name) | Path                    | What it is                                                                    |
| ------------------ | ----------------------- | ----------------------------------------------------------------------------- |
| `@gleks/ui`        | `projects/gleks/ui`     | the library — published to npm as **`@guildofgleks/ui`**                      |
| `ui-showcase`      | `projects/ui-showcase`  | demo/validation app; **the only place to verify library changes live**        |
| `gleks-ui-lab`     | `projects/gleks-ui-lab` | public documentation site; tracks the **published** package, not local builds |

## Language: Russian in chat, English in the repo

**Talk to the user in Russian. Write everything that lands in the repository in English.**

This is not a style preference on either side — the two audiences are different people. The chat
has one reader, who works in Russian. The repository is a published npm package read by consumers
who never see this conversation, so **every byte committed stays English**: code, identifiers,
comments, commit messages, `CHANGELOG.md`, the `docs/` plans, the `.github/instructions/` files,
and the documents that ship inside the package (`README.md`, `AGENTS.md`, `PRIMENG.md`, `TOKENS.md`).
User-visible strings in `ui-showcase` are English too — it is the documentation the lab quotes.

So: explain in Russian what you are about to do, then write it in English. A Russian comment in a
`.ts` file or a Russian line in `CHANGELOG.md` is a bug, however the request was phrased.

**No Cyrillic anywhere in the repository — the tree was cleared of it on 2026-08-29** (28 files:
`theme.css`'s palette comments, test fixtures across nine components, JSDoc examples, the lab's
layout comments, `.gitignore`, the lab `Dockerfile`). To check:

```bash
git grep -nIP '[\x{0400}-\x{04FF}]' -- ':!package-lock.json' ':!*.png' ':!*.ico' ':!*.jpg' ':!*.svg'
```

Two things were _not_ solved by translating to English, and both should stay as they are:

- **`labels:` examples in `README.md`/`AGENTS.md` are German.** They illustrate "an app that isn't
  in English sets these once" — rendering that example in English would demonstrate nothing. Any
  non-English language works; it just must not be Cyrillic.
- **`date-utils.spec.ts` asserts on `monthNames('de-DE')`.** It is testing that month names follow
  the locale, so it needs a locale whose month names differ from English.

## Read these before working

The authoritative rules live in `.github/instructions/`. They are written in Copilot's
`applyTo` format, but they apply to **any** agent working here — read the ones matching the
files you are about to touch:

| File                               | Read it when                                                                         |
| ---------------------------------- | ------------------------------------------------------------------------------------ |
| `running-commands.instructions.md` | **always, before running any npm script** — which commands hang, and how to run them |
| `agent-workflow.instructions.md`   | always — cross-cutting rules, background-process cleanup                             |
| `general.instructions.md`          | any `.ts` — Angular v21 / TypeScript conventions                                     |
| `gleks-ui-library.instructions.md` | anything under `projects/gleks/ui` — authoring guide, definition of done             |
| `api-design.instructions.md`       | adding or changing any public API of the library                                     |
| `styling.instructions.md`          | any `.scss`/`.css` in the library — the three-layer token contract                   |
| `typescript.instructions.md`       | any `.ts`                                                                            |
| `ui-showcase.instructions.md`      | anything under `projects/ui-showcase`                                                |
| `gleks-ui-lab.instructions.md`     | anything under `projects/gleks-ui-lab` — page outline, examples, demo layout         |

Four documents ship **inside the npm package** and count as part of the library, not as notes
about it: `README.md`, `AGENTS.md`, `PRIMENG.md` and `TOKENS.md` (generated). `CHANGELOG.md` stays in the repo.
`AGENTS.md` is the per-component API reference an agent reads while building an app on the
package — it is the one that goes stale first and without any build failing, so **any change to
an input, output, slot, type, service method or default edits it in the same change.** See
`gleks-ui-library.instructions.md`, definition of done, step 10.

## The three rules that bite hardest

1. **Never publish.** Do not bump the version, do not edit `CHANGELOG.md`'s `planned` heading,
   do not run `npm publish` or `npm run release` — not even when asked in a way that seems to
   authorise it. The user cuts every release. See `gleks-ui-library.instructions.md` rule 11.
2. **The raw `ng build gleks-ui-lab` never exits** even though it succeeds — `npm run build:lab`
   works around this via `scripts/build-lab.mjs` (kills the process once it sees the completion
   marker), so the _script_ itself is safe to run. Every other script finishes in under 15 s.
   Read `running-commands.instructions.md` before concluding something is "slow".
3. **A library change touches exactly two projects: the library and `ui-showcase`.** Never
   `gleks-ui-lab` — it tracks the _published_ package, so editing it in the same session puts
   its docs ahead of npm and can break its build. Anything the lab will need goes into
   `docs/lab-after-publish.md` as a checklist entry, and gets **deleted from there once it is
   actually done in the lab**. Verification is `ui-showcase`-only too: the two apps share one
   root `node_modules`, and the local-build swap must be undone afterwards. Full rule in
   `agent-workflow.instructions.md`.

## Where the project is

**Latest release: 21.20.0 (2026-11-08), on npm and installed at the root** —
`package-lock.json` resolves `@guildofgleks/ui@21.20.0`, so `gleks-ui-lab` builds against it.
**From 21.16.0 the package follows semantic versioning** (README, _Versioning_): a patch fixes, a
minor adds — new components are minors — and only a major breaks, its number following Angular's.
So nothing on the 21 line may remove or rename public API any more: deprecate in a minor, remove
in 22.0.0.
`projects/gleks/ui/CHANGELOG.md` is the authority and ships inside the package; its top entry is
always the version being worked on.

**21.13.0 was large**: `gog-alert`, `--gog-button-focus-ring-color`, the toast's severity colours,
`check:tokens` rules J and K, **virtualization across all four collection components** —
`virtualize` on `gog-select`, `gog-multiselect`, `gog-autocomplete` and `gog-table` — and **the
first secondary entry points** (`docs/entry-points.md` phase 1): `@guildofgleks/ui/shared`
(internal, so `GOG_CONFIG` exists once), and `/table`, `/datepicker`, `/dialog` as thin re-exports
with the root's copies deprecated for 21.14.0. **Shared code lives in `projects/gleks/ui/shared/`,
not `src/lib/shared/`, and is imported as `@guildofgleks/ui/shared`** — `check:layering` fails on a
relative import. It was installed as a consumer gets it before it was published (a fresh CLI SSR
app, old and new import paths, one `GOG_CONFIG`, schematics) — see `docs/entry-points.md`.

**21.14.0 is released** and carried phase 2 of `docs/entry-points.md`: `gog-table`,
`gog-datepicker`/`gog-calendar` and `gog-dialog` (with `DialogService`) **live in
`projects/gleks/ui/table/`, `/datepicker/` and `/dialog/`**, beside `src/`, and the root no longer
exports them, nor the three deprecated helpers; the three deprecated tokens stopped resolving, and
`GOG_DEPRECATIONS` is `[]`. **A script that scans the library takes its directories from
`scripts/library-sources.mjs`.** Measured on a CLI app: initial 101.2 → 88.2 kB for a lazy route
holding the heavy four; the 27 kB left over is their root dependencies, which stay eager for any
root component (`docs/backlog.md`, Structural) — **and the split stops there, by decision on
2026-09-13**: at best a quarter of a four-route app's initial transfer, not worth another import break. **21.15.0, 21.15.1 and 21.16.0 are released**
(2026-10-03/04); 21.16.0 removed `gog-autocomplete`'s four panel-filter inputs (the search box
lives in `GogFilterableDropdownBase` now) and left `GOG_DEPRECATIONS` empty. **21.17.0 is released**
(2026-10-04) — `gog-avatar` and `gog-avatar-group` (`docs/avatar.md`), the first minor under the
semver rule. **21.18.0 is released** (2026-10-04) — `gog-breadcrumbs`, `gog-stepper`, `gog-file-upload`,
`gog-rating` and `gog-empty-state` (`docs/breadcrumbs.md`, `docs/stepper.md`, `docs/file-upload.md`,
`docs/rating.md`, `docs/empty-state.md`) — the whole unbuilt-component list of Gaps, five
components in one minor. **21.19.0 is released** (2026-10-05) — the backlog's remaining Gaps
and rough edges: `gogTableEmpty`, `gog-table` `ariaLabel`, `gog-slider` `valueFormat`,
`gog-radio-group`'s option accessors, `gog-chip`'s avatar as a `gog-avatar`, a labelled skeleton as
a `progressbar`, a dev-mode warning for a component that needs a name and has none, and 95 more
built-in icons (136 in all). Additive, so `check:install` was not triggered.

**21.20.0 is released** (2026-11-08) and carried the backlog's Features 5, 7 and 8: a time
zone for `gog-datepicker`/`gog-calendar` (`docs/time-zone.md`), `gog-progressbar`'s `animation`
(`docs/progressbar-animation.md`), and **`gog-scheduler`** (`docs/scheduler.md`) — born in a fourth
split entry point, **`@guildofgleks/ui/scheduler`** (`projects/gleks/ui/scheduler/`), by the
owner's decision that a _new_ heavy component may start in its own (`docs/entry-points.md`, _Where
the split stops_). A new entry point triggers `check:install`; its `SMOKE` table has the page.
Iteration 2 of the scheduler, the same day, added **`gog-popover`** and **`gog-context-menu`** to
the root (`docs/popover-and-context-menu.md`) and made the scheduler editable behind `readonly`.
**21.20.0 also carries one entry point per component** (`docs/component-entry-points.md`, done
2026-11-07, reversing the 2026-09-13 "split stops here" decision on a real app's measurement):
every component lives in `projects/gleks/ui/<name>/`, the root is nothing but `export *` lines
(`check:layering` rule H), and an app splits by route whichever path it imports — 143.5 → 116.6 kB
on the admin app, unchanged. `shared` has three internal nested units (`shared/date`,
`/dropdown`, `/virtual`); `check:subpaths` keeps every root export on a public subpath.
**And input masking** (`docs/input-mask.md`, done 2026-11-08): `input[gogMask]` and
`gog-inputfield`'s `mask`, from a new `@guildofgleks/ui/mask` subpath — `feedback-triage.md`'s
last open item.

**21.21.0 is open (planned), merged to `master` from `primeng-migration`** — `docs/primeng-migration.md`,
whose status table is the authority, with `docs/next-session.md` as the handoff. It carries the
`Gog` prefix on all 46 component classes (old names deprecated), `GOG_CONFIG.theme.attribute`,
lazily loaded icons, `--gog-dialog-z`, the `primeng-dark` preset, checkbox group mode,
`DialogConfig.injector`/`providers`, toast groups, the declarative `<gog-dialog>` and `gog-drawer`, which has a heavy
entry point of its own beside `/dialog` (`docs/drawer.md`). **One
exception to the semver rule, taken by the owner on 2026-12-14:** the dialog outlet was renamed
`<gog-dialog />` → `<gog-dynamic-dialog />` in this minor, because all three consumers run the
package in test environments only. It is not a precedent — ask before another.

### The release sequence

| Version | State                     | What it must carry                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                              |
| ------- | ------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 21.6.0  | **released**              | seven fixes and `gog-table`'s `maxHeight`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 21.6.1  | **released (2026-08-26)** | `aria-busy` on `gog-table` and `gog-autocomplete` plus `check:loading-aria`, **`gog-card` + `gog-panel`** (`docs/panel-card.md`, **all four iterations** — iteration 4 converted all 40 showcase pages and retired the app's own `.card`, 2026-08-26), **and the ripple, complete** (`docs/ripple.md`, all four iterations: `gogRipple`, nine components wired, `GOG_CONFIG.ripple.enabled`, off by default). AGENTS.md, README.md, TOKENS.md and the CHANGELOG all carry it; `npm view @guildofgleks/ui version` confirms it on the registry.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| 21.7.0  | **released (2026-08-29)** | The three deprecated token prefixes removed (`--gog-btn-*`/`--gog-ms-*`/`--gog-confirm-*`), `GOG_DEPRECATIONS` now `[]`, and `check:deprecations` enforces the deadline for any future one. `docs/themes.md`'s whole library side: the character layer, `--gog-density` and the 14-step spacing scale, `check:contrast` (now a CI step, all 11 themes passing), and the preset catalogue completed to nine across five families — `slate`/`one-dark`/`one-light` gained a character, `ledger`/`material`/`primeng`/`terminal`/`bevel`/`parchment` added, plus opt-in webfont companions. `DialogService.open()`'s optional `TData` generic. The repository was also cleared of all Cyrillic.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| 21.7.1  | **released (2026-08-29)** | All nine defects from the 21.6.1 hands-on pass (`docs/feedback-triage.md`) — `color-mix()` fallbacks behind `@supports` plus a `browserslist` stating the support floor (Chrome 111 / Firefox 113 / Safari 16.2 / Samsung Internet 22), `gog-select`'s chevron rotation, three surfaces given visual separation on dark themes (`gog-table` header, `gog-accordion` header/body, `elevated` card/panel vs. `outlined`), the toast countdown under reduced motion, and `gog-textarea`'s scrollbar matching `gog-scroll`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| 21.7.2  | **released (2026-08-30)** | The multiselect `+N` overflow chip's baseline alignment (`docs/feedback-triage.md` Q3), fixed in the library and `ui-showcase`, with an "Overflow summary" showcase example so the bug has a live case. Q1 (`gog-menu` over the lab's footer) was investigated and closed in the same pass — not reproduced at desktop width against the published 21.7.1.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| 21.8.0  | **released (2026-09-03)** | `gog-button` forwards ARIA state and relationships — `ariaPressed`, `ariaExpanded`, `ariaControls`, `ariaHasPopup`, plus the exported `GogAriaHasPopup`. The component hides the real `<button>`, so a raw `[attr.aria-*]` lands on the roleless host and silently reaches nothing; `ariaLabel` had been the only input covering that. Also `GogGlobalConfig`'s own JSDoc, which under-reported the readers of four `GOG_CONFIG` keys — documentation only, every component already honoured the setting.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| 21.9.0  | **released (2026-09-04)** | **A minor, not a patch — it carries four new public inputs.** `gog-button`/`[gogButton]` `severity` (orthogonal to `variant`), `gog-chip` `[(selected)]` (the filter chip), `gog-scroll` `horizontalWheel`, and `GOG_CONFIG.spinner.component`. Under that: the library's feedback story, made to degrade to something rather than to nothing — `:active` is a colour and not only a `transform`, so a press survives `prefers-reduced-motion`, and eight other pressable surfaces gained one. And three passes of colour and geometry work, each found by a check rather than by eye: `gogBadge`'s status labels failed WCAG AA in four themes (11 pairs, `material`'s amber at 1.97:1), fourteen lengths ignored `--gog-density` in the nine themes that set it, and the error line sat 2px lower under two of the eight controls that render one. `check:contrast` went from 143 pairs to **1155** across two new halves (`scripts/token-color.mjs`, then the severity and badge tables), `check-tokens` gained rule I and grew rule H from two families to six.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                             |
| 21.9.1  | **released (2026-09-04)** | No library change. 21.9.0 was published from a working tree whose version bump had not been committed, so 21.9.1 re-publishes the same code with the history recorded — the two tarballs differ only by the changelog entry. Worth knowing for the trap rather than the fix: the root `package.json` moved to `^21.9.1` while `package-lock.json` still pinned 21.8.0, and `gleks-ui-lab` resolves the package out of `node_modules` on purpose, so it kept building against the old one until `npm install` ran. `npm ci` cannot rescue that — it exits on the mismatch rather than reconciling it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 21.10.0 | **released (2026-09-05)** | `GOG_CONFIG.spinner.component` now reaches `gog-spinner-overlay`: the overlay forwards its own `variant` to the spinner it wraps, and that input defaulted to `'runic'`, which the spinner correctly read as an instance overruling the config — so the one component a consumer uses to cover a whole loading region was the only place a configured house spinner never appeared. `variant` is now `GogSpinnerVariant                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         | undefined`, defaulting to unset. Plus `gog-table`named among the spinners the key reaches (documentation only; it always honoured it).`spinner-config.spec.ts`gains four cases — it had mounted only`gog-spinner`and`gog-button`, which is how 1112 green tests covered a key that missed a third of its targets. **Then `check:contrast` learned to see a variant** (`docs/backlog.md`'s last open defect): a variant class sets `--gog-<block>-variant-*`and paints nothing, so the sweep had been measuring the default variant of every component and reporting a healthy count — 1155 pairs became 2187, and five real AA failures came out of it, all fixed here:`gog-tag`'s label mixed toward literal black (11 of 55 combinations under AA), the table header's raw accent in two light themes, and `slate`'s secondary button at 2.77:1. **Renamed from 21.9.2 to a minor on 2026-09-05**, when `gog-progressbar` gained the two hairlines that mark where its fill ends — new tokens, so a minor rather than a patch. That one is the model for how a colour finding should go: 51 of 55 fill/track pairs were under 3:1, no track colour can fix it (measured across the whole axis, 21 points per theme), the evidence was a greyscale render rather than a ratio, and the note that had dismissed it for a day was wrong on two counts. **Seventeen sentences still said 21.9.2 after the rename**, three of them inside the package a consumer installs — the number moves with the changelog heading and nothing checks the prose. |
| 21.11.0 | **released (2026-09-09)** | The geometry release. **`--gog-space-*` is ten steps, all multiples of 4** — `-2`, `-6`, `-10`, `-14` and `-18` removed once their 102 readers moved, `-40` added because the optical ratio needs it; a consumer reading one of the five replaces it with the neighbouring step, always rounding **up**. Under that, the sweep: 164 findings across 66 components to zero in 25 commits, laws 1, 3 and 5 (the 4px grid, horizontal padding exactly twice vertical on every control, 24x24 of pointer target), and `check:geometry` became a CI step the day it reached zero. Controls got wider — the button and the whole field tier run `8 / 16 / 24 / 32 / 40` of horizontal padding. **Then two more laws, and both reversed on contact with the evidence.** L7 (icon centring) was planned against the ink's centre of mass; measuring all 41 glyphs showed the boxes already centred to a hundredth of a unit while the mass runs 3.47 units out — and correctly so, since a monoline set reads by extent. It is gated on the extent, with an area branch for a filled mark. L6 (optical area, 1.128) was _decided_ at D2 and turned out to have no instance: every candidate failed on "the square it is meant to match", the chip's avatar being a photograph. **Law 2 (concentric radii) is gated too** — a declared parent per radius, 46 of them, and the check had to resolve at two densities before it was true. L11 and L8 shipped as documentation, which is what their verdicts asked for. **Law 4 and D8 landed last, and all five laws are now gated** — six roles named against what the library already did, and the function came out as `leading = step(role)` with no size term, because 17 of 19 existing line-heights were already one value across all five sizes. That check is the first to read the _component stylesheets_ as well as `theme.css`, which is where its reach was hiding: eight literal line-heights lived there, invisible to a token-level sweep, and 35 tokens added under one of its rules were inert until another rule noticed nothing read them. Also `--gog-text-2xs`, ~45 leading tokens, and `gog-accordion`'s chevron as a ratio rather than a px ladder — which surfaced a glyph that had been overflowing its own box at every size. **D7 landed last (2026-09-09):** `gog-tooltip`, `gog-menu` and `gog-toast` cap themselves against the viewport (`min(<cap>, calc(100vw - <margin> * 2))`). The confirmation dialog was in that list until review and came out of it: it renders inside a panel already capped at `90vw` less 40px of body padding, so a clamp on the child could never bind — **an overlay nested in another overlay inherits its viewport cap**, which is the general rule that finding produced, and three of the four move from `px` to `ch` — a real bug in the fix itself, caught live rather than by either check: `ch` resolves against the font of the element carrying `max-width`, not a descendant's, which toast's own message/container split got wrong on the first pass. **D0 closed the same day, not as a decision but as a record**: the geometry work shipped as one minor and D5's shadow family was never in it, which is the split D0's own text had offered as the alternative. Open: D5. |
| 21.12.0 | **released (2026-09-10)** | The colour and elevation release, and every item in it was found by a check rather than by eye. **`npm run check:oklch`** is the perceptual half of the palette gate: three rules in OKLCH for what a luminance ratio cannot see — a state step below the just-noticeable difference, a status colour outside a chroma band, two statuses that differ by neither 15° of hue nor 0.10 of L. Every threshold was measured across all eleven palettes _before_ being set, and the one rule `docs/backlog.md` had asked for did not survive that: "ramps must be monotonic in L" fails eight of the eleven and eight of them are right, because on a light ground the hover fill is deliberately darker. It found two defects on its first run — `one-light`'s press step and `terminal`'s info and success sitting 4.6° apart. **`--gog-control-boundary-color`** splits the edge that _identifies_ a control from `--gog-border-color`, which draws dividers and is deliberately faint: `gog-chip`, `gog-toggle` and `gog-button-toggle` had been reading the decorative one and measured 1.18 to 2.17:1 against the 3:1 SC 1.4.11 requires. Its eleven values are computed by **`npm run suggest:color`**, which walks lightness in OKLCH holding hue and chroma, so a check can now name the value that would pass. Eight focus indicators that were a pale wash at 1.38:1 read the accent. **And the elevation ladder** — `--gog-elevation-0` … `-5` generated from ten knobs, Z doubling 0/1/2/4/8/16, blur at 3Z because the 26 shadow layers the library already shipped had a median ratio of exactly 3.00 against the rule's 2Z. Before it, eleven themes hand-authored 22 shadow values with no relationship to each other, and two gave a modal dialog the elevation of a card. `gog-menu` was the one component whose height _changed_: it aliased `--gog-dialog-shadow`, so a dropdown menu carried a modal's shadow while the four dropdown panels beside it carried a panel's — four steps apart, and the alias is why nobody saw it. Plus `--gog-select-panel-radius`/`--gog-multiselect-panel-radius` and the select's panel interior. `check:contrast` is 3883 pairs.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| 21.13.0 | **released (2026-09-13)** | The collections and entry-points release. **`virtualize` on all four collection components**, each off by default and never switched on at a row count: the three dropdowns share a fixed-pitch window (10 000 options: 21ms against 512ms eager), and `gog-table` needed a second one, because a table row's height cannot be pinned — the window measures rows as they render. **`gog-alert`**, a persistent in-flow message whose `dismissed` means pressed and whose `live` defaults from the severity. **The first secondary entry points**: `@guildofgleks/ui/shared` (internal) and `/table`, `/datepicker`, `/dialog` as thin re-exports, with the root's copies deprecated for 21.14.0 — measured first on a real CLI app, where a lazy route holding the four heavy components produced a 442-byte chunk and left 40 kB in the initial bundle. Plus `check:tokens` rules J and K (K removed five tokens nothing read), `check:glyph-box`, `check:layering`, the toast's severity colours and the button's focus ring.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| 21.14.0 | **released (2026-09-13)** | Phase 2 of the entry points: the table, datepicker and dialog exported only from `@guildofgleks/ui/table`, `/datepicker` and `/dialog`, 25 root exports and three helpers removed, three renamed tokens' old names gone, `GOG_DEPRECATIONS` back to `[]`. The split moved the three units' own code out of an app's initial bundle (101.2 → 88.2 kB for a lazy route holding all four) and not their 27 kB of root dependencies. Also `npm run check:install`, the consumer install check as a script, and the rule for when a release needs it.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| 22.x    | when Angular 22 lands     | the branch split — see `docs/branching-and-support.md`                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                          |

**The lab is caught up through 21.20.0** (2026-12-22); `docs/lab-after-publish.md` holds
21.21.0's section, which cannot start until that version is on npm. Each pass since 21.15.0 re-measured this library's column on the
comparison page (at 21.20.0: 179.5 KB gzipped for the whole library, 102.0 KB for button, select, dialog and
table; **bundle outside the repository, or with `tsconfigRaw: '{}'`** — the root `tsconfig.json` paths
point `@guildofgleks/ui` at `dist/`, and esbuild follows them) (Material 22.3.4 and
PrimeNG 21.1.10 were measured the same day; by the owner's decision PrimeNG is compared on its
**latest version for Angular 21**, not its latest major).
The 21.13.0 pass covered: the three entry points in every page's code samples and in the lab's own
imports; `virtualize` documented on the Select, Multiselect, Autocomplete and Table pages with live
demos, and in the Global Config table; a new Alert page; the FAQ (which said nothing virtualizes,
that the package has one entry point, and that nothing is deprecated — all three false after
21.13.0); the comparison page's counts and a code-splitting section; the token reference, **every
row checked against the installed package's declarations** (four removed or renamed tokens the
checklist had not listed); `theme-starter.css`. **Read the changelog as well as the checklist**:
three 21.13.0 items reached the site only because the changelog was read against it, and the
deprecated-token list rendered single-token renames as prefixes until it was looked at in a
browser.

**Every check is green on `master`, `check:release` included while no version is open** — it
fails again, correctly, once the next changelog heading reads `planned`. `check:theme-starter` compares `theme.css` from the _installed_ package against the
lab's mirror, so a published release makes it fail until the lab regenerates it — expected, not a
regression. Verified 2026-09-13 after the 21.14.0 lab pass.

Regenerating that mirror surfaced something worth keeping: **21.12.0 turned five of its
hand-written shadow literals into dead code.** `--gog-panel-shadow` and friends used to be
literals in theme.css's palette layer, so the generated block did not carry them and the
hand-written head's copies won; they are derived now, the generated block comes later at equal
specificity, and the head's versions silently stopped doing anything. A release can turn a working
override into an inert one, and only a regeneration notices.

**The `since` chip tail is closed, and it was closed by deriving rather than by counting.** The
`app-since` component computes "is this the latest line" from the installed package and was always
right; its markdown twin — the hand-written `<span class="since">` in `public/docs/*.md` — needed
the `--latest` class typed in, went stale every release, and once the stale ones were removed
could not be filled _at all_. `markdown-renderer.ts` now adds the class on the way out, using an
`isLatestVersion` shared with the component, so a `.md` author writes the version and nothing else.
The three raw spans that were left in Angular templates became `<app-since>`. Verified against the
built site: 21.12.0's chips render filled, older ones outlined.

**`docs/feedback-triage.md`'s LAB table is fully closed** (2026-09-02); what is left in that file
is its **21.8.0 section — now two items, not five**: the button's pressed state, its `severity` and
`gog-scroll`'s horizontal wheel all shipped in 21.9.0, leaving input masking (which needs a
written plan first) and the whole-row click. The heading is misnamed either way — 21.8.0 shipped with none of them, so read it as
the next-minor list rather than as a version's payload, the same way a plan's filename with a
version in it becomes a lie.

**Read `docs/backlog.md`'s Defects and Gaps sections before anything new** — the project's own
rule is fixes and polish first. **As of 2026-09-10 the whole geometry-and-colour programme is
closed and gated**: all five laws, L7, D7's overlay caps, D5's elevation ladder, `check:contrast`
at 3883 pairs, `check:oklch`, and `suggest:color` so a failing check can name the value that
would pass. Eleven of the workspace's checks are CI steps.

**What is left of the colour entry is reach, not the gate** — `*-shadow` colours are still
unmeasured (smaller than it was: since the ladder, that is eleven per-theme knob sets rather than
31 tokens), `.gog-btn` is outside the boundary sweep because what identifies a button depends on
its variant, large text is held to 4.5:1 rather than SC 1.4.3's 3:1, and adjacent non-text pairs
have no general rule. Three smaller entries came out of
the geometry work and are decisions rather than bugs — the chip avatar's drift against its icon
(1.27 to 1.56 across five sizes), and four dropdowns on one base carrying two panel-radius answers
and three panel interiors. It had emptied twice on 2026-09-03 — the two entries it
opened with shipped in 21.8.0, and the three filed while building 21.9.0 (nine surfaces with no
press feedback, a disabled dropdown option answering the pointer, a ghost button's hover label
under AA) were all closed in it. Gaps is not empty either; `gog-chip`'s missing `selected` came
off it in 21.9.0, and what leads it now is the unbuilt-component list.

**`themes.md` is done except one scope decision.** Iterations 1, 2, 3, 5 and 6 are ✅, and so is
4b; iteration 4 is partial only because five theme slots across three families are unbuilt, which
is a choice rather than a blocker. The four "partial" verdicts that file carried until 2026-09-02
were all the same thing — a lab-side half that could not land before 21.7.0 was published — and
all four are closed. Its per-iteration "as it finished" sections still open by describing that
blockage; the closing note under iteration 5 says which commit closed which half.

### Cutting a release — why an agent does none of it

**Before the user publishes, a release that changes the package's shape passes
`npm run check:install`** — the packed tarball installed into a clean SSR app outside the repo,
compared against the last published version, built, prerendered and opened in Chrome. The showcase
cannot catch these: it reads `dist/` through a path alias and never touches `node_modules`, the
`exports` map or the tarball.

- **Run it when the version contains any of**: a change to `projects/gleks/ui/package.json`, any
  `ng-package.json` or `tsconfig.lib*.json`; an entry point added, removed or renamed, or code or an
  `InjectionToken` moved between entry points; an export, token or documented stylesheet path
  removed or renamed; an Angular, ng-packagr or TypeScript upgrade, or a changed Angular peer range;
  any change to the `ng add` schematic.
- **Not for** component internals, token values, additive exports, docs or tests.
- **Once per release, at the end** — after the last triggering change and everything else in the
  definition of done. Run it again if another triggering change lands.
- **Tell the user before they publish**: that it passed and what it printed, or that nothing in the
  release triggered it. Record the run in the plan the release came from.
- A new public entry point needs a page in the script's `SMOKE` table, or the check fails.

The detail — what it asserts, what is still manual, how the script was proven — is in
`gleks-ui-library.instructions.md`, _The consumer install check_.

`npm run check:release` fails whenever `projects/gleks/ui/package.json`'s version doesn't match
the changelog's top `[x.y.z]` entry, or that heading still reads `planned` instead of a date.
Bumping the version and dating the heading _are_ cutting the release, which is rule 1's territory:
**the user cuts every release.** Do not "fix" the check by doing either — a clean `check:release`
on a version still being worked on means someone jumped the gun, not that the check is wrong.

Once a release is published: `npm install` at the repo root, then work through
`docs/lab-after-publish.md`'s section for that version. That file is a live checklist; delete
each entry as it lands. It emptied on 2026-09-05 with 21.10.0 documented and its section deleted,
which is the state it is supposed to return to after each release — **and it is full again,
because 21.11.0 is built and its lab side cannot start until that version is on npm.** Two of
21.10.0's lab-side items were never in it, because the checklist predates the work that created
them: the token reference is hand-maintained and says so, and a component whose _look_ changes
needs its own page's prose read, not just its API table. The
bundle-bench re-measurement that was the last item is done (all three libraries re-measured, not
just this one); its history lives in `projects/gleks-ui-lab/public/docs/compare-full.md` rather
than as a checklist entry.

**A future plan's filename carries no version** — `panel-card.md` and `ripple.md`
were both named for a release that shipped without them, which is what that always becomes. A
_completed_ plan keeps its version, because there it is a fact. Each future plan states its target
in its own first paragraph, where it can be changed.

**`docs/next-session.md` is the handoff from the last session, when there is one.** It says where
to start and why, never what the durable lists already say, and it is deleted once its contents
are done or moved.

## What to work on

**`docs/lab-component-pages.md` is done (2026-10-04)** — every component page in the lab has one
shape, set by the owner as the priority on 2026-10-03. It is a record now; the rules it produced
live in `gleks-ui-lab.instructions.md`. Work comes off the backlog below again.

**`docs/backlog.md` is the live list** — everything known to be worth doing and not yet done, in
one file. Read it before proposing anything. It replaced two separate backlog sections buried in
completed plan documents, one of which had been carrying an item that shipped two minors earlier
without anyone noticing.

**The order it comes off the list is fixed: fixes and polish of what already ships, before
anything new.** A defect is something a consumer is hitting today; an unbuilt component is only
an absence. **As of 2026-09-02 the defects section holds one entry and the Gaps section opens
with another**, both found by doing lab work rather than by looking for them, and both wanting a
library session: `shared/config.ts`'s `GogGlobalConfig` JSDoc names too few components on four of
its keys (JSDoc-only, no behaviour change), and `gog-button` exposes `ariaLabel` and no other ARIA
input, so a toggle or disclosure button silently ships without a state assistive tech can read.

The section was empty before that, and how it got empty is the part worth keeping: three defects
found while planning 21.7.0 (a `var(--gog-…)` with no fallback naming a property nothing declares,
which silently drops the whole declaration) were fixed and closed the same day, as iteration 0 of
`docs/token-prefix-removal.md`, ahead of the removal itself — the removal's mechanical rule would
otherwise have copied one of them forward verbatim. That iteration also added a permanent check
for the family (`check-tokens.mjs` rule F), so the next instance fails a build instead of waiting
a month, and see `docs/backlog.md` for the fourth, related defect it was found alongside.

A plan is not a backlog item — it is a decision already taken about how something gets built.
Update the status table in whichever you are working from, as you go.

- `docs/component-geometry.md` — **the ruleset for computed geometry, and the record of the sweep
  that applied it**, built into 21.11.0. It extends `styling.instructions.md`'s five laws with
  seven more and rules on each. **Read its status table first, then Part 2's decisions** — the
  prose around them was written before the work and several verdicts moved:

  - **All five laws are gated** by `npm run check:geometry`, a CI step, as of 2026-09-09 — laws
    1, 2, 3, 4 and 5, plus **L7** (icon centring, via a second script over the registry's path
    data) and D7 (the four overlay caps that cap themselves against the viewport, via a third).
  - **Two adopted laws reversed on contact with the evidence, and that is the file's main
    lesson.** L7 was planned against the ink's centre of mass and is enforced on its extent
    instead; L6 (optical area) was _decided_ at D2 and closed as having no instance in this
    component set. Both sections carry the measurements rather than the original argument.
  - **Nothing in it is open any more.** D5, the last one, was taken on 2026-09-10 as 21.12.0's
    elevation ladder; D0 closed as a record rather than a decision (the geometry work shipped as
    one minor and the shadow family was not in it, which is the split D0's own text offered as
    the alternative), and D4, D7 and D8 closed as the rules they became. **Read the status table
    in Part 2 over the prose** — two "Still open: D5" lines survived the close by a day, which is
    the failure mode this document keeps producing.

- `docs/feedback-triage.md` — **30 items from a hands-on pass over the published 21.6.1**, sorted
  by which release can carry each and why, with four of the reported symptoms traced to a
  different cause than the report assumed. Read it before picking up any of that feedback. **Its
  21.7.1 and LAB tables are closed** (2026-08-29 and 2026-09-02); the live part is its **21.8.0
  section** — `gog-button` severity, `gog-button` pressed state, input masking, horizontal wheel
  handling in `gog-scroll`, whole-row click on `gog-table`. Each is new public API and the file
  says why each needs a decision before code; the mask needs a written plan first. Its closing
  section, "the theme running under all of it", argues that four of those are one observation —
  the library's feedback story is opt-in and degrades to nothing rather than to something — and
  is the better starting point than the table. `docs/release-21.7.0.md` is gone: 21.7.0 shipped
  on 2026-08-29 and a close-out checklist that outlives its release is the trap
  `lab-after-publish.md` warns about.

- `docs/token-prefix-removal.md` — **the plan for 21.7.0's mandatory payload**, in six iterations
  with a status table. It began as a pure per-file checklist on the view that a mechanical removal
  leaves no decision to make; the survey that produced the list disproved that, so it is now a plan.
  It still carries the checklist — every file with a `--gog-btn-*`/`--gog-ms-*`/`--gog-confirm-*`
  reference, what kind of change each needs, and the 12 live overrides in `ui-showcase` that must
  migrate in the same release or go dead silently — plus the three things that are decisions:
  **iteration 0**, three dead-token-reference defects the removal would otherwise carry forward
  (`docs/backlog.md`); **iteration 2**, the ratchet that does not cover CSS; **iteration 3**, two
  generators that have never emitted an empty list. It also records why `docs/themes.md` should
  _not_ ride along despite naming the same version.
- `docs/themes.md` — presets become full visual identities (radii, borders, casing, tracking)
  instead of palettes, then a catalogue across eras. **The library-side work across all five
  iterations is done, 2026-08-29** — iteration 1 built the character layer (4 new foundation
  tokens, 40 component tokens converted, `check-tokens.mjs` rule G to catch future drift by
  value, not just category); iteration 2 built `npm run check:contrast` and corrected one of the
  plan's own pairs along the way (`--gog-border-color` is decorative in this library, not the
  WCAG-1.4.11 boundary token — `--gog-accent-dim` is); iteration 3 shipped `material.css`/
  `primeng.css` as real presets, fixing a six-component casing inconsistency the lab's
  hand-authored originals had missed; iteration 4 shipped `ledger` (one theme of six, scoped
  down deliberately — renamed from the plan's own working name `classic` once that turned out to
  collide with `ui-showcase`'s existing "Classic" label for `data-theme="light"`); iteration 5
  amended `styling.instructions.md`'s theming rule to name the character layer. **Iterations 2
  through 5 each carried a `gleks-ui-lab` half — compare-page entries, the theme generator, the
  Theming page, `theme-starter.css` — that could not land before 21.7.0 was published. All of it
  landed between 2026-08-31 and 2026-09-02, and the plan's status table now reads ✅ for 1, 2, 3,
  5, 6 and 4b.** Only iteration 4 is still partial, and not for that reason: five theme slots
  across three families are unbuilt, which is a scope decision. Real WCAG findings (three themes'
  muted text, three themes' button label text) were filed in `docs/backlog.md` rather than
  silently fixed, per the plan's own instruction that finding and fixing colour are separate
  decisions — all nine are now fixed and `check:contrast` is a CI step. **Read the plan's status
  table over its per-iteration prose**: the _"as it finished"_ sections were written while the lab
  work was still blocked and still open by describing that blockage, with a dated closing note
  under iteration 5 saying which commit closed which half. They remain the place to go for the
  full audit tables, numbers and verification record — not duplicated here.
- `docs/panel-card.md` — **built 2026-08-23 into 21.6.1, finished 2026-08-26**: `gog-card` and
  `gog-panel`, all four iterations done. Read its _Iteration 1, as resolved_ section rather than the
  sketch above it: two of the answers came out differently from the plan. There is no `interactive`
  input — a card becomes interactive by containing a `gogCardLink`, a directive on the consumer's
  own `<a>`, for the same reason `[gogButton]` is one — and the `--gog-panel-*` collision resolved
  by the component _adopting_ the foundation surface tier rather than either side renaming.
  **Iteration 4 (the showcase's own `.card` goes away) is done**: all 40 pages converted and the
  class retired. Its _as it finished_ section carries the verdict the iteration existed for —
  the swap stayed mechanical across every page, no wrapper `<div>` and no `::ng-deep` ever needed —
  plus the two things the plan did not anticipate, both worth reading before any similar bulk job.
- `docs/showcase-card-to-panel.md` — **the record of that iteration 4, now complete**. Kept for two
  findings that outlive it. **The first count was wrong in an instructive way:** it used
  `grep -c 'class="card"'`, an exact substring match, so every block pairing `card` with a
  page-local class was invisible — two whole pages were missing from the checklist. Count class
  _tokens_, split on whitespace. **And the last block was not a panel:** `benchmark-index-page`'s
  tiles were `<a class="card …" routerLink>`, and a panel is never a link, so they became a
  `gog-card` with a `gogCardLink` — the one block in 250 that resisted `gog-panel` turned out to be
  exactly what `gog-card` was built for. The nine-step recipe and symptom→cause→fix table are still
  there if a comparable conversion ever comes up. **One page per commit**, for the reason
  `lab-stackblitz-plan.md` records.
- `docs/ripple.md` — **built 2026-08-23 into 21.6.1, all four iterations**: `[gogRipple]` for
  markup a consumer owns, plus the ripple wired into nine of the library's own components and one
  app-wide switch, `GOG_CONFIG.ripple.enabled`, **off by default**. Three of its findings matter to
  anyone touching this code: the self-clipping layer _is_ how the directive renders anything (which
  is what keeps `gogBadge`, deliberately overflowing its host, from being clipped); the engine
  lives in `GogRippleController` rather than in the directive, because
  `[gogButton]`/`gogMenuItem`/`gogCollapsibleTrigger` cannot reach it through `hostDirectives`; and
  a disabled ripple attaches no listeners and adds no class, which is the whole argument for a
  config key over a `--gog-ripple-opacity: 0` token. Two surfaces are deliberately left out with
  reasons recorded — `gog-table` rows and `gogCardLink`. **Verification trap, not a bug:** a
  background Chrome tab pauses CSS animations, so a scripted press produces a node that never
  animates.
- `docs/hardening-21.5.0.md` — **completed 2026-08-20**, all seven iterations: coverage measurement
  with a CI gate, the token-prefix rename (`--gog-btn-*`/`--gog-ms-*`/`--gog-confirm-*` spelled
  out, old spellings alive until 21.7.0), every removal 21.5.0 owed plus a ratchet that fails the
  build on an overdue tag, RTL support, test depth (917 → 1000 tests), `gog-menu`, and
  `GOG_DEPRECATIONS`. **History, not a to-do list** — read it to find out why something is the way
  it is. Kept for its per-iteration outcomes and for the write-ups of everything its backlog
  produced, several of which record a hypothesis that measurement disproved.
- `docs/consumer-dx-plan.md` — completed: the package as a consumer meets it (onboarding,
  accessibility defaults, native attributes, packaging, icon registry, table outputs/lazy/
  selection, link-flavoured button). Kept for its per-iteration outcomes; its backlog moved to
  `docs/backlog.md`.
- `docs/refactor-21.3.0.md` — the completed 21.3.0 pre-public cleanup (architecture, token
  contract, API consistency). Kept as the record of why those decisions were made.
- `docs/iteration-8-plan.md` and `docs/iteration-9-plan.md` — both **completed for 21.3.0** and
  every row of their status tables is ✅. Iteration 8 is field chrome (icon insets, clear-button
  placement, float-label reserve), measured in a browser at `size="md"`; iteration 9 is the eight
  components added at once, with the shape chosen for each and the alternative that was rejected.
  Listed here because they were listed nowhere: a reader who found them had no way to tell they
  were finished.

`docs/branching-and-support.md` records the branch-per-Angular-major model that takes effect
when Angular 22 lands: `master` (new major) vs `v21` (fixes only), which changes go where, the
npm dist-tag mechanics, and what must ship _before_ the split. Decided, not yet in effect.

`docs/lab-versioning.md` covers how the lab communicates version-to-version change, in four
layers. **Layers 1 (version badge), 2 (the `general/releases` page, which renders the
`CHANGELOG.md` shipped inside the installed package) and 3 (`since` chips on new API) are
implemented**; layer 4 (generated deprecation badges) is deliberately deferred to
`hardening-21.5.0.md` iteration 3, which needs the same generator. The file also records the
major-version branch/subdomain approach, which is still only a recommendation.

`docs/lab-component-pages.md` is **the plan for every component page's shape** — the running
state of that refactor, with the decisions (two tabs, HTML and TS; the TS tab pure TypeScript; demo
layout owned by `<app-demo>`; one page outline; one API table), the traps already paid for, and a
per-page status table. Read it first if you are continuing the work, and tick pages as they land.
`docs/lab-appearance-baseline.md` is its mechanical check — one line per page recording preview
geometry and text, so a converted page can be diffed against its own before-picture instead of
eyeballed.

`docs/lab-stackblitz-plan.md` is the post-mortem of the reverted StackBlitz refactor
(`b6dc543`, undone by `fca14ba`) and the plan that replaces it. **Read it before touching the
lab's examples in bulk.** Its two load-bearing conclusions: extraction and StackBlitz are separate
projects and must not share a commit, and no commit converts more than one component page. It also
records the reason extraction is still worth doing — the source panels are hand-typed copies of
the rendered demo, and one of them had already drifted.

`docs/lab-seo.md` covers the docs site's search-engine setup: per-page titles/descriptions
(`seo-data.ts` + `SeoService`), canonicals, `noindex` on the router's catch-all routes, the
generated `sitemap.xml`, and the SSR host allow-list in `server.ts` — **without which the site
serves an empty client-side shell to crawlers**, which is how it was deployed until 2026-08-15.
It also lists what only the site owner can do (Search Console, links).

`docs/lab-after-publish.md` is the deferred backlog for `gleks-ui-lab`. Because the lab tracks
the **published** package, library work never updates it in the same session — anything the lab
will need to say (or currently says wrongly) is recorded there instead, grouped by the release
that unblocks it. Add to it whenever a library change would otherwise tempt you to edit the lab.
