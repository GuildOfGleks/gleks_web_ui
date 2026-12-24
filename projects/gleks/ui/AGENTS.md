# @guildofgleks/ui — AI agent guide

This file is for an AI coding agent (Claude, Copilot, Cursor, etc.) helping a developer build
an app that **consumes** the published `@guildofgleks/ui` npm package. It is not about
authoring the library — if you are working inside the `gleks_web_ui` monorepo itself, read
`.github/instructions/*.md` instead.

Everything below reflects the library's actual source as of **`21.23.2`** — the version of the
package this file shipped in; `CHANGELOG.md` says what each version added. 21.7.0 removed the three
abbreviated token prefixes and 21.5.0 removed a batch of deprecated API — see **Removed in 21.7.0**
and **Removed in 21.5.0** near the end of this file, which exist so code written against an older
version can be migrated — and `CHANGELOG.md` has the rest. `README.md` covers the same ground at a
higher level — install, setup, theming, global configuration — and is accurate; this file goes
further, into per-component input tables, and is the one to trust for exact names, types and
defaults.

> **Maintainers:** this file ships inside the npm package and is the API reference an agent reads
> while writing code against it, so a stale table here becomes wrong code in someone else's app —
> silently, unless it is a missing name. **Any change to an input, output, slot, type, service
> method or default updates this file in the same change**, and moves the version marker in the
> paragraph above to the version being worked on. Two checks hold the floor: `check:agents-api`
> fails on a public input, model or output named nowhere here, and `check:release` on a marker
> that is not the version being published. Neither can tell a wrong description from a right one.
> See `.github/instructions/gleks-ui-library.instructions.md`, definition of done, step 10.

## Quick facts

- Angular **21 and 22** (`peerDependencies` accept `^21.2.0 || ^22.0.0` for `@angular/core`,
  `@angular/common`, `@angular/forms`, `@angular/platform-browser`). No support for older
  Angular.
- No Angular CDK, no Material. Only runtime dependency is `tslib`.
- Every component is **standalone**, `ChangeDetectionStrategy.OnPush`, and built with signals —
  `input()` / `output()` / `model()`, never `@Input()`/`@Output()` decorators, never `ngClass`/
  `ngStyle`.
- **Reactive Forms only.** Every form control implements `ControlValueAccessor` and is built
  and tested against `[formControl]` / `formControlName`. The library never imports
  `FormsModule` and `[(ngModel)]` is untested — don't suggest it.
- Theming is 100% CSS custom properties (`--gog-*`) — no Sass config, no JS theme objects, no
  build step to restyle anything.
- Tree-shakeable: `"sideEffects": false` and every component is a separate standalone import, so
  importing `GogButtonComponent` alone does not pull in the rest of the library — measured on the real
  CLI, a button costs about 10 kB gzip over an empty app and all 31 components about 75 kB.
  **It code-splits by route** (since 21.20.0): a component used only behind a lazy route ships in
  that route's chunk, whether it was imported from the root or from its own entry point.
- **Every component has its own entry point** — `@guildofgleks/ui/<name>`, named after the
  component's folder: `/button`, `/select`, `/toast`, `/avatar` (with `gog-avatar-group`), `/tabs`
  (with `gog-tab`), and so on. App-wide pieces have theirs: `/config` (`provideGogConfig`,
  `GOG_CONFIG`, `GogSize` and the other shared types), `/icon` (also `provideGogIcons` and the icon
  registry), `/icons` (`ICON_DEFS`, every built-in glyph, see
  [`gog-icon`](#gog-icon)), `/toast` (also `ToastService`), `/theme` (`ThemeService`), `/date` (the date helpers),
  `/dropdown` (the dropdown base classes), `/tokens` (`GOG_TOKEN_GROUPS`), `/ripple`, `/mask`
  (`gogMask` and `formatMask`). **The root
  re-exports all of them**, so `import { GogButtonComponent } from '@guildofgleks/ui'` and
  `from '@guildofgleks/ui/button'` are the same class; either is fine, and neither is deprecated.
- **Every class is prefixed `Gog`**, components included: `GogButtonComponent`,
  `GogTableComponent`, `GogSelectComponent` (since 21.21.0), as directives, types and tokens
  already were. The unprefixed names that came before (`ButtonComponent`, `TableComponent`, …)
  still import and still work — each is the same class under a second name — but are `@deprecated`
  and go in 22.0.0. Write the `Gog` names in new code; `GOG_DEPRECATIONS` lists all 46 old ones.
- `@guildofgleks/ui/shared` and `/shared/date`, `/shared/dropdown`, `/shared/glyphs`, `/shared/tree`,
  `/shared/virtual` also resolve — they are the package's internal entry points, shared so that `GOG_CONFIG` exists once.
  They are not an API to build an app on.
- SSR-safe: anything touching `window`/`document` is guarded with `isPlatformBrowser`/
  `afterNextRender`.

## Install & setup

```bash
npm install @guildofgleks/ui
# or
yarn add @guildofgleks/ui
# or — installs it and adds the stylesheet below to angular.json automatically
ng add @guildofgleks/ui
```

Add the baseline stylesheet once — it carries every token the components read plus their
utility classes, so without it components render unstyled:

```jsonc
// angular.json → projects.<app>.architect.build.options
"styles": [
  "node_modules/@guildofgleks/ui/styles/index.css",
  "src/styles.scss", // your own styles, after the baseline so they win
],
```

**An app on PrimeNG**: `ng g @guildofgleks/ui:migrate-primeng` rewrites its components in templates and the
`imports` beside them. Options: `--path` (a folder), `--components` (rules, comma-separated), `--report`
(default `gog-migration-report.md`), `--dry-run`. Both libraries can run in one app. Then work through
every `TODO(gog-migrate)` in the templates and the report, and build: a template reference to a converted
component (`table.filterGlobal()`) no longer compiles. **`PRIMENG.md`, beside this file, maps every PrimeNG
component, `.p-*` rule and `--p-*` variable** and has recipes for what has no counterpart.

`MessageService`, `ConfirmationService` and `DialogService` move to `@guildofgleks/ui/primeng-compat` in
a run over the whole app (no `--path`, and no `--components` or one with `service`). That entry point has
PrimeNG's names and signatures over this library: `MessageService`, `ToastMessageOptions`,
`ConfirmationService`, `Confirmation`, `ConfirmEventType`, `DialogService`, `DynamicDialogRef`,
`DynamicDialogConfig`. **Do not use it in new code**: use `ToastService`, `ConfirmService` and `DialogService`
from `@guildofgleks/ui/dialog`. What differs from PrimeNG:

- The root component has one `<gog-toast-container />` and one `<gog-dynamic-dialog />`; there is no
  `<p-toast>`, `<p-confirmDialog>` or `<p-confirmPopup>`, and `key` picks no container (`clear(key)` works).
- `confirm({ target })` always asks beside the target. Leave `target` out for a dialog.
- `reject` gets `ConfirmEventType.REJECT` for a dismissal too. `acceptVisible` and `rejectVisible` do nothing.
- `icon` is a `GogIconName`. HTML in `message` is shown as text.
- `ref.onClose` emits a microtask after `close()`. `footer`, `templates` and `position` do nothing
  and warn in dev mode.

Import components where you use them — every one is standalone:

```ts
import { Component } from '@angular/core';
import { GogButtonComponent, GogSelectComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogSelectComponent],
  template: `
    <gog-select label="Region" [options]="regions" [(value)]="region" />
    <gog-button (gogClick)="save()">Save</gog-button>
  `,
})
export class ExampleComponent {}
```

## Core conventions (read once, applies everywhere)

These hold for essentially every component in the library. Knowing them means you can guess a
new component's API correctly instead of guessing wrong and hallucinating an input that doesn't
exist.

- **Selector prefix `gog-`** for components (`gog-button`, `gog-select`, …), attribute selectors
  for directives (`gogTooltip`, `[gogBadge]`).
- **Outputs are prefixed `gog`** so they never collide with native DOM events —
  `gogClick`, `gogToggle`, `gogSearch`, `gogTabChange`, `gogRemove`, `gogScroll`, `gogLoadMore`,
  `gogDateSelect`. **Inputs keep their natural name** (`variant`, `size`, `disabled`).
- **Two-way binding via `model()`.** Wherever a component holds a value the consumer drives, it's
  a `model()` input — bind with `[(value)]="signal"` / `[(checked)]="signal"` /
  `[(open)]="signal"` etc., or split into `[value]` + `(valueChange)`.
- **Every input has a zero-config default.** Nothing requires configuration to render something
  reasonable.
- **`size` is `GogSize = 'xsm' | 'sm' | 'md' | 'lg' | 'slg'`**, shared by every sized component.
  **Do not write `'slg'`**: deprecated since 21.21.0, removed in 22.0.0, use `'lg'`.
  Default is `'md'` almost everywhere — exceptions: `gog-accordion` and `gog-table` default to
  `'lg'` (their `size` means row/section density, not form-control size), `gog-paginator`
  defaults to `'sm'`.
- **`variant` is `GogVariant = 'primary' | 'secondary' | 'outline' | 'ghost'`** on `gog-button`.
  Status-colored components use a different one: `gog-tag` takes
  `GogTagVariant = 'success' | 'danger' | 'warning' | 'info'`, and `gog-badge` and `[gogBadge]` take
  those four and `'neutral'` (`GogBadgeVariant`) — don't confuse the two.
- **`errorDisplay: GogErrorDisplay = 'auto' | 'manual'`** (default `'manual'`) on every control
  that shows a validation message (inputfield, textarea, select, multiselect, autocomplete,
  radio-group, slider, datepicker). `'manual'`: the field shows `errorMessage` whenever it's
  non-empty — you own the timing (`errorMessage="control.invalid && control.touched ? 'Required' : ''"`).
  `'auto'`: shown once the attached `[formControl]`/`formControlName` is touched _and_ invalid —
  you only supply the message text. `'auto'` silently behaves like `'manual'` if there's no real
  form control attached.
- **`inputId` is optional everywhere.** Every form control renders a real `id` — its own if you
  pass one, a generated one otherwise — so the `<label for>` and the error message's
  `aria-describedby` are always wired up. Pass `inputId` only when something outside the
  component needs to reference the field by a known id; never pass one just to get a label.
- **User-visible chrome strings come from `GOG_CONFIG.labels`**, not from an input per string —
  "Clear", "Close dialog", "Go to page 4" and the rest. Per-instance label inputs exist where a
  single control realistically differs and win over the config. See
  [`labels`](#labels--translating-the-library).
- **`floatLabel: GogFloatLabelVariant = 'none' | 'in' | 'on' | 'over'`** (default `'none'`) on
  the six field controls: inputfield, textarea, select, multiselect, autocomplete, datepicker.
  `'in'` floats up but stays inside the border, `'on'` floats to sit centered on the top border
  line, `'over'` floats fully above the field. Only `'in'` makes the field taller. Pair with `floatLabelShowPlaceholder` (default
  `false`) to reveal the field's own `placeholder` once the label has floated clear. It is the
  whole of a PrimeNG `p-floatlabel`: there is no wrapper element, and an input group — a
  `gog-inputfield` with `gogInputAddonStart`/`gogInputAddonEnd` — floats its label the same way,
  starting after the start addon.
- **`clearable`** (default varies) on inputfield, textarea, select, multiselect, autocomplete,
  datepicker — shows a clear (×) button once the field has content. Off by default everywhere
  except `gog-multiselect`, which had one before the input existed.
- **Generic option accessors, not a fixed DTO.** Any collection-driven control (`gog-select`,
  `gog-multiselect`, `gog-autocomplete`, `gog-button-toggle-group`, and `gog-radio-group` since
  21.19.0) takes **your own object shape** through `optionLabel` / `optionValue` /
  `optionDisabled` — each is a property path (`'name'`, dot-paths like `'profile.title'` work)
  **or** a function `(option: T) => TResult`. Defaults are `'name'` / `'id'` / `'disabled'`
  (`gog-radio-group`'s are `'label'` / `'id'` / `'disabled'`, the shape it used to require). Set
  `[optionValue]="null"` to emit **the option object itself** instead of a plucked id — the
  control then round-trips your own object with no lookup table needed:
  ```html
  <gog-select [options]="members" [optionLabel]="nameOf" [optionValue]="null" [(value)]="member" />
  ```
  **Plain strings and numbers are options too** (since 21.21.0, `gog-picklist` included): `[options]="['Kyiv', 'Lviv']"`
  needs no accessors, and the value is the string. A property path is ignored for a plain option; a function is
  called with it, `[optionLabel]="translate"`.
- **Global defaults via `GOG_CONFIG` / `provideGogConfig(...)`** — see its own section below.
  Precedence is always: the instance's own input (if set) → `GOG_CONFIG` → the component's
  built-in default.
- **Don't bind both a `model()` and a form directive on the same instance.** Every CVA control
  (checkbox, toggle, radio-group, inputfield, numberfield, otp, picklist, textarea, select, multiselect, autocomplete,
  slider, datepicker) exposes its value as both a two-way `model()` (`[(checked)]`, `[(value)]`)
  and, separately, `ControlValueAccessor` for `[formControl]`/`formControlName`. Pick one per
  instance — wiring both gives the value two competing sources of truth.
- **The custom-content slot pattern.** Wherever a component needs custom markup for a specific
  part of itself, it's an attribute directive read with `contentChild()`, given a **typed**
  context via `let-` variables — never a plain `TemplateRef` input, never a string-keyed lookup.
  Recognize the shape:

  ```html
  <gog-accordion [items]="items">
    <ng-template gogAccordionHeader let-item let-open="open">{{ item.title }}</ng-template>
  </gog-accordion>
  ```

  See the per-component tables below for which slot directives exist on which component.

  **Four slots hand over the consumer's own object, and need a type token to check it**:
  `gogDropdownOption`, `gogPicklistOption`, `gogButtonToggleOption` and `gogColumnBody`. A template gives the compiler
  nothing to infer the option or row type from, so unbound their `let-` variable is `unknown` and
  the first property read fails with `TS2571`. Bind the same array the component renders to the
  directive's `…TypeOf` input — it is never read at runtime — instead of writing `$any`:

  ```html
  <ng-template gogDropdownOption [gogDropdownOptionTypeOf]="users" let-user
    >{{ user.email }}</ng-template
  >
  <ng-template gogColumnBody [gogColumnBodyTypeOf]="rows" let-row>{{ row.owner.name }}</ng-template>
  ```

  The context's other fields (`label`, `selected`, `index`, …) are typed without it.

- **Every boolean input takes the attribute form.** `<gog-checkbox disabled>`,
  `<gog-select clearable>` and `<gog-column sortable>` are all `true`; the string `"false"` is
  `false`. An input that falls back to `GOG_CONFIG` when unset (`clearable`, `ripple`,
  `appendToBody`, …) stays unset without the attribute, so the config still applies. Two kinds are
  the exception, on purpose: **models** (`checked`, `open`), which Angular does not let transform,
  and **tri-state inputs** where `null` means "no attribute" (`ariaPressed`, `ariaExpanded`,
  `gog-chip`'s `selected`, `spellcheck`) — bind those with `[x]="…"`.
- **Legacy `TemplateRef` inputs and string-keyed lookups still exist on a few components and
  still work, but are `@deprecated` — do not use them in new code.** See
  [Deprecated patterns — do not use in new code](#deprecated-patterns--do-not-use-in-new-code).
- **Accessibility is built in**, not optional: keyboard navigation (roving tabindex, arrow keys,
  Home/End), ARIA roles/states, `:focus-visible` styling, `prefers-reduced-motion` handling, and
  WCAG AA contrast are already implemented — you don't need to add any of this yourself, just
  supply `ariaLabel`/`label` inputs where a component has no visible text of its own (icon-only
  buttons, `gog-progressbar`, `gog-scroll`).
- **`aria-label` on the host tag does nothing.** Several components (`gog-button` chief among
  them) render their real interactive element (a `<button>`) _inside_ the component's own host
  tag. An `aria-label` attribute placed directly on `<gog-button>` in a template lands on the
  custom element wrapper, not on the inner `<button>`, so assistive tech never sees it — always
  use the component's own `ariaLabel` input instead.
- **Four components need a name only you can give, and warn in dev mode without one.**
  `gog-progressbar` (what it measures), `gog-tabs` (what the tabs switch between), `gog-scroll`
  while its content overflows and it becomes a scrolling region, and `gog-table`, whose `ariaLabel`
  names the table and that region. The library cannot invent these — "Loading" on a bar measuring
  an upload is worse than nothing — so an unnamed one logs one `console.warn` per component per
  page, in dev mode only. Pass `ariaLabel` (or, on `gog-progressbar`, `aria-labelledby` on the host).

## Theming

Full model is in `README.md`'s Theming section; short version:

- Every visual value (color, spacing, radius, shadow, duration) is a `--gog-*` CSS custom
  property, layered **foundation** (`--gog-accent-color`, `--gog-space-md`, …, restyles
  everything) → **component** (`--gog-button-primary-bg`, …, one block per component, named after
  the component's own element) → **instance** (`--gog-button-bg`, …, deliberately undeclared
  escape hatch for one element).
- **`--gog-control-boundary-color` is the edge that identifies a control** (since 21.12.0), and
  it is not `--gog-border-color`, which is the decorative hairline for dividers, table rules and
  panel outlines. `gog-chip`, `gog-toggle` and `gog-button-toggle` read it. A theme sets both.
- **Shadows are an elevation ladder** (since 21.12.0): `--gog-elevation-0` … `-5`, Z doubling
  0/1/2/4/8/16. Step 1 is a thumb riding on a control, 2 an `elevated` card or panel, 3 anything
  anchored to a control (dropdown panel, tooltip, menu), 4 a toast, 5 a modal dialog. The steps are
  generated from ten per-theme knobs (`--gog-elevation-ink`, the two alphas, `-contact-blur`, the
  three per-Z multipliers `-key-x`/`-key-y`/`-key-blur` that carry the style, `-ring-width`, and
  the two `-highlight-*`). **A theme declares all ten or none** — they inherit, so a partial set
  borrows the enclosing theme's weight. `--gog-panel-shadow`, `--gog-dialog-shadow`,
  `--gog-toast-shadow`, `--gog-menu-shadow`, `--gog-toggle-thumb-shadow` and the `*-elevated-shadow`
  pair are still the names to override for one surface; their default is now a step. Never
  hand-write a shadow in a theme block — `npm run check:elevation` fails on it.
- **`--gog-field-label-*` sets the label above every form control at once** (since 21.15.0):
  `-color`, `-font-family`, `-font-size`, `-font-weight`, `-line-height`, `-letter-spacing`,
  `-text-transform`. Inputfield, textarea, select, multiselect, autocomplete, datepicker, slider
  and radio-group alias it through their own `--gog-<block>-label-*`, which still restyle one
  component. A theme that wants muted or sentence-case field labels sets the shared family —
  listing the eight per-component tokens is how two of them used to be missed.
- **Foundation includes a small character layer** (since 21.7.0, `docs/themes.md` iteration 1):
  `--gog-radius` (corner rounding), `--gog-control-border-*`/`--gog-panel-border-*`/`--gog-border-*`
  (border weight — form fields, raised surfaces, everything smaller and inline, respectively),
  `--gog-text-transform`/`--gog-letter-spacing` (emphasis casing/tracking). Component tokens in
  the categories these cover derive from them by default; setting one in a `[data-theme]` block
  restyles every component that reads it, with nothing to re-list per component.
- **The type scale is `--gog-text-xs | sm | md | lg | slg | xl | 2xl | 3xl`.** `slg` (1.25rem)
  fills the gap between `lg` and `xl` and is named for the control size that needed it. Every
  component font size that is one of these reads the token, so retuning the scale retunes the
  library; the handful that do not are off-scale on purpose (an 11px chip, the accordion
  chevron's px ramp, the toggle's own micro-ramp).

- **Weight is `--gog-font-weight-medium | semibold | bold | heavy`** (500/600/700/900). Every
  component weight reads one of them, so a lighter or heavier house style is four declarations.

- **`--gog-z-base` moves the whole stacking order.** Badge `+1`; dropdowns, menus and popovers
  `+300`; tooltip `+400`; dialogs from `+1000` (`--gog-dialog-z`, one step up per dialog opened,
  and `+10`/`+20` for the dropdowns and tooltips inside one); the blocking spinner overlay `+8000`;
  the toast stack `+9999` (`--gog-toast-z-index`). Set the base to lift the library above your
  own chrome, or another component library's overlays, without disturbing its internal order —
  beside PrimeNG, whose layers start at 1000–1100 and climb as overlays open, `--gog-z-base: 2000`
  on `:root` keeps every gog layer above them. Since 21.21.0 the dialogs and the toast stack
  follow the base too; before, they sat at a fixed 1000 and 9999, under a raised dropdown layer.

- **`--gog-density` is the character layer for spacing** (since 21.7.0, `docs/themes.md`
  iteration 6). It multiplies the ten-step scale `--gog-space-4` … `--gog-space-48`, named
  for their pixel value at density 1, and every padding and gap in the library derives from a
  step. `--gog-density: 0.9` in a `[data-theme]` block makes the whole library tighter; nothing
  else needs to be named. `--gog-space-xs|sm|md|lg|2xl` are aliases for steps 4/8/16/24/48 and
  still work. **Every step is a multiple of 4** (since 21.11.0): the five 2px-granular steps came
  out once the last of their 102 readers moved, so "on the grid" is a fact about the scale rather
  than a habit. Three lengths stay off it on purpose and say so in their own comments — a toggle
  thumb's inset, a scrollbar thumb's, and the resize grip's hairline gap — because a length inside
  a single painted mark defines that mark's shape rather than spacing two things apart.
  Icon offsets, dropdown panel gaps, error-line offsets and the badge's overhang
  follow density; the glyph box, the focus-ring offset, the float-label reserve and the
  scrollbar/toggle thumb insets deliberately do not — those are legibility or geometry fitted to
  a fixed-width track, not spacing. Since 21.9.0 the split is enforced rather than trusted:
  `check-tokens` rule H fails the build on a length token that restates a scale step's value as
  a bare literal, with the three exceptions named in the script.
- **Component prefixes are spelled out** since 21.5.0: `--gog-button-*`, `--gog-multiselect-*`,
  `--gog-confirmation-dialog-*`. The abbreviated `--gog-btn-*`, `--gog-ms-*` and `--gog-confirm-*`
  were removed in 21.7.0 — if you're reading a codebase or an example that still uses one, rename
  it; it no longer resolves. The exception is `--gog-input-*`, which is not an abbreviation: it is
  the shared text-field block that `gog-inputfield` and `gog-textarea` both render, and it keeps
  that name.
- **The package does not need the app's `box-sizing` reset** (since 21.6.0): `utilities.css`
  sets `border-box` on every element carrying a `gog-*` class, including the ones the library
  puts on a consumer's own element. Do not add a reset "so the components line up" — they
  already do, and a `* { box-sizing: content-box }` in an app is the only thing that undoes it.
- Theme switch is a `data-theme` attribute, usually on `<html>`, toggled through the
  `ThemeService` (`inject(ThemeService).setTheme('dark')` / `.toggleTheme()` / `.theme` signal).
  Ships `light` and `dark`, plus ten importable presets at
  `@guildofgleks/ui/styles/presets/<name>.css`. **All ten set palette and character** (since
  21.7.0 — before it, three were palette-only, which made them recoloured defaults):

  | Preset                 | Radius | Density | Identity                                         |
  | ---------------------- | ------ | ------- | ------------------------------------------------ |
  | `slate`                | 12px   | 1.05    | soft modern — hairline borders, roomy            |
  | `one-dark`/`one-light` | 4px    | 0.9     | editor chrome; identical character, two tones    |
  | `material`             | 4px    | 1.1     | Material Design 3, pill buttons                  |
  | `primeng`              | 6px    | 0.95    | PrimeNG Aura                                     |
  | `primeng-dark`         | 6px    | 0.95    | Aura dark (since 21.21.0); `primeng`'s character |
  | `ledger`               | 0      | 0.9     | administrative — hard offset shadow, no motion   |
  | `terminal`             | 0      | 0.85    | green phosphor, monospaced throughout, no motion |
  | `bevel`                | 0      | 0.9     | early-web desktop — `outset`/`inset` borders     |
  | `parchment`            | 0      | 1.1     | ink on paper — old-style serif, oxblood          |

  **Binding `primeng-dark` to an app's dark mode** — the library cannot read an app's own
  `.dark-theme` class, so `ThemeService` carries it. PrimeNG's `darkModeSelector: 'system'` is
  `provideGogConfig({ theme: { followSystem: true, lightTheme: 'primeng', darkTheme: 'primeng-dark' } })`;
  a class the app toggles is one more line beside the toggle:
  `inject(ThemeService).setTheme(dark ? 'primeng-dark' : 'primeng')`. Import both files. In an app
  whose own themes use `data-theme`, add `theme.attribute: 'data-gog-theme'`.

  `material`, `primeng` and `bevel` also set a few genuinely per-component things the character
  layer has no vocabulary for (a pill button, a table's header font, a button bevel that has to
  disagree with a field's); see their own file headers.

- **A preset never makes a network request.** Each sets a font _stack_ resolving to a real system
  face — since 21.23.2 `slate` (Avenir, Trebuchet), `one-dark`/`one-light` (monospace headings, tabs,
  buttons and labels over a system body) and `ledger` (a DIN over Arial) too. To use another, set
  `--gog-font-heading`, `--gog-font-body` and `--gog-font-mono` on the same `[data-theme]` after the
  preset. Where a webfont is worth offering, it is a separate opt-in file — `terminal.fonts.css`
  (IBM Plex Mono), `parchment.fonts.css` (EB Garamond) — imported **after** the preset, since it
  re-points the same tokens and later wins. Do not add an `@import url(…)` to a preset itself; put
  it in a companion file, or the import becomes a download nobody asked for.
- Restyle one instance without touching a theme: `<gog-button style="--gog-button-bg: #ff4edb">`.
- Build a custom theme by declaring a palette **and a character** against a new `data-theme`
  value (see `README.md`'s Theming section for the full worked example) — component tokens
  re-derive automatically, you don't restate them.

## Right-to-left

Supported since 21.5.0. `dir="rtl"` on `<html>` or on any wrapper mirrors every component —
you write nothing per component. Portaled overlays (select/multiselect panels, tooltip bubbles)
copy a _scoped_ `dir` onto themselves, so an RTL region inside an LTR page works too.

Physical by design, in both directions: `gogTooltip [position]="'left' | 'right'"` and
`ToastConfig.position` (`'top-right'`, …). Use the tooltip's `'auto'` for direction-aware
placement; a toast corner is a deliberate choice, so it is not mirrored.

## Global configuration — `GOG_CONFIG` / `provideGogConfig(...)`

For the handful of inputs an app typically wants to set once (a size for every form control, a
locale for every datepicker) rather than repeat on every instance:

```ts
import { provideGogConfig } from '@guildofgleks/ui';

bootstrapApplication(App, {
  providers: [
    provideGogConfig({
      control: { size: 'sm', errorDisplay: 'auto', clearable: true },
      dropdown: { appendToBody: true, filter: true },
      datepicker: { locale: 'de-DE', firstDayOfWeek: 1, format: 'dd.MM.yyyy' },
      toast: { position: 'top-right', duration: 4000 },
    }),
  ],
});
```

Precedence, always: **instance input → `GOG_CONFIG` → component's built-in default.** A nested
`provideGogConfig(...)` (in a route's or component's own `providers`) **layers onto the
parent's config**, one level deep per key — it does not replace it.

| Key            | Fields                                                                                | Applies to                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| -------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `control`      | `size`, `errorDisplay`, `clearable`                                                   | `size`: button, `[gogButton]`, button-toggle-group, checkbox, toggle, radio-group, inputfield, textarea, select, multiselect, autocomplete, datepicker. `errorDisplay`: inputfield, textarea, select, multiselect, autocomplete, datepicker, radio-group, slider. `clearable`: inputfield, textarea, select, multiselect, autocomplete, datepicker. Not table/accordion/paginator (density, not form size), not spinner/skeleton/tag/chip. |
| `dropdown`     | `appendToBody`, `direction`, `filter`, `filterPosition`, `virtualize`                 | `gog-select`, `gog-multiselect`. `gog-datepicker`/`gog-autocomplete` honour `appendToBody`/`direction` too (autocomplete has no `filter` box — it filters via the trigger's own text). `virtualize` reaches all three dropdowns; not `gog-table`.                                                                                                                                                                                          |
| `floatLabel`   | `variant`, `showPlaceholder`                                                          | inputfield, textarea, select, multiselect, autocomplete, datepicker.                                                                                                                                                                                                                                                                                                                                                                       |
| `datepicker`   | `locale`, `firstDayOfWeek`, `format`, `timeZone`                                      | `gog-datepicker`, `gog-calendar`; `locale`, `firstDayOfWeek` and `timeZone` also `gog-scheduler` and `gog-gantt`, `locale` and `timeZone` also `gog-timeline`.                                                                                                                                                                                                                                                                             |
| `autocomplete` | `searchDebounce`, `minLength`, `openOnFocus`, `showDropdownButton`                    | `gog-autocomplete`.                                                                                                                                                                                                                                                                                                                                                                                                                        |
| `tooltip`      | `position`, `showDelay`, `hideDelay`                                                  | the `gogTooltip` directive.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `spinner`      | `component`, `variant`                                                                | every spinner the library draws — `gog-spinner`, `gog-spinner-overlay`, and the ones inside `gog-button`, `gog-autocomplete` and `gog-table`, which have no input of their own. `component` takes **your** component and renders it in place of the built-in look. The overlay honoured neither key until 21.10.0, and `gog-table` was simply never listed.                                                                                |
| `scroll`       | `autoHide`, `hideDelay`, `size`, `overscrollBehavior`, `showTrack`, `horizontalWheel` | `gog-scroll` (and every component that uses one internally).                                                                                                                                                                                                                                                                                                                                                                               |
| `button`       | `debounce`                                                                            | `gog-button`.                                                                                                                                                                                                                                                                                                                                                                                                                              |
| `ripple`       | `enabled`                                                                             | the press ripple on `gog-button`, `[gogButton]`, `gog-button-toggle-group`, `gog-chip`, `gog-tabs`, `gog-accordion`, `gogCollapsibleTrigger`, `gogMenuItem` and the `gog-select`/`gog-multiselect`/`gog-autocomplete` options. **Off by default.** Each of those takes a `ripple` input that wins over it. Not the `gogRipple` directive — writing that attribute is already the per-element decision.                                     |
| `inputfield`   | `showSpinButtons`                                                                     | `gog-inputfield`.                                                                                                                                                                                                                                                                                                                                                                                                                          |
| `number`       | `locale`                                                                              | `gog-numberfield` (since 21.21.0), `gog-chart`.                                                                                                                                                                                                                                                                                                                                                                                            |
| `textarea`     | `resize`                                                                              | `gog-textarea`.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `table`        | `size`                                                                                | `gog-table`'s row density (since 21.21.0). Its own key: a table's `'lg'` default is not a control's `'md'`, so `control.size` does not reach it.                                                                                                                                                                                                                                                                                           |
| `accordion`    | `size`                                                                                | `gog-accordion` (since 21.21.0), for the same reason.                                                                                                                                                                                                                                                                                                                                                                                      |
| `paginator`    | `size`, `showPageSizeSelect`, `pageSizeOptions`                                       | `gog-paginator`, and through it `gog-table`'s built-in pagination.                                                                                                                                                                                                                                                                                                                                                                         |
| `scheduler`    | `monthEventLimit`, `moreEventsAction`, `readonly`                                     | `gog-scheduler` (since 21.20.0). Its `locale`, `firstDayOfWeek` and `timeZone` come from `datepicker`.                                                                                                                                                                                                                                                                                                                                     |
| `toast`        | `position`, `duration`                                                                | `ToastService`.                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `theme`        | `storageKey`, `defaultTheme`, `followSystem`, `lightTheme`, `darkTheme`, `attribute`  | `ThemeService`. All off/neutral by default — see below.                                                                                                                                                                                                                                                                                                                                                                                    |
| `labels`       | every fixed string the library renders — see below                                    | inputfield, textarea, select, multiselect, autocomplete, datepicker, calendar, paginator, table, avatar-group, breadcrumbs, stepper, file-upload, rating, scheduler, gantt, chart, descriptions, `DialogService`, `ToastService`.                                                                                                                                                                                                          |

Anything visual does **not** belong here — override the `--gog-*` token instead.

### `labels` — translating the library

Every string a component renders that the consumer never writes markup for. An app that isn't
in English sets these once rather than on every control:

```ts
provideGogConfig({
  labels: {
    clear: 'Löschen', // inputfield / textarea clear button
    clearSelection: 'Auswahl löschen', // select / multiselect / autocomplete
    showOptions: 'Optionen anzeigen', // gog-autocomplete's showDropdownButton
    clearDate: 'Datum löschen', // datepicker
    selectAll: 'Alle auswählen', // multiselect panel
    clearAll: 'Alle löschen', // multiselect panel
    increment: 'Erhöhen', // number spin buttons
    decrement: 'Verringern',
    showPassword: 'Passwort anzeigen',
    hidePassword: 'Passwort verbergen',
    closeDialog: 'Schließen',
    maximizeDialog: 'Dialog maximieren', // a maximizable dialog's button, before the press and after
    restoreDialog: 'Dialog verkleinern',
    confirm: 'Bestätigen', // ConfirmService's confirming button; the other one is `cancel`
    closeToast: 'Schließen',
    closeAlert: 'Meldung schließen', // gog-alert's dismiss button
    pagination: 'Seitennavigation',
    previousPage: 'Vorherige Seite',
    nextPage: 'Nächste Seite',
    openCalendar: 'Kalender öffnen',
    togglePanel: 'Bereich umschalten', // gog-panel's toggle, only when it has no heading
    rowsPerPage: 'Zeilen pro Seite', // gog-paginator's size select
    total: 'Gesamt', // gog-table's row-count label
    tablePagination: 'Tabellennavigation',
    selectRow: 'Zeile auswählen',
    selectAllRows: 'Alle Zeilen auswählen',
    tableRowSelected: 'Ausgewählt', // gog-table's hidden state text, when the checkbox column is off
    filterPlaceholder: 'Suchen...', // the search box in select, multiselect, tree-select, tree and picklist
    filterEmpty: 'Keine Treffer', // those and autocomplete, when nothing matches
    tableEmpty: 'Keine Daten', // gog-table with no rows; an instance's emptyMessage wins
    rowDetails: 'Details', // gog-table's button that opens a gogRowDetail
    tableRowChildren: 'Unterzeilen', // its arrow that shows a row's nested rows
    tableRowLevel: (level) => `Ebene ${level}`, // hidden words before a nested row's text
    resizeColumn: 'Spaltenbreite ändern:', // gog-table's resize handle; the column's header follows
    filterColumn: 'Filtern nach', // its field under a column's title; the header follows
    today: 'Heute',
    thisMonth: 'Aktueller Monat',
    previousMonth: 'Vorheriger Monat',
    nextMonth: 'Nächster Monat',
    previousYear: 'Vorheriges Jahr',
    nextYear: 'Nächstes Jahr',
    previousYears: 'Vorherige Jahre', // the arrows over gog-calendar's years
    nextYears: 'Nächste Jahre',
    thisYear: 'Dieses Jahr', // its footer button with precision="year"
    chooseMonth: 'Monat wählen', // follows the title in its name: "Juni 2026, Monat wählen"
    chooseYear: 'Jahr wählen',
    hours: 'Stunden',
    minutes: 'Minuten',
    seconds: 'Sekunden',
    // The two non-string fields: they interpolate a number, and word order and agreement
    // around a number vary by language, so they take a formatter.
    page: (page, isCurrent) => (isCurrent ? `Seite ${page}` : `Zu Seite ${page} wechseln`),
    moreAvatars: (count) => `${count} weitere`, // gog-avatar-group's +N avatar
    breadcrumbs: 'Brotkrumen', // gog-breadcrumbs' landmark
    showBreadcrumbs: 'Ganzen Pfad zeigen', // its collapsed-trail button
    stepper: 'Fortschritt', // gog-stepper's list
    stepCompleted: 'erledigt', // hidden words after a step's label
    stepError: 'fehlerhaft',
    stepOptional: 'Optional',
    fileDrop: 'Dateien hierher ziehen oder', // gog-file-upload's prompt
    fileDropOne: 'Datei hierher ziehen oder', // the same without `multiple`
    fileBrowse: 'durchsuchen',
    fileRemove: (name) => `${name} entfernen`,
    filesAdded: (count) => `${count} Datei(en) hinzugefügt`,
    fileRejected: (name, reason) => `${name} wurde nicht hinzugefügt (${reason})`,
    ratingStar: (value) => `${value} Sterne`, // gog-rating's star names
    ratingValue: (value, max) => (value === null ? 'Nicht bewertet' : `${value} von ${max}`),
    menubarToggle: 'Menü', // the button gog-menubar folds into
    splitButtonMenu: 'Weitere Optionen', // gog-split-button's menu button
    resizePane: (pane) => `Größe ändern: ${pane}`, // gog-splitter's handle, after the pane it names
    previousSlide: 'Zurück', // gog-carousel
    pauseSlides: 'Bilder anhalten',
    playSlides: 'Bilder abspielen',
    nextSlide: 'Weiter',
    goToSlide: (slide) => `Zu Bild ${slide}`,
    slidePosition: (slide, count) => `${slide} von ${count}`, // and gog-image-viewer
    imageViewer: 'Bildansicht', // gog-image-viewer
    closeImageViewer: 'Schließen',
    previousImage: 'Vorheriges Bild',
    nextImage: 'Nächstes Bild',
    zoomIn: 'Vergrößern',
    zoomOut: 'Verkleinern',
    imageError: 'Das Bild wurde nicht geladen.',
    videoPlay: 'Abspielen', // gog-video-player
    videoPause: 'Pause',
    videoSeek: 'Position',
    videoTime: (time, duration) => `${time} von ${duration}`,
    videoMute: 'Stumm',
    videoUnmute: 'Ton an',
    videoVolume: 'Lautstärke',
    videoCaptions: 'Untertitel',
    videoCaptionsOff: 'Aus',
    videoSettings: 'Einstellungen',
    videoQuality: 'Qualität',
    videoSpeed: 'Geschwindigkeit',
    videoFullscreen: 'Vollbild',
    videoExitFullscreen: 'Vollbild beenden',
    videoError: 'Das Video kann nicht abgespielt werden.',
    treeSearch: (tree) => `Suchen: ${tree}`, // gog-tree's search box
    picklistSource: 'Verfügbar', // gog-picklist's titles, buttons, search and status line
    picklistTarget: 'Ausgewählt',
    picklistAdd: 'Markierte hinzufügen',
    picklistAddAll: 'Alle hinzufügen',
    picklistRemove: 'Markierte entfernen',
    picklistRemoveAll: 'Alle entfernen',
    picklistUp: 'Nach oben',
    picklistDown: 'Nach unten',
    picklistSearch: (list) => `Suchen: ${list}`,
    picklistMoved: (items, list) => `${items.length} verschoben nach: ${list}`,
    picklistPosition: (item, position, count) => `${item}, ${position} von ${count}`,
    // gog-scheduler's toolbar; `today` above is its Today button too
    previousPeriod: (view) =>
      ({
        month: 'Vorheriger Monat',
        week: 'Vorherige Woche',
        day: 'Vorheriger Tag',
        agenda: 'Vorherige Tage',
        timeline: 'Vorherige Tage',
        year: 'Vorheriges Jahr',
      })[view],
    nextPeriod: (view) =>
      ({
        month: 'Nächster Monat',
        week: 'Nächste Woche',
        day: 'Nächster Tag',
        agenda: 'Nächste Tage',
        timeline: 'Nächste Tage',
        year: 'Nächstes Jahr',
      })[view],
    schedulerViews: 'Ansicht',
    monthView: 'Monat',
    weekView: 'Woche',
    dayView: 'Tag',
    agendaView: 'Agenda',
    timelineView: 'Zeitachse', // these two views only when `views` lists them
    yearView: 'Jahr',
    notSpecified: 'Keine Angabe', // a missing value in gog-chart, and in gog-descriptions for a screen reader
    chartEmpty: 'Keine Werte', // gog-chart with nothing to draw; an instance's emptyText wins
    // gog-pdf-viewer; its page buttons are `previousPage`/`nextPage`, its zoom ones `zoomIn`/`zoomOut`
    pdfViewer: 'PDF-Dokument',
    pdfPage: 'Seite',
    pdfPageCount: (count) => `von ${count}`,
    pdfPagePosition: (page, count) => `Seite ${page} von ${count}`,
    pdfZoom: 'Zoom',
    pdfFitWidth: 'Breite',
    pdfFitPage: 'Ganze Seite',
    pdfTurn: 'Im Uhrzeigersinn drehen',
    pdfDownload: 'Herunterladen',
    pdfLoading: 'Dokument wird geladen',
    pdfSearch: 'Dokument durchsuchen',
    pdfPreviousMatch: 'Vorheriger Treffer',
    pdfNextMatch: 'Nächster Treffer',
    pdfCloseSearch: 'Suche schließen',
    pdfMatchPosition: (position, count) => `${position} von ${count}`,
    pdfNoText: 'Dieses Dokument hat keinen Text zum Durchsuchen',
    pdfLocked: 'Dieses Dokument ist mit einem Passwort geschützt.',
    pdfPassword: 'Passwort',
    pdfWrongPassword: 'Dieses Passwort ist falsch',
    pdfOpen: 'Öffnen',
    pdfNetworkError: 'Das Dokument konnte nicht geladen werden.',
    pdfError: 'Das Dokument konnte nicht geöffnet werden.',
    pdfLink: 'Zu einer Stelle im Dokument',
    // gog-gantt; its other scales are the scheduler's `dayView`, `weekView` and `monthView`
    quarterView: 'Quartal',
    fitView: 'Alles',
    ganttZooms: 'Maßstab',
    expandAll: 'Alle aufklappen',
    collapseAll: 'Alle zuklappen',
    ganttTask: 'Aufgabe',
    quarter: (quarter) => `Q${quarter}`,
    ganttDays: 'Zeitplan',
    ganttList: 'Breite der Aufgabenliste',
    ganttProgress: (percent) => `${percent} % erledigt`,
    ganttNoDates: 'Ohne Termin',
    ganttWaitsFor: (tasks, type) =>
      ({
        FS: `wartet auf ${tasks}`,
        SS: `beginnt mit ${tasks}`,
        FF: `endet mit ${tasks}`,
        SF: `endet, sobald ${tasks} beginnt`,
      })[type],
    ganttFollowedBy: (tasks) => `danach ${tasks}`,
    ganttActions: 'Aktionen für die Aufgabe',
    ganttChangeStart: 'Beginn ändern',
    ganttChangeProgress: 'Fortschritt ändern',
    ganttLink: 'Verknüpfen mit …',
    ganttUnlink: (task) => `Verknüpfung mit „${task}“ entfernen`,
    ganttLinkType: (type) =>
      ({ FS: 'Ende–Anfang', SS: 'Anfang–Anfang', FF: 'Ende–Ende', SF: 'Anfang–Ende' })[type],
    ganttEditing: (task, change, value) =>
      change === 'link' ? `„${task}“: Nachfolger wählen` : `„${task}“: ${value}`,
    ganttEditHint: 'Pfeiltasten, mit Umschalt mehr. Eingabe speichert, Esc bricht ab.',
    ganttStep: (change, more) =>
      change === 'progress' ? (more ? 'Mehr' : 'Weniger') : more ? 'Später' : 'Früher',
    ganttSave: 'Speichern',
    ganttSaving: 'Wird gespeichert',
    ganttSaved: (task) => `${task}: gespeichert`,
    ganttNotSaved: (task) => `${task}: nicht gespeichert und zurückgesetzt`,
    loadingTasks: 'Aufgaben werden geladen',
    allDay: 'Ganztägig',
    moreEvents: (count) => `+${count} weitere`,
    eventCount: (count) => (count === 1 ? '1 Termin' : `${count} Termine`), // a day of the year
    noResource: 'Nicht zugeordnet',
    placeUnavailable: 'Hier nicht verfügbar',
    eventActions: 'Termin', // the editable scheduler's context menu
    newEvent: 'Neuer Termin',
    moveEvent: 'Verschieben',
    resizeEvent: 'Ende ändern',
    deleteEvent: 'Löschen',
    movingEvent: (title) => `„${title}“ verschieben: neuen Beginn wählen`,
    resizingEvent: (title) => `Ende von „${title}“ ändern: wählen, wo er endet`,
    cancel: 'Abbrechen', // ConfirmService's other button too
  },
});
```

Strings that describe **one** control rather than library chrome — `gog-checkbox`'s `ariaLabel`,
`gog-button`'s `ariaLabel`, any field's `label`/`placeholder` — are deliberately **not** here.
Those stay per instance. Where a per-instance label input exists (`clearAriaLabel`, `todayLabel`,
…) it still wins over the configured value.

## Services

### `ThemeService`

```ts
private readonly theme = inject(ThemeService);
this.theme.theme();          // Signal<string>, READ-ONLY — current data-theme
this.theme.setTheme('dark'); // any theme name, including a custom one you declared in CSS
this.theme.toggleTheme();    // flips between the configured light and dark names
```

`theme` is read-only on purpose: writing to it would move the signal without touching the
`data-theme` attribute the styles actually read. Never suggest `theme.set(...)` — it does not
exist.

Zero-config behaviour: adopt whatever `data-theme` is already on `<html>`, else `'light'`.
Persistence and following the OS setting are **opt-in**, so upgrading cannot change which theme
an existing app opens in:

```ts
provideGogConfig({
  theme: {
    storageKey: 'app-theme', // persist the choice in localStorage; unset = no persistence
    followSystem: true, // open in the OS prefers-color-scheme, and keep following it
    // until the app calls setTheme/toggleTheme
    lightTheme: 'light', // the two names followSystem maps to and toggleTheme alternates
    darkTheme: 'one-dark', // between
    defaultTheme: 'light', // used when nothing else decides
  },
});
```

Resolution order at startup: existing `data-theme` on the document → persisted value →
OS setting (if `followSystem`) → `defaultTheme` → `'light'`.

**`theme.attribute: 'data-gog-theme'`** (since 21.21.0, type `GogThemeAttribute`) — for an app
whose own themes already live in `data-theme`, as a PrimeNG or hand-rolled theme switcher's often
do. `ThemeService` then reads and writes `data-gog-theme` on `<html>` and never touches
`data-theme`; `theme.css` and every preset declare each palette for both attributes, so nothing
else changes. Do not scope a library theme to `<app-root data-theme="…">` instead: overlays
appended to `<body>` (`appendToBody`, dialogs, toasts) would fall outside it. A custom theme an
app declares itself must use the attribute it chose — `[data-gog-theme='mine']`. A theme scoped to
a subtree (`<section data-gog-theme="slate">`) reaches the dropdown panels, menus, popovers and
tooltips opened inside it, which render into `<body>`: they carry that attribute across, and an
app's own `data-theme` on `<body>` is not mistaken for a scope (fixed in 21.21.0).

### `ToastService`

Root-provided singleton. Requires a `<gog-toast-container />` placed once in your app (see
[gog-toast](#gog-toast--gog-toast-container) below — it is **not** wired up automatically).

```ts
private readonly toast = inject(ToastService);

this.toast.success('Saved');
this.toast.error('Could not save', {
  isSticky: true,
  actions: [{ label: 'Retry', onClick: () => this.save() }],
});
// also: .warning(msg, config?), .info(msg, config?), .show(config), .dismiss(id), .dismissAll(group?)
```

`ToastConfig`: `{ message, title?, type?, iconName?, iconTemplate?, actions?, dedupeKey?, isSticky?, duration?, position?, group? }`.

**`group` clears a set of toasts together** (since 21.21.0): `show({ …, group: 'upload' })`, then
`dismissAll('upload')` removes those and leaves the rest; `dismissAll()` with no argument still
removes everything. It is PrimeNG's `MessageService.clear(key)` — `key` there, `group` here, since
`dedupeKey` already names something else. A sticky toast is `isSticky: true`.
Repeated calls with the same (explicit or inferred) `dedupeKey` replace the existing toast in
place instead of stacking a duplicate.

### `DialogService`

**Import from `@guildofgleks/ui/dialog`** — `DialogService`, `DIALOG_DATA`, `DIALOG_REF`, `DialogRef`, `DialogConfig` and the dialog components. **The root does not export them** (it did,
deprecated, until 21.13.0), which is what lets a route that loads them lazily keep their code out of
the initial bundle. Their dependencies from the root — buttons, icons, scroll, and for the table
the paginator and select — still land wherever the root does.

Root-provided singleton, imperative dynamic-component dialogs. Requires a `<gog-dynamic-dialog />`
placed once in your app (see [gog-dynamic-dialog](#gog-dynamic-dialog) below — also **not**
automatic).

```ts
private readonly dialogService = inject(DialogService);

async confirmDelete(): Promise<void> {
  const handle = this.dialogService.open<boolean, ConfirmDialogData>({
    component: GogConfirmationDialogComponent, // or your own component
    role: 'alertdialog',
    // Named by the component's own heading, so the question is not shown twice.
    ariaLabelledBy: 'delete-item-question',
    data: {
      titleId: 'delete-item-question',
      title: 'Delete this item?',
      description: 'This cannot be undone.',
      confirmText: 'Delete',
      cancelText: 'Keep',
    },
  });
  const confirmed = await handle.afterClosed; // boolean | undefined
}
```

`DialogConfig<TData>`: `{ title?, ariaLabelledBy?, component, data?: TData, inputs?, modal? (default true), closable?, closeOnEscape?, closeOnBackdrop?, draggable?, closeIconName?, closeIconTemplate?, closeAriaLabel?, ariaDescribedBy?, width?, maxWidth?, height?, side?, role? ('dialog' default | 'alertdialog'), zIndex?, injector?, providers? }`.

**`closable: false` turns off every way the reader closes it**: the button, Escape and the backdrop.
`closeOnEscape` and `closeOnBackdrop` set those two on their own (since 21.21.0) — pass
`closeOnBackdrop: false` for a form. `inputs` sets the component's inputs once, at opening.

**Content opened from a lazy route: pass `injector`** (since 21.21.0). The component is created
under the `<gog-dynamic-dialog />` outlet, which sits at the app root, so by default it cannot inject a
service the opening route provides — `NullInjectorError`. `open({ component, injector:
inject(Injector) })` makes the opener's injector its parent. `providers` adds the caller's own
tokens to the content's injector; `DIALOG_DATA` and `DIALOG_REF` are provided after them and
always win.

**Every dialog needs a name: `title`, or `ariaLabelledBy`** (since 21.15.0) — the id of a heading
inside your component, which wins over `title` when both are set. With neither the panel is an
unnamed `role="dialog"`, and dev mode warns once per `open()`. Use `ariaLabelledBy` when the content
already shows its own heading, rather than repeating it as a `title` above it.

**`modal: false` leaves the page usable** (since 21.15.0): no dim, no focus trap, no scroll lock,
and a press on the page reaches the page and leaves the dialog open — it closes by its own buttons,
the close button or Escape. Before 21.15.0 its transparent backdrop still covered the viewport and
closed the dialog on any press.
`open<TResult, TData>()` returns `{ close(result?), afterClosed: Promise<TResult | undefined>, maximized: Signal<boolean>, setMaximized(value) }`; `DIALOG_REF` has all but `afterClosed`. `DialogConfig` takes `maximizable` and `maximized`, as `gog-dialog` does. Also:
`closeAll(result?)`, `updatePosition(id, offsetX, offsetY)` (for `draggable` dialogs).

**`open<TResult, TData>()` type-checks `data` against `TData` when you supply both type
arguments** — supplying only `TResult` (the common case above) leaves `TData` as `unknown`,
exactly as before:

```ts
interface EditUserData {
  userId: string;
}

const handle = this.dialogService.open<{ saved: boolean }, EditUserData>({
  component: EditDialogComponent,
  data: { userId: user.id }, // checked against EditUserData here
});
```

This checks only the call site. `EditDialogComponent` still reads its data via `inject(DIALOG_DATA)`
— an `InjectionToken<unknown>` shared by every dialog, so it still needs its own cast
(`inject<EditUserData>(DIALOG_DATA)`, shown below). Angular's DI has no way to carry a
per-call-site type through one shared token, so the receiving half of the round trip is still on
trust — this closes only the half that can be closed.

**For a yes-or-no question use `ConfirmService`** (since 21.21.0), through the same outlet:

```ts
private readonly confirm = inject(ConfirmService); // from '@guildofgleks/ui/dialog'

if (await this.confirm.ask({ title: 'Delete the order?', confirmText: 'Delete', severity: 'danger' })) {
  this.remove();
}

// Or with the work done while the dialog waits; it closes once the request completes.
await this.confirm.ask({
  title: 'Delete the order?',
  description: 'This cannot be undone.',
  icon: 'trash',
  severity: 'danger',
  action: () => this.http.delete(url),
});
```

`ask(options: ConfirmOptions): Promise<boolean>` — `true` once confirmed, `false` for Cancel, the
close button, Escape or a press outside; never `undefined`.

| Option                      | Type                                  | Default                                                          |
| --------------------------- | ------------------------------------- | ---------------------------------------------------------------- |
| `title`                     | `string`                              | required — the question                                          |
| `description`               | `string`                              | none; describes the `alertdialog` too                            |
| `confirmText`, `cancelText` | `string`                              | `GOG_CONFIG.labels.confirm` / `cancel`, `'Confirm'` / `'Cancel'` |
| `severity`                  | `GogSeverity`                         | `'accent'`; `'danger'` opens with the focus on Cancel            |
| `icon`                      | `GogIconName`                         | none                                                             |
| `action`                    | `() => void \| Promise \| Observable` | none                                                             |
| `anchor`                    | `Event \| HTMLElement`                | none — asks in a dialog                                          |

While `action` runs the button is loading and the dialog cannot be closed. If it fails the dialog stays
open for another try and the error goes to Angular's `ErrorHandler`: **show the reader your own
message inside `action`**, then rethrow. Return the observable itself; do not subscribe to it.

**Beside the button that asked** — the confirmation popover — for a small question that should not cover the page: pass the click
event, or the element, as `anchor`. It opens as a popover there, with everything else the same, and needs
no outlet.

```ts
// <gog-button severity="danger" (gogClick)="remove($event, row)">Delete</gog-button>
async remove(event: Event, row: Row): Promise<void> {
  if (await this.confirm.ask({ title: 'Delete the row?', severity: 'danger', anchor: event })) {
    this.rows.update((rows) => rows.filter((other) => other !== row));
  }
}
```

`confirm.dismiss()` answers `false` to every question that is open.

Pass the event from its own handler, before any `await`. A press elsewhere, scrolling the element out of
sight and the element leaving the page are all `false`. From a `gog-menu` item, which is gone once
pressed, pass the menu's button; with the item itself the question falls back to a dialog. One such
question is open at a time.

`GogConfirmationDialogComponent` is the same question as a component to open yourself — pass it as
`component` with `data: { title, description, confirmText, cancelText, titleId? }`; it resolves the
dialog's result to `true`/`false`. `titleId` is the id its heading renders with — pass the same
string as the dialog's `ariaLabelledBy`, as the example above does.

**Wiring a custom component into a dialog** — it reads its data via `DIALOG_DATA` and closes
itself via `DIALOG_REF`:

```ts
import { Component, inject } from '@angular/core';
import { DIALOG_DATA, DIALOG_REF } from '@guildofgleks/ui/dialog';

@Component({ selector: 'app-edit-dialog', template: `…` })
export class EditDialogComponent {
  protected readonly data = inject<{ userId: string }>(DIALOG_DATA);
  private readonly ref = inject(DIALOG_REF);

  save(): void {
    this.ref.close({ saved: true });
  }
}
```

---

## Component reference

Every component below is exported from `@guildofgleks/ui`'s root — `import { X } from '@guildofgleks/ui'` —
and from its own entry point, `@guildofgleks/ui/<folder>` (the subpath list is under _Quick facts_),
**except `gog-table`, `gog-datepicker`/`gog-calendar`, the dialogs with `DialogService`,
`gog-drawer`, `gog-scheduler`, `gog-gantt`, `gog-chart` and `gog-pdf-viewer`**, which have their own entry points: `@guildofgleks/ui/table`, `/datepicker`,
`/dialog`, (since 21.20.0) `/scheduler`, (since 21.21.0) `/drawer`, (since 21.23.0) `/gantt` and `/chart`, and (since 21.24.0) `/pdf-viewer`. They are the components heavy enough to be worth
keeping out of an app's initial bundle, and their own entry point is the only place they are
exported from — `import { GogTableComponent } from '@guildofgleks/ui'` does not compile.
"CVA" = implements `ControlValueAccessor` (works with `[formControl]`/`formControlName`).

### Buttons & choices

#### `gog-button`

| Input          | Type                              | Default     | Notes                                                             |
| -------------- | --------------------------------- | ----------- | ----------------------------------------------------------------- |
| `variant`      | `GogVariant`                      | `'primary'` |                                                                   |
| `severity`     | `GogSeverity`                     | `'accent'`  | what the action means; orthogonal to `variant` — see below        |
| `size`         | `GogSize \| undefined`            | `'md'`      | via `GOG_CONFIG.control.size`                                     |
| `disabled`     | `boolean`                         | `false`     |                                                                   |
| `fullWidth`    | `boolean`                         | `false`     |                                                                   |
| `type`         | `'button' \| 'submit' \| 'reset'` | `'button'`  |                                                                   |
| `loading`      | `boolean`                         | `false`     | shows an inline `gog-spinner`, blocks clicks and form submission  |
| `debounce`     | `number \| undefined`             | `300`       | ms; via `GOG_CONFIG.button.debounce` — see note below             |
| `ariaLabel`    | `string \| null`                  | `null`      | **use this, not a raw `aria-label` attribute**                    |
| `ariaPressed`  | `boolean \| 'mixed' \| null`      | `null`      | toggle button; `false` renders `aria-pressed="false"`             |
| `ariaExpanded` | `boolean \| null`                 | `null`      | disclosure / popup trigger                                        |
| `ariaControls` | `string \| null`                  | `null`      | id of the controlled element; pairs with `ariaExpanded`           |
| `ariaHasPopup` | `GogAriaHasPopup \| null`         | `null`      | `boolean \| 'menu' \| 'listbox' \| 'tree' \| 'grid' \| 'dialog'`  |
| `ariaCurrent`  | `GogAriaCurrent \| null`          | `null`      | the current item of a set, e.g. `'page'`; set it on that one only |
| `ripple`       | `boolean \| undefined`            | `false`     | press ripple; via `GOG_CONFIG.ripple.enabled`                     |

Outputs: `gogClick: MouseEvent`.

**`severity` says what the action means; `variant` says how loudly it is drawn** (21.9.0). The
two are orthogonal, so this is not a fifth variant — it re-points the colours all four are built
from, and every combination is real: `variant="ghost" severity="danger"` is a quiet delete,
`variant="primary" severity="danger"` a loud one. `'accent'` is the default and the absence of a
claim, so nothing has to opt out of a severity it does not have. `GogSeverity` is shared with
`gog-progressbar`, whose `GogProgressbarVariant` is now an alias of it.

```html
<gog-button severity="danger" (gogClick)="deleteAccount()">Delete account</gog-button>
<gog-button variant="outline" severity="warning">Discard draft</gog-button>
<a gogButton severity="success" routerLink="/done">Finish</a>
```

Two colour rules are worth knowing before you override anything. A **filled** severity button's
label is `--gog-<status>-text-color`, which each theme states for its own hue — `material` and
`primeng` put near-black on their bright ones, the rest white — and hover and press deepen the
fill _away_ from that label (`--gog-<status>-shade`), so a state always makes the label easier to
read rather than harder. A **transparent** one's label is `--gog-button-<status>-ink`: the status
hue mixed halfway toward the page's ink, because the raw hue is legible body text in only five of
the eleven shipped themes. Override `--gog-button-<status>-ink` if your own theme wants more
colour there, and check it: all four severities across all four variants and all their states are
gated by `npm run check:contrast`.

**Every ARIA attribute this button needs has an input, and a raw attribute is not a
substitute.** `<gog-button [attr.aria-pressed]="on()">` compiles, throws nothing, and does
nothing: the attribute lands on the `<gog-button>` custom element, which has no role, while the
real `<button>` inside stays unmarked. The failure is invisible — the control looks right and is
simply not a toggle to a screen reader. Use `[ariaPressed]`, `[ariaExpanded]`, `[ariaControls]`,
`[ariaHasPopup]`, `[ariaCurrent]` and `ariaLabel`.

`false` is not the same as unset. `null` omits the attribute; `false` renders
`aria-pressed="false"` / `aria-expanded="false"`, which is what an off toggle or a closed
disclosure has to say — a button with no `aria-pressed` at all is not a toggle button.

**A toggle button now looks toggled** (21.9.0). `aria-pressed="true"` (or `"mixed"`) draws an
inset ring — `--gog-button-<variant>-toggled-shadow`, overridable per instance with
`--gog-button-toggled-shadow`. A ring rather than a fill because hover and press already own the
background: the state has to survive both, and until 21.9.0 it did not exist at all, so a button
could announce itself as on to a screen reader and look identical to an off one. `[gogButton]`
gets the same look from the attribute you write on your own element.

**A `disabled` toggle keeps the ring** (21.10.0), dimmed by `--gog-button-disabled-opacity` like
the rest of the button. `disabled` on a real `<button>` does not remove `aria-pressed`, so "on,
and unavailable" is announced either way and has to be visible; the rule had excluded
`:disabled` until then, copied from the hover and press rules where the guard belongs.
`gog-chip`'s `selected` ring has always behaved this way, and the two are now the same.

**`[gogButton]` needs none of these inputs.** It styles an element you own, so write the ARIA
attributes on your own `<button>`/`<a>` directly. `[gogMenuTrigger]` and `gogTooltip` work on
either (since 21.15.0): they write their ARIA onto the element that takes focus — the host for
`<button gogButton>`, the `<button>` inside a `<gog-button>` — and the menu hands focus back
there when it closes. Before 21.15.0 both wrote onto a `gog-button`'s roleless host and reached
no one.

```html
<gog-button [ariaPressed]="mirrored()" (gogClick)="toggleMirror()">Mirror</gog-button>

<gog-button
  [ariaExpanded]="open()"
  ariaControls="filters"
  ariaHasPopup="dialog"
  (gogClick)="open.set(!open())"
  >Filters</gog-button
>
```

**The press is a colour, not only a movement.** `:active` deepens the button's background (and
the label where the fill demands it) as well as scaling it by `--gog-button-active-scale`. Under
`prefers-reduced-motion: reduce` the scale is dropped and the colour stays, so the press is still
visible to a reader who has switched animations off — before 21.9.0 that reader got no feedback at
all, since the ripple is off by default and is itself suppressed under reduced motion. Override
per instance with `--gog-button-press-bg` / `--gog-button-press-color`, or per theme with
`--gog-button-<variant>-active-bg`.

Every other pressable surface in the library does the same thing since 21.9.0 — menu items,
chips, tab and accordion headers, button-toggle options and the three dropdowns' option rows —
each through its own `--gog-<block>-press-bg`. `gogCollapsibleTrigger` is the exception: the
library paints nothing on that element in any state, because it is yours.

**Every button of one size is one height, icon or not** (since 21.15.0). An icon is drawn at
`--gog-icon-size` (1.2em) but takes a 1em share of the button's row, so an icon-only button, an
icon-and-label one and a label-only one line up in a toolbar. Put the icon inside the button as a
plain `<gog-icon>`; do not size it with margins or padding of your own.

**`debounce` is a spam guard, not a delay before the first click.** The first click in a window
fires immediately (leading edge); further clicks within `debounce` ms are silently dropped.

**A click `gog-button` does not emit is cancelled, not just ignored** (21.15.0) — one dropped by
`debounce`, or made while `loading`. So `type="submit"` inside a `<form>` submits once for a burst
of clicks and not at all while loading, which is what makes `[loading]="saving()"` a real guard
against a double submission. Before 21.15.0 both only stopped `gogClick`, and the native button
still submitted the form on every click.

**Use `(gogClick)`, never `(click)`, on `gog-button`.** The click handler that drives `debounce`
and emits `gogClick` is bound on the `<button>` inside the component's own template, not on the
host — a native click still bubbles up through `<gog-button>`, so a `(click)` listener written
there fires on every press, silently bypassing the debounce entirely. This is specific to the
component: `[gogButton]` on your own `<a>`/`<button>` has no debounce to bypass, so `(click)` on
it works exactly as written.

```html
<gog-button variant="primary" [loading]="saving()" (gogClick)="save()">Save</gog-button>
<gog-button variant="ghost" ariaLabel="Close" (gogClick)="close()"
  ><gog-icon name="close"
/></gog-button>
```

#### `gog-button-toggle-group`

A row of buttons, single- or multi-select, built from your own option objects.

| Input                                | Type                                       | Default                | Notes                                         |
| ------------------------------------ | ------------------------------------------ | ---------------------- | --------------------------------------------- |
| `options`                            | `readonly TOption[]`                       | `[]`                   |                                               |
| `optionLabel`                        | accessor                                   | `'name'`               |                                               |
| `optionValue`                        | accessor \| `null`                         | `'id'`                 | `null` emits the option object                |
| `optionDisabled`                     | accessor                                   | `'disabled'`           |                                               |
| `optionIcon`                         | accessor → `GogIconName \| null` \| `null` | `null`                 | optional leading icon per option              |
| `multiple`                           | `boolean`                                  | `false`                | changes ARIA role entirely — see note         |
| `appearance`                         | `'joined' \| 'separated'`                  | `'joined'`             |                                               |
| `orientation`                        | `GogOrientation`                           | `'horizontal'`         |                                               |
| `size`                               | `GogSize \| undefined`                     | `'md'`                 | via `GOG_CONFIG.control.size`                 |
| `disabled`, `fullWidth`, `ariaLabel` |                                            | `false`, `false`, `''` |                                               |
| `ripple`                             | `boolean \| undefined`                     | `false`                | press ripple; via `GOG_CONFIG.ripple.enabled` |

Model: `value: TValue | TValue[] | null` (single value, or array in `multiple` mode). CVA: yes.
Slot: `<ng-template gogButtonToggleOption [gogButtonToggleOptionTypeOf]="options" let-opt let-selected="selected">`
for custom button markup — the `TypeOf` binding types `opt` (see _The custom-content slot pattern_). **Single mode is a radio group** (`role="radiogroup"`, arrows move _and_ select);
**multiple mode is a toolbar of independent toggles** (`role="group"`, arrows only move, Space
toggles) — this is a real ARIA distinction, not cosmetic.

```html
<gog-button-toggle-group [options]="alignments" [(value)]="align" />
<gog-button-toggle-group [options]="tools" [multiple]="true" [(value)]="activeTools" />
```

### Form fields

#### `gog-inputfield`

| Input                                     | Type                   | Default                             | Notes                                                                                             |
| ----------------------------------------- | ---------------------- | ----------------------------------- | ------------------------------------------------------------------------------------------------- |
| `label`, `ariaLabel`, `placeholder`       | `string`               | `''`                                | `ariaLabel` names a field with no visible `label`; ignored beside one                             |
| `type`                                    | `GogInputType`         | `'text'`                            | `text`/`password`/`email`/`number`/`search`/`tel`/`url`/`date`/`time`/`datetime-local`            |
| `name`                                    | `string`               | `''`                                | native attribute on the inner `<input>` — browsers and password managers key autofill by it       |
| `autocomplete`                            | `string`               | `''` → see notes                    | native attribute; unset is `'current-password'` on `type="password"`, `'off'` otherwise           |
| `readonly`                                | `boolean`              | `false`                             | value stays focusable and submitted, edits blocked; hides the clear button and stepper            |
| `maxlength`, `minlength`                  | `number \| null`       | `null`                              | native attributes                                                                                 |
| `pattern`                                 | `string`               | `''`                                | native attribute, regex source                                                                    |
| `inputMode`                               | `GogInputMode \| null` | `null`                              | on-screen keyboard hint (`numeric`, `tel`, …)                                                     |
| `spellcheck`                              | `boolean \| null`      | `null`                              | unset = browser default                                                                           |
| `inputId`                                 | `string`               | `''` → generated                    | a real id is always rendered; pass one only to reference the field externally                     |
| `min`, `max`, `step`                      | `number \| null`       | `null`                              | `type="number"` only                                                                              |
| `showSpinButtons`                         | `boolean \| undefined` | `true`                              | own +/- glyphs on `type="number"`; via `GOG_CONFIG.inputfield.showSpinButtons`                    |
| `errorMessage`, `errorDisplay`            |                        | `''`, `'manual'`                    | see conventions                                                                                   |
| `disabled`, `size`, `fullWidth`           |                        | `false`, `'md'`, `true`             |                                                                                                   |
| `iconStart` / `iconEnd`                   | `GogIconName \| ''`    | `''`                                | bare leading/trailing icon; on `password`/`number` `iconEnd` sits beside the toggle/stepper       |
| `clearable`, `clearAriaLabel`             |                        | `false`, `'Clear'`                  | on `type="number"` the clear button renders alongside the stepper                                 |
| `floatLabel`, `floatLabelShowPlaceholder` |                        | `'none'`, `false`                   |                                                                                                   |
| `showPasswordLabel` / `hidePasswordLabel` | `string \| undefined`  | `'Show password'`/`'Hide password'` | `type="password"` reveal toggle aria-labels; via `GOG_CONFIG.labels`                              |
| `incrementLabel` / `decrementLabel`       | `string \| undefined`  | `'Increment'`/`'Decrement'`         | spin button aria-labels; via `GOG_CONFIG.labels`                                                  |
| `mask`                                    | `GogMask \| null`      | `null`                              | formats the value as typed — see [`gogMask`](#gogmask--input-masking); not on `number`/`password` |
| `maskTokens`                              | `GogMaskTokens`        | `{}`                                | extra slot characters for `mask`, e.g. `{ H: /[0-9a-f]/i }`                                       |
| `maskValue`                               | `GogMaskValue`         | `'raw'`                             | what the **form** gets: slot characters only (`'raw'`) or the text as shown (`'formatted'`)       |

Model: `value: string` (always a string, even for `type="number"` — the _form control_ value is
`number | null`, but the `[(value)]` model mirrors the raw text). Method `focus(options?)`, since 21.21.0. CVA: yes.

Slots: project `<span gogInputAddonStart>`/`<span gogInputAddonEnd>` (or a `<button>`) for
custom leading/trailing markup — a normal DOM element with its own `aria-label`, click handler
and disabled state, not a component-managed slot. This is the **current, non-deprecated**
replacement for the old icon-template/icon-fn/icon-label input quartet — see
[Deprecated patterns](#deprecated-patterns--do-not-use-in-new-code). On `type="password"` the end
addon renders beside the reveal toggle, and on `type="number"` beside the stepper; both keep the
outer edge. The clear button, while there is something to clear, takes the addon's place. An addon
wider than an icon — `https://`, a unit, two buttons — widens the text gutter to fit (since 21.15.0;
before, the text ran under it), measured in the browser, so nothing needs sizing by hand.

Hooks: the field's own buttons carry `data-gog-part` — `increment`, `decrement`, `clear` and
`password-toggle` — a stable selector for tests and automation. The `gog-input__*` classes are
internal and may change.

Mask: with `mask` set, the form control gets the slot characters alone (`'380501234567'`) unless
`maskValue="formatted"`, and a value the form writes in is read the same way; the `[(value)]` model
is always the text as shown (`'+38 (050) 123-45-67'`). A non-empty value that fills no pattern
puts `{ gogMask: { actual, required } }` on the control — show it through `errorMessage`;
an empty one is `Validators.required`'s to judge. A digits-only mask sets `inputmode="numeric"`
unless `inputMode` is set. Use `mask` here, never `gogMask` on the field's inner input — the field
is already that input's form accessor.

```html
<gog-inputfield
  label="Phone"
  type="tel"
  mask="+00 (000) 000-00-00"
  formControlName="phone"
  errorDisplay="auto"
  errorMessage="Enter all 12 digits"
/>
```

```html
<gog-inputfield
  label="Email"
  type="email"
  formControlName="email"
  errorDisplay="auto"
  errorMessage="Enter a valid email"
  [clearable]="true"
/>

<gog-inputfield label="Amount" [fullWidth]="false">
  <span gogInputAddonStart>€</span>
</gog-inputfield>
```

#### `gog-numberfield`

A field for a number (since 21.21.0). The value is always `number | null`, in `[(value)]` and in a form.

| Input                                                                    | Type                                             | Default                                                   |
| ------------------------------------------------------------------------ | ------------------------------------------------ | --------------------------------------------------------- |
| `value` (model)                                                          | `number \| null`                                 | `null`                                                    |
| `locale`                                                                 | `string \| undefined`                            | `GOG_CONFIG.number.locale`, then Angular's `LOCALE_ID`    |
| `currency`                                                               | `string \| undefined`                            | unset — an ISO code, `'EUR'`                              |
| `fractionDigits`                                                         | `GogFractionDigits` = `number \| { min?, max? }` | unset — the currency's own, or every digit the number has |
| `grouping`                                                               | `boolean`                                        | `true` — `1 234`                                          |
| `prefix`, `suffix`                                                       | `string`                                         | `''` — spaces included; hidden while edited               |
| `min`, `max`                                                             | `number \| null`                                 | `null` — applied on leaving the field                     |
| `step`                                                                   | `number`                                         | `1`                                                       |
| `showButtons`                                                            | `boolean`                                        | `false`                                                   |
| `incrementLabel`, `decrementLabel`                                       | `string \| undefined`                            | `GOG_CONFIG.labels`                                       |
| `label`, `ariaLabel`, `placeholder`, `name`, `inputId`                   | `string`                                         | same as `gog-inputfield`                                  |
| `disabled`, `readonly`, `size`, `fullWidth`, `iconStart`, `iconEnd`      |                                                  | same as `gog-inputfield`                                  |
| `clearable`, `clearAriaLabel`, `floatLabel`, `floatLabelShowPlaceholder` |                                                  | same as `gog-inputfield`                                  |
| `errorMessage`, `errorDisplay`                                           |                                                  | see conventions                                           |

```html
<gog-numberfield label="Amount" formControlName="amount" currency="EUR" />
<gog-numberfield label="Weight" [(value)]="weight" [fractionDigits]="{ max: 3 }" suffix=" kg" />
<gog-numberfield
  label="Quantity"
  [(value)]="quantity"
  min="1"
  max="99"
  [fractionDigits]="0"
  showButtons
/>
```

- **Formatted at rest, plain while edited**: `€1,234.50` becomes `1234.5` under the caret. Do not add a
  pipe or a mask of your own.
- **The value follows each key, unbounded and unrounded**; `min`, `max` and `fractionDigits` settle it
  on leaving or on Enter. A value set from code is never changed, only shown rounded.
- A comma and a point both type the locale's separator. `1 234,50 €` and `1,234.50` can be pasted.
- Arrows add `step`, Page Up / Page Down ten steps, Home / End go to `min` / `max` where set.
- Takes `gogInputAddonStart` / `gogInputAddonEnd`, goes into a `gog-input-group`, and is themed by
  `--gog-input-*`: it has no tokens of its own.
- **Not for a phone, a card or a code**: those are text, for a `gog-inputfield` with a `mask`.

#### `gog-otp`

A one-time code from an SMS or an authenticator, a cell to a character (since 21.21.0).

| Input                                                                   | Type                                          | Default                                                  |
| ----------------------------------------------------------------------- | --------------------------------------------- | -------------------------------------------------------- |
| `value` (model)                                                         | `string`                                      | `''` — a string: `012345` keeps its zero                 |
| `length`                                                                | `number`                                      | `6`                                                      |
| `type`                                                                  | `GogOtpType` = `'numeric' \| 'alphanumeric'`  | `'numeric'`                                              |
| `groupSize`                                                             | `number`                                      | `0` — `3` draws `123 – 456`; the value has no dash       |
| `cellShape`                                                             | `GogOtpCellShape` = `'rectangle' \| 'square'` | `'rectangle'` — taller than wide                         |
| `masked`                                                                | `boolean`                                     | `false` — dots, for a PIN                                |
| `autocomplete`                                                          | `string`                                      | `'one-time-code'` — a phone offers the code from the SMS |
| `label`, `ariaLabel`, `name`, `inputId`, `disabled`, `readonly`, `size` |                                               | same as `gog-inputfield`                                 |
| `errorMessage`, `errorDisplay`                                          |                                               | see conventions                                          |

Output: `(gogComplete)` — the code, when the reader fills the last cell; not for a value set from code.

```html
<gog-otp label="Code from the SMS" [(value)]="code" (gogComplete)="verify($event)" />
<gog-otp label="PIN" length="4" masked autocomplete="off" formControlName="pin" />
```

- An incomplete code puts `{ gogOtp: { actual, required } }` on the form control; an empty one is
  `Validators.required`'s to judge.
- A pasted `123-456` gives `123456`.
- The cells are themed by `--gog-input-*`; `--gog-otp-gap`, `--gog-otp-cell-ratio` (a rectangle's width to
  its height), `--gog-otp-separator-color` and `--gog-otp-caret-width` are its own.

#### `gog-input-group`

Fields, buttons and text joined into one row (21.21.0). For an icon, a unit or a small button
_inside_ one field use `gogInputAddonStart`/`End` instead.

```html
<gog-input-group ariaLabel="Phone">
  <gog-select class="code" ariaLabel="Country code" [options]="codes" [(value)]="code" />
  <gog-inputfield ariaLabel="Number" [(value)]="phone" />
  <gog-button>Check</gog-button>
</gog-input-group>

<gog-input-group ariaLabel="Weight">
  <gog-inputfield ariaLabel="Weight" type="number" />
  <span gogInputGroupText>kg</span>
</gog-input-group>
```

| Input       | Type                   | Default                            | Notes                                                 |
| ----------- | ---------------------- | ---------------------------------- | ----------------------------------------------------- |
| `ariaLabel` | `string`               | `''`                               | makes the row a `role="group"`; names no field inside |
| `size`      | `GogSize \| undefined` | `'md'` (`GOG_CONFIG.control.size`) | for everything inside with no `size` of its own       |

- Takes `gog-inputfield`, `gog-select`, `gog-multiselect`, `gog-autocomplete`, `gog-datepicker`,
  `gog-button`, `[gogButton]` and text in a `gogInputGroupText`. **They must be its direct children**:
  a wrapper element takes the corners and the width meant for the control in it.
- Fields share the space evenly, buttons and text take their own. **Set one field's width with
  `flex`** (`.code { flex: 0 0 7rem; }`); `width` is not read in a flex row that shares its space.
- Every `floatLabel` works, and an error shows under its own field.
- Its rules come with `styles/index.css`.

#### `gogMask` — input masking

`input[gogMask]` (`GogMaskDirective`, from `@guildofgleks/ui/mask` or the root) formats a native
`<input>` you own to a fixed shape as it is typed. `gog-inputfield` has the same engine as its
`mask` input (above) — use that on the library's field.

| Input / output    | Type              | Default  | Notes                                                                             |
| ----------------- | ----------------- | -------- | --------------------------------------------------------------------------------- |
| `gogMask`         | `GogMask \| null` | required | a pattern, or an array of them for a value whose length varies; `null`/`''` = off |
| `gogMaskTokens`   | `GogMaskTokens`   | `{}`     | extra slot characters, or overrides of `0`, `a`, `*`                              |
| `gogMaskValue`    | `GogMaskValue`    | `'raw'`  | `'raw'` = slot characters only; `'formatted'` = the text as shown                 |
| `(gogMaskChange)` | `GogMaskState`    |          | every conformed value: `{ display, raw, complete, slots }` — for no form          |

Pattern language: `0` a digit, `a` a letter (any script), `*` a letter or digit, `\x` the literal
`x`, anything else a literal inserted as the user types. A literal shows only once a slot after it
is filled (`+38 (050`, not `+38 (050) `), except a leading run. An array —
`['0000 0000 0000 0000', '0000 0000 0000 0000 000']` — uses the first pattern with room and is
complete when any is filled exactly.

Forms: a `ControlValueAccessor` and a `Validator`, so `ngModel`/`formControl` on the same input just
work. The value written in is read as `gogMaskValue` says — raw, `'380501234567'` fills the slots
of `+00 (000) …`. Incomplete and non-empty gives `{ gogMask: { actual, required } }` (slot counts);
empty is valid (add `Validators.required`). Digits-only patterns set `inputmode="numeric"` unless
the input has one. No effect, and a dev-mode warning, on `type="number"` or `"password"`. Not in
this version: visible slot placeholders (`___-__`), numeric/currency formatting.

`formatMask(value, mask, tokens?)` formats a raw value with no control — a table cell, the server.
Types: `GogMask`, `GogMaskTokens`, `GogMaskValue`, `GogMaskState`.

```html
<input type="tel" gogMask="+00 (000) 000-00-00" [formControl]="phone" />
<input gogMask="#HHHHHH" [gogMaskTokens]="{ H: hexDigit }" [(ngModel)]="colour" />
```

#### `gog-textarea`

| Input                                                                    | Type                                                                          | Default                                        |
| ------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------- |
| `label`, `ariaLabel`, `placeholder`                                      | `string`                                                                      | `''`                                           |
| `rows`                                                                   | `number`                                                                      | `4`                                            |
| `readonly`                                                               | `boolean`                                                                     | `false`                                        |
| `maxlength`, `minlength`                                                 | `number \| null`                                                              | `null`                                         |
| `spellcheck`                                                             | `boolean \| null`                                                             | `null`                                         |
| `inputId`                                                                | `string`                                                                      | `''` → generated, same as inputfield           |
| `name`                                                                   | `string`                                                                      | `''`; native attribute on the `<textarea>`     |
| `resize`                                                                 | `GogTextareaResize \| undefined` (`'vertical'\|'horizontal'\|'both'\|'none'`) | `'vertical'`; via `GOG_CONFIG.textarea.resize` |
| `errorMessage`, `errorDisplay`, `disabled`, `size`, `fullWidth`          |                                                                               | same shape as inputfield                       |
| `clearable`, `clearAriaLabel`, `floatLabel`, `floatLabelShowPlaceholder` |                                                                               | same shape as inputfield                       |

Model: `value: string`. Method `focus(options?)`, since 21.21.0. CVA: yes.

```html
<gog-textarea label="Notes" formControlName="notes" [rows]="6" resize="vertical" />
```

#### `gog-select`

Extends the shared listbox behaviour (`GogDropdownBase`) that also backs `gog-multiselect` and
`gog-autocomplete` — placement, the append-to-body overlay, click-outside, keyboard nav, and CVA
all come from there. The panel search box (`filter`, `filterPlaceholder`, `filterPosition`,
`filterEmptyMessage`) and the chevron slot come from `GogFilterableDropdownBase` on top of it,
which only select and multiselect extend. Full shared input surface (documented once, applies to both select
and multiselect unless noted otherwise):

| Input                                                  | Type                                    | Default                                                      | Notes                                                                               |
| ------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------ | ----------------------------------------------------------------------------------- |
| `label`, `ariaLabel`, `placeholder`                    | `string`                                | `''`, `''`, `'Select...'`                                    |                                                                                     |
| `options`                                              | `readonly TOption[]`                    | `[]`                                                         | your own objects, or plain strings and numbers                                      |
| `optionLabel`                                          | accessor                                | `'name'`                                                     | path or fn                                                                          |
| `optionValue`                                          | accessor \| `null`                      | `'id'`                                                       | `null` = emit the option object                                                     |
| `optionDisabled`                                       | accessor                                | `'disabled'`                                                 |                                                                                     |
| `clearable`, `clearAriaLabel`                          |                                         | `false` (select) / `true` (multiselect), `'Clear selection'` |                                                                                     |
| `minWidth`                                             | `string \| null`                        | `null`                                                       | only with `[fullWidth]="false"`                                                     |
| `filter`                                               | `boolean \| undefined`                  | `false`                                                      | search box in the panel; via `GOG_CONFIG.dropdown.filter`                           |
| `filterPlaceholder`, `filterEmptyMessage`              | `string`                                | `'Search...'`, `'No matches'`                                |                                                                                     |
| `filterPosition`                                       | `'top' \| 'bottom' \| undefined`        | `'top'`                                                      | via `GOG_CONFIG.dropdown.filterPosition`                                            |
| `filterMatch`                                          | `((option, query) => boolean) \| null`  | `null`                                                       | custom matcher, else case-insensitive substring on the resolved label               |
| `errorMessage`, `errorDisplay`                         |                                         | `''`, `'manual'`                                             |                                                                                     |
| `size`                                                 | `GogSize \| undefined`                  | `'md'`                                                       |                                                                                     |
| `dropdownDirection`                                    | `'auto' \| 'up' \| 'down' \| undefined` | `'auto'`                                                     | `'auto'` opens down whenever the panel fits there                                   |
| `dropdownZIndex`, `dropdownWidth`, `dropdownMaxHeight` |                                         | `null`                                                       | only meaningful with `appendToBody`; a width may exceed the panel token             |
| `appendToBody`                                         | `boolean \| undefined`                  | `false`                                                      | renders the panel into `<body>` — needed inside a scroll/overflow-clipped container |
| `disabled`, `fullWidth`                                |                                         | `false`, `true`                                              |                                                                                     |
| `floatLabel`, `floatLabelShowPlaceholder`              |                                         | `'none'`, `false`                                            |                                                                                     |
| `inputId` (select/autocomplete only)                   | `string`                                | `''`                                                         |                                                                                     |
| `ripple`                                               | `boolean \| undefined`                  | `false`                                                      | press ripple; via `GOG_CONFIG.ripple.enabled`                                       |

`gog-select`-specific: `value: model<TValue>(null)`, and `virtualize: boolean | undefined` (default `false`, via `GOG_CONFIG.dropdown.virtualize`) — see below.
`virtualize: boolean | undefined` (default `false`, via `GOG_CONFIG.dropdown.virtualize`) is on
`gog-select`, `gog-multiselect` and `gog-autocomplete` alike.

`gog-multiselect`-specific additions: `value: model<TValue[]>([])`, `showControls: boolean` (default `false`, a select-all/clear row), `controlsPosition: 'top'|'bottom'` (default `'top'`), and `selectAllLabel`/`clearAllLabel` for that row's two buttons (`'Select all'`/`'Clear'`, also via `GOG_CONFIG.labels`).

CVA: yes, both. Slots (shared): `<ng-template gogDropdownChevron let-open>` (custom chevron markup;
`open` is `GogDropdownChevronContext`'s, since 21.15.0 — the library turns only its own chevron, so a
custom one draws its open state from `open`, the rule `gogAccordionChevron` follows),
`<ng-template gogDropdownOption [gogDropdownOptionTypeOf]="options" let-opt let-selected="selected" let-label="label">`
(custom option row, on all three — the `TypeOf` binding types `opt`). `gog-select` also takes
`<ng-template gogDropdownValue [gogDropdownValueTypeOf]="options" let-opt let-label="label">`, since
21.21.0: what the closed field shows for the chosen option, in place of its label. Both take `<ng-template gogDropdownFilterEnd>`,
since 21.23.0: controls of your own after the search box, shown with `filter` on; a press in it leaves the panel open. Multiselect adds `<ng-template gogMultiselectClearIcon>`.

Outputs, since 21.21.0, on every dropdown field (`gog-tree-select` too): `gogOpened: void` and
`gogClosed: void`, whatever opened or closed the panel. Load options in `gogOpened` when they are not
worth a request before.

**`dataKey: string` (default `''`), since 21.21.0, with `[optionValue]="null"`**: the property, or path to
one, that says which object a value is. Without it objects are compared by identity, and an option that a
server sent again as a new object is not shown as the chosen one. `dataKey="id"` fixes that on
`gog-select`, `gog-multiselect` and `gog-autocomplete`; what is emitted is still the whole object.

Methods (via template ref), since 21.21.0: `focus(options?)`, `openPanel()`, `closePanel()` on every
dropdown field, and, where there is a search box, `resetFilter()` and the signal `visibleOptions()` — what
the search leaves.

**`virtualize` for a list in the thousands, and only when you mean it.** Unwindowed, 10 000
options build 10 000 DOM rows to show about six: measured in Chrome that is 512ms before the panel
appears, against 21ms windowed, on the same data. Windowed, the DOM holds roughly twenty rows
whatever the count is, and the scrollbar is identical because spacers stand in for the rows that
are not there.

It is **off by default and never switched on at a row-count threshold**, which is the same call
`GOG_CONFIG.ripple.enabled` makes: a windowed list behaves differently in ways nothing about the
data predicts, so flipping it when enough rows happen to arrive works in development and surprises
in production. Set it per field, or app-wide with `GOG_CONFIG.dropdown.virtualize`.

What changes while it is on:

- **`Ctrl+F` finds only the rendered rows**, and CSS targeting `:last-child` matches the last
  _rendered_ row. Those are the two that catch people out.
- **The announced count stays honest.** `aria-setsize` and `aria-posinset` carry the real list and
  the real position, so a screen reader is told "10 000 items", not "20".
- **Scrolling a keyboard-focused row out of view hands focus back to the trigger**, because the
  row it was on no longer exists. Escape and ArrowDown both work from there. An unwindowed list
  never has to do this.
- Arrow keys move through the whole list rather than the rendered part, so ArrowUp from the
  trigger still reaches option 10 000.

All three dropdowns take it — `gog-select`, `gog-multiselect` and `gog-autocomplete`. **`gog-table`
does not**, and `[lazy]` is not a substitute: that keeps the _fetch_ small and still stamps every
row it is handed. The same distinction applies to `gog-autocomplete`'s `gogLoadMore`, and the two
compose — pair them on a long list, because neither implies the other.

On `gog-autocomplete` the focus caveat above does not apply: it is a combobox, so focus never
leaves the text field and the highlight is carried by `aria-activedescendant` either way.

**Turn `filter` on past about seven options — or order them instead.** Choice time grows with the
log of the count (`T = b · log₂(n + 1)`), so beyond roughly seven a panel stops being scanned and
starts being read. The escape is not always the filter box: the law governs _unordered_ choices,
and a list the reader can predict — alphabetical countries, ascending amounts, a familiar fixed
sequence — is one they search rather than choose from, so ordering it well is worth as much as
filtering it. Both, for a long list of neither. `GOG_CONFIG.dropdown.filter` sets this once for
the app rather than per dropdown, which is usually the right place for it.

```html
<gog-select
  label="Region"
  [options]="regions"
  optionLabel="title"
  [(value)]="regionId"
  [filter]="true"
/>

<gog-multiselect
  label="Tags"
  [options]="tags"
  [(value)]="selectedTagIds"
  [showControls]="true"
  formControlName="tags"
  errorDisplay="auto"
/>
```

#### `gog-picklist`

Two lists and the moves between them, for choosing many and putting them in order (since 21.21.0).
The value is an array, as in `gog-multiselect`: the right list is the options it names, in its
order, and the left one is the rest.

| Input                                                     | Type       | Default                                                                                             |
| --------------------------------------------------------- | ---------- | --------------------------------------------------------------------------------------------------- |
| `options`, `optionLabel`, `optionValue`, `optionDisabled` |            | same as `gog-select`                                                                                |
| `value` (model)                                           | `TValue[]` | `[]`                                                                                                |
| `dataKey`                                                 | `string`   | `''` — with `[optionValue]="null"`: the field that says which option a chosen object is, for copies |
| `sourceLabel`, `targetLabel`                              | `string`   | `'Available'`, `'Selected'` — the lists' titles; app-wide in `GOG_CONFIG.labels`                    |
| `filter`                                                  | `boolean`  | `false` — a search box over each list                                                               |
| `filterPlaceholder`, `filterEmptyMessage`, `filterMatch`  |            | same as `gog-select`                                                                                |
| `reorder`                                                 | `boolean`  | `false` — up and down buttons, and `Alt` + arrows, for the right list                               |
| `height`                                                  | `string`   | `--gog-picklist-height` — of each list, any CSS length                                              |
| `label`, `ariaLabel`, `disabled`, `size`                  |            | same as `gog-inputfield`                                                                            |
| `errorMessage`, `errorDisplay`                            |            | see conventions                                                                                     |

Output: `(valueChange)`. Slot: `gogPicklistOption`, the row in both lists, with `$implicit` (the
option), `label`, `marked` and `disabled`; bind `gogPicklistOptionTypeOf` to the same `options`.

```html
<gog-picklist
  label="Team"
  [options]="users"
  optionLabel="fullName"
  optionValue="id"
  filter
  reorder
  [(value)]="teamIds"
/>
```

- Click marks, `Ctrl`/`Shift` + click mark more, a tap toggles; a double click or `Enter` moves.
  From the keyboard: arrows, `Shift` + arrows, `Space`, `Ctrl` + `A`.
- While a list is searched, "all" is what was found, and the right list cannot be put in order.
- A disabled option stays in the list it is in. A value with no option is kept and not drawn.
- The lists stack when the component is narrower than 560px. Give it a parent with a width: it takes
  all of it and has none of its own.
- Every row is in the DOM: for thousands of options use `gog-multiselect` with `virtualize`.

#### `gog-autocomplete`

Shares `GogDropdownBase` too, but the trigger is a real `<input>` (combobox pattern,
`aria-activedescendant`), not a listbox button — so it has **no** panel search box; it
filters/searches off what's typed in the field itself.

| Input                                                                                   | Type                   | Default        | Notes                                                                                                                                    |
| --------------------------------------------------------------------------------------- | ---------------------- | -------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| _(all the shared inputs above except the panel search box's four and the chevron slot)_ |                        |                |                                                                                                                                          |
| `filterLocal`                                                                           | `boolean`              | `true`         | narrow `options` client-side as you type; turn **off** when `gogSearch` already returns a filtered server list (avoids double-filtering) |
| `minLength`                                                                             | `number \| undefined`  | `1`            | via `GOG_CONFIG.autocomplete.minLength`                                                                                                  |
| `openOnFocus`                                                                           | `boolean \| undefined` | `true`         | via `GOG_CONFIG.autocomplete.openOnFocus`                                                                                                |
| `showDropdownButton`                                                                    | `boolean \| undefined` | `false`        | a chevron button that shows the whole list and hides it, since 21.21.0; via `GOG_CONFIG.autocomplete.showDropdownButton`                 |
| `searchDebounce`                                                                        | `number \| undefined`  | `300`          | ms before `gogSearch` fires; via `GOG_CONFIG.autocomplete.searchDebounce`                                                                |
| `loading`                                                                               | `boolean`              | `false`        | shows a spinner in the trailing slot                                                                                                     |
| `emptyMessage`                                                                          | `string`               | `'No matches'` |                                                                                                                                          |
| `forceSelection`                                                                        | `boolean`              | `true`         | see note below                                                                                                                           |
| `ripple`                                                                                | `boolean \| undefined` | `false`        | press ripple; via `GOG_CONFIG.ripple.enabled`                                                                                            |

**`filter`, `filterPlaceholder`, `filterPosition` and `filterEmptyMessage` do not exist on
`gog-autocomplete`** (removed in 21.16.0; deprecated since 21.15.0). They describe a search box
inside the panel, which this control does not have, and never did anything here — binding one is
now a template compile error. Use `placeholder` and `emptyMessage`. `filterMatch` does apply.

Outputs: `gogSearch: string` (debounced query — wire your server lookup here),
`gogLoadMore: void` (panel scrolled to the end — fetch the next page).

Slots: `gogDropdownOption`; `gogDropdownChevron` for `showDropdownButton`; and, since 21.21.0,
`<ng-template gogAutocompleteFooter let-query>` (`GogAutocompleteFooterDirective`), markup under the
options that stays in sight while they scroll. `query` is the text in the field. A press in it leaves the
panel open and the caret in the field; Tab goes from the field into it, Escape comes back.

```html
<gog-autocomplete #city [options]="cities()" showDropdownButton (gogOpened)="load()">
  <ng-template gogAutocompleteFooter let-query>
    <gog-button size="sm" variant="ghost" (gogClick)="add(query); city.closePanel()"
      >Add "{{ query }}"</gog-button
    >
  </ng-template>
</gog-autocomplete>
```

The button opens whatever `options` holds and does not emit `gogSearch`, so with a server behind it load
the list in `gogOpened`.

Model: `value: TValue | null`. CVA: yes.

**With a server behind it, set `[optionValue]="null"`** and keep the whole option as the value: the field
can then show it while `options` does not hold it, before the first search or after another one (since
21.21.0). An id alone shows nothing until its option is loaded.

**`forceSelection` matters.** On (default): the field always ends up reflecting a real
selection — free-typed text that matches nothing snaps back on blur/Escape. Off: what the user
typed is itself meaningful (a create-as-you-type flow), so neither blur nor Escape touches the
text — Escape only closes the panel — and the typed text is read from `gogSearch`, not from
`value`, which clears the moment the text stops matching the selection.

```html
<gog-autocomplete
  [options]="users"
  optionLabel="profile.fullName"
  [optionValue]="null"
  [(value)]="user"
  [loading]="searching()"
  (gogSearch)="search($event)"
/>
```

#### `gog-checkbox`

| Input                                    | Type                   | Default |
| ---------------------------------------- | ---------------------- | ------- |
| `label`, `ariaLabel`                     | `string`               | `''`    |
| `size`                                   | `GogSize \| undefined` | `'md'`  |
| `indeterminate`, `disabled`, `fullWidth` | `boolean`              | `false` |
| `value`                                  | `unknown`              | unset   |

Model: `checked: boolean`. CVA: yes. Slot: `<ng-template gogCheckboxIcon>` for a custom tick
icon (the checked glyph only — the indeterminate dash is drawn by the stylesheet).

**`indeterminate` is an input, not a model.** A press changes `checked` and leaves
`indeterminate` exactly as you passed it, so the parent row of a tri-state list is computed from
its children rather than from its own presses — `[checked]="allSelected()"` plus
`[indeterminate]="someSelected()"`. Leave it hard-coded `true` and the dash never moves.

```html
<gog-checkbox label="I agree to the terms" formControlName="agree" />
```

**Group mode — several checkboxes, one array** (since 21.21.0). Give each checkbox a `value` and
bind them all to the same array-valued control; each adds or removes its own value. The form value
is the array, `checked` mirrors membership. This is PrimeNG's `<p-checkbox [value]>` with an array
model; without `value` the checkbox stays binary, as before.

```html
@for (tag of tags; track tag.id) {
<gog-checkbox [label]="tag.name" [value]="tag.id" formControlName="tagIds" />
}
```

Membership compares like `gog-select`: primitives as strings (`'1'` matches `1`), objects by
identity — bind ids rather than freshly built objects. A press emits a new array (pressed values
appended), never a mutated one. A control holding something other than an array or `null` renders
every box unchecked and warns in dev mode. Without a form, bind `[checked]`/`(checkedChange)` per
box as for any checkbox.

#### `gog-toggle`

An on/off switch (`role="switch"`) — semantically different from a checkbox ("is this setting
on", not "is this one of the things you selected").

| Input                   | Type                   | Default | Notes                                 |
| ----------------------- | ---------------------- | ------- | ------------------------------------- |
| `label`, `ariaLabel`    | `string`               | `''`    |                                       |
| `size`                  | `GogSize \| undefined` | `'md'`  | via `GOG_CONFIG.control.size`         |
| `disabled`, `fullWidth` | `boolean`              | `false` |                                       |
| `labelPosition`         | `'start' \| 'end'`     | `'end'` |                                       |
| `onLabel`, `offLabel`   | `string`               | `''`    | text rendered inside the track itself |

Model: `checked: boolean`. CVA: yes.

```html
<gog-toggle label="Notifications" formControlName="notificationsOn" onLabel="ON" offLabel="OFF" />
```

#### `gog-radio-group`

| Input                                            | Type                                                                                                  | Default                           |
| ------------------------------------------------ | ----------------------------------------------------------------------------------------------------- | --------------------------------- |
| `options`                                        | your objects, or plain strings and numbers (`GogRadioOption`'s `{ id, label, disabled? }` by default) | `[]`                              |
| `optionLabel` / `optionValue` / `optionDisabled` | property path or function                                                                             | `'label'` / `'id'` / `'disabled'` |
| `label`, `ariaLabel`, `name`                     | `string`                                                                                              | `''`                              |
| `size`                                           | `GogSize \| undefined`                                                                                | `'md'`                            |
| `disabled`, `fullWidth`                          | `boolean`                                                                                             | `false`                           |
| `orientation`                                    | `GogOrientation`                                                                                      | `'vertical'`                      |
| `errorMessage`, `errorDisplay`                   |                                                                                                       | `''`, `'manual'`                  |

Model: `value: string | number | null`. CVA: yes. `optionValue` must give a string or a number,
since that is what `value` holds; there is no `[optionValue]="null"` here as there is on select.

```html
<gog-radio-group
  [options]="[{id:'m',label:'Male'},{id:'f',label:'Female'}]"
  formControlName="gender"
/>
```

#### `gog-slider`

| Input                            | Type                              | Default                                                       |
| -------------------------------- | --------------------------------- | ------------------------------------------------------------- |
| `label`, `ariaLabel`             | `string`                          | `''`                                                          |
| `min`, `max`, `step`             | `number`                          | `0`, `100`, `1`                                               |
| `showValue`, `showThumb`         | `boolean`                         | `true`                                                        |
| `errorMessage`, `errorDisplay`   |                                   | `''`, `'manual'`                                              |
| `disabled`                       | `boolean`                         | `false`                                                       |
| `fullWidth`                      | `boolean`                         | `true` (ignored when `orientation="vertical"`)                |
| `orientation`                    | `GogSliderOrientation`            | `'horizontal'`                                                |
| `valueFormat`                    | `((v: number) => string) \| null` | `null` — readout, min/max labels and `aria-valuetext`         |
| `range`                          | `boolean`                         | `false` — two thumbs; see below                               |
| `startDisabled`, `endDisabled`   | `boolean`                         | `false` — `range` only                                        |
| `startAriaLabel`, `endAriaLabel` | `string`                          | `'Minimum'` / `'Maximum'`, prefixed by `label` or `ariaLabel` |

Models: `value: number`, and `rangeValue: GogSliderRange` (`{ start: number; end: number }`).
CVA: yes. Backed by a real `<input type="range">` (rotated via `writing-mode` for vertical), so
dragging/touch/keyboard all come from the platform.

```html
<gog-slider label="Volume" [min]="0" [max]="100" formControlName="volume" />
```

**Range mode.** `[range]="true"` puts a second thumb on the track and switches which model is
live: bind `[(rangeValue)]` instead of `[(value)]`. The two models are **mutually exclusive** —
`value` is ignored while `range` is on, `rangeValue` while it is off. A form control works in both
modes and carries whichever is live: a `number`, or a `GogSliderRange` (`{ start, end }`) in range
mode.

```html
<gog-slider label="Price" [range]="true" [(rangeValue)]="price" startAriaLabel="Lowest" />
<gog-slider label="Price" [range]="true" [formControl]="priceRange" />
```

Each thumb needs its own accessible name, because one `<label>` cannot be associated with two
inputs through `for`; unset, they fall back to `'Minimum'`/`'Maximum'` prefixed with `label`, or
with `ariaLabel` when there is no label (`'Price Minimum'`). `startDisabled`/`endDisabled` pin one
end while the other stays movable — they are ORed with `disabled` rather than overriding it, and
unlike it they do not dim the whole control or cut pointer events over the track, which would
take the still-enabled thumb with them.

#### `gog-file-upload`

Choosing files, by the system picker or by a drop. **It does not upload**: it holds `File` objects
in `value` (and a form control); sending them is your app's.

```html
<gog-file-upload
  label="Attachments"
  hint="PDF or images, up to 5 MB"
  accept=".pdf,image/*"
  [maxSize]="5 * 1024 * 1024"
  [maxFiles]="3"
  multiple
  [formControl]="attachments"
  (gogReject)="onRejected($event)"
/>
```

| Input / model                  | Type                           | Default    |
| ------------------------------ | ------------------------------ | ---------- |
| `value`                        | `File[]` (model; and CVA)      | `[]`       |
| `multiple`                     | `boolean`                      | `false`    |
| `accept`                       | `string` (native syntax)       | `''`       |
| `maxSize`                      | `number \| null` (bytes)       | `null`     |
| `maxFiles`                     | `number \| null`               | `null`     |
| `label` / `hint` / `ariaLabel` | `string`                       | `''`       |
| `errorMessage`                 | `string`                       | `''`       |
| `errorDisplay`                 | `GogErrorDisplay \| undefined` | `'manual'` |
| `disabled`                     | `boolean`                      | `false`    |
| `size`                         | `GogSize`                      | `'md'`     |

Output `gogReject: GogFileRejection[]` — `{ file, reason: 'type' | 'size' | 'count' }` for every
file a pick or drop refused.

- **`accept` is enforced, not only passed to the picker.** The native attribute filters the
  operating system's dialog and nothing else — a reader can switch it to "All files", and a dropped
  file is never checked against it. The component checks every file, picked or dropped, against
  `accept`, `maxSize` and `maxFiles` (which counts files already chosen). `gogFileMatchesAccept(file,
accept)` is exported for the same check elsewhere.
- **`multiple`** takes several files at once, chosen or dropped, and adds each pick to the last. Without it
  the field holds one file, and a new one replaces it.
- **The real `<input type="file">` is the control**, laid over the zone: it is focusable, named by
  `label` (or `ariaLabel`), described by `hint` and the error, and opens with Enter or Space.
- A polite live region says what happened ("2 files added", "setup.exe was not added: its type is
  not accepted"); removing a file moves focus to the next remove button, or the input. Words come
  from `GOG_CONFIG.labels`: `fileDrop` (and `fileDropOne`, without `multiple`), `fileBrowse`, and the formatters `fileRemove(name)`,
  `filesAdded(count)`, `fileRejected(name, reason)`.

#### `gog-rating`

A score out of a few stars, to give or to show.

```html
<gog-rating label="Your rating" clearable [formControl]="score" />
<gog-rating readonly [value]="product.averageRating" />
```

| Input / model         | Type                              | Default                            |
| --------------------- | --------------------------------- | ---------------------------------- |
| `value`               | `number \| null` (model; and CVA) | `null`                             |
| `max`                 | `number`                          | `5`                                |
| `readonly`            | `boolean`                         | `false`                            |
| `allowHalf`           | `boolean`                         | `false`                            |
| `clearable`           | `boolean`                         | `false`                            |
| `label` / `ariaLabel` | `string`                          | `''`                               |
| `errorMessage`        | `string`                          | `''`                               |
| `errorDisplay`        | `GogErrorDisplay \| undefined`    | `'manual'`                         |
| `disabled`            | `boolean`                         | `false`                            |
| `size`                | `GogSize \| undefined`            | `'md'` (`GOG_CONFIG.control.size`) |

- **Interactive, it is a radio group** — the stars are drawn over native radios, so it is one tab
  stop, the arrow keys move the rating, and each star is read as "3 stars". The pointer previews
  the score a press would give. `null` means not rated.
- **`allowHalf`** (since 21.21.0): each star's leading half is a score of its own, so the reader can give
  3.5, and an arrow key moves by half. A half is half as wide to press: prefer `size="lg"` on a phone.
- **`clearable`**: a press on the chosen star, or Space on it, sets `null`. Off, a rating once given
  can only change.
- **`readonly` is a picture, not a control**: one `role="img"` named "Rated 4.7 out of 5" (with
  `label` in front when there is one). The value may be fractional; the stars draw to the nearest
  half, mirrored under `dir="rtl"`, and the name keeps the real number. Use it for a displayed
  average, not `disabled`.
- Words come from `GOG_CONFIG.labels`: the formatters `ratingStar(value, max)` and
  `ratingValue(value, max)` (`value` is `null` when not rated).

#### `gog-datepicker` / `gog-calendar`

**Import from `@guildofgleks/ui/datepicker`** — `GogDatepickerComponent`, `GogCalendarComponent`, `GogCalendarDay`, `GogDatePrecision` and `GogDatepickerValue`; the date
helpers (`formatDate`, `parseDate`, …) and `GogDateRange` stay in the root. **The root does not export them** (it did,
deprecated, until 21.13.0), which is what lets a route that loads them lazily keep their code out of
the initial bundle. Their dependencies from the root — buttons, icons, scroll, and for the table
the paginator and select — still land wherever the root does.

`gog-datepicker` is a field + panel; `gog-calendar` is the month grid alone (what `inline` mode
renders). Native `Date` only — no date library, no adapter.

**`gog-calendar` is a date picker's grid, not an event calendar.** It picks a day, a range or a
time; it has no week or day view and nothing that places events on dates. A booking screen, a
schedule or a month of appointments wants `gog-scheduler` (`@guildofgleks/ui/scheduler`, since
21.20.0), not this component bent into one.

| Input                                                 | Type                                          | Default                       | Notes                                                                                      |
| ----------------------------------------------------- | --------------------------------------------- | ----------------------------- | ------------------------------------------------------------------------------------------ |
| `inputId`, `label`, `ariaLabel`, `placeholder`        | `string`                                      | `''`                          |                                                                                            |
| `selectionMode`                                       | `GogDateSelectionMode` (`'single'\|'range'`)  | `'single'`                    |                                                                                            |
| `precision`                                           | `GogDatePrecision` (`'day'\|'month'\|'year'`) | `'day'`                       | what is picked — see below (21.21.0)                                                       |
| `min`, `max`                                          | `Date \| null`                                | `null`                        |                                                                                            |
| `highlightedDates`                                    | `((date: Date) => boolean) \| null`           | `null`                        | days to wash with the range colour; picking is unchanged (21.21.0)                         |
| `disabledDates`                                       | `((date: Date) => boolean) \| null`           | `null`                        | predicate, not a list                                                                      |
| `defaultMonth`                                        | `Date \| null`                                | `null`                        | which month opens when nothing is selected                                                 |
| `numberOfMonths`                                      | `number`                                      | `1`                           | `2` is what makes a range picker usable                                                    |
| `showTime`, `hourFormat`, `minuteStep`, `showSeconds` |                                               | `false`, `'24'`, `1`, `false` |                                                                                            |
| `showTodayButton`                                     | `boolean`                                     | `true`                        | **selects** today                                                                          |
| `showThisMonthButton`                                 | `boolean`                                     | `false`                       | only moves the _view_, leaves selection alone                                              |
| `format`                                              | `string \| null`                              | `null`                        | display/parse pattern (`'dd.MM.yyyy'`); derived from `precision` and `showTime` when unset |
| `locale`                                              | `string \| undefined`                         | `'en-US'`                     | via `GOG_CONFIG.datepicker.locale`                                                         |
| `firstDayOfWeek`                                      | `number \| undefined`                         | locale's own                  | via `GOG_CONFIG.datepicker.firstDayOfWeek`                                                 |
| `timeZone`                                            | `string \| undefined`                         | the browser's own             | IANA name, via `GOG_CONFIG.datepicker.timeZone` — see below (21.20.0)                      |
| `allowTextInput`                                      | `boolean`                                     | `true`                        | typed text parsed against `format`; unparseable drafts don't clear the value               |
| `inline`                                              | `boolean`                                     | `false`                       | renders the calendar with no field/panel                                                   |
| `disabled`, `fullWidth`                               |                                               | `false`, `true`               |                                                                                            |
| `clearable`, `clearAriaLabel`                         |                                               | `false`, `'Clear date'`       |                                                                                            |
| `errorMessage`, `errorDisplay`, `size`                |                                               | `''`, `'manual'`, `'md'`      |                                                                                            |
| `floatLabel`, `floatLabelShowPlaceholder`             |                                               | `'none'`, `false`             |                                                                                            |
| `appendToBody`, `dropdownDirection`, `dropdownZIndex` |                                               | `false`, `'auto'`, `null`     |                                                                                            |
| `openCalendarLabel`                                   | `string \| undefined`                         | `'Open calendar'`             | the field's calendar button; via `GOG_CONFIG.labels.openCalendar`                          |

Model: `value: Date | GogDateRange | null` (`GogDateRange = { start: Date | null; end: Date | null }`).
CVA: yes. Output: `gogDateSelect: GogDatepickerValue` (since 21.15.0) — a selection made in the
calendar is **complete**: a day in single mode, both ends of a range. `valueChange` also fires for
a half-picked range and for typed text; bind `gogDateSelect` for "the user has finished choosing".

Labels: `todayLabel`, `thisMonthLabel`, `previousMonthLabel`, `nextMonthLabel`,
`previousYearLabel`, `nextYearLabel`, `hoursLabel`, `minutesLabel`, `secondsLabel` — the same nine
as `gog-calendar`, handed to the calendar inside the field (all nine since 21.15.0; before, only the
first two). Unset, each resolves through `GOG_CONFIG.labels`.

**`locale` formats dates; it translates nothing.** Month and weekday names, the date order and the
first day of the week follow `locale` (`Intl`), but the buttons and screen-reader names —
"Today", "This month", "Open calendar", "Clear date", the month/year arrows — are English until
`GOG_CONFIG.labels` says otherwise. An app in another language sets both, once, at the root:

```ts
provideGogConfig({
  datepicker: { locale: 'de-DE' },
  labels: { today: 'Heute', thisMonth: 'Dieser Monat', openCalendar: 'Kalender öffnen' },
});
```

The full list of keys is in [`labels` — translating the library](#labels--translating-the-library).

`gog-calendar` (usable standalone) takes most of the same date/range/time inputs directly, plus
`gogDateSelect: output<GogDatepickerValue>()` fired only on a _complete_ selection. It resolves
`locale` and `firstDayOfWeek` from `GOG_CONFIG.datepicker` itself, so a standalone calendar
honours an app-wide locale without being handed one; its navigation, shortcut and time labels
(`todayLabel`, `thisMonthLabel`, `previousMonthLabel`, `nextMonthLabel`, `previousYearLabel`,
`nextYearLabel`, `hoursLabel`, `minutesLabel`, `secondsLabel`) resolve through
`GOG_CONFIG.labels` the same way.

**Several separate days** (21.21.0) are `gog-calendar` only: `selectionMode="multiple"` with the model
`dates: readonly Date[]`, earliest first. A press adds a day and a second press takes it back; `value`,
`gogDateSelect` and the time section are not used. `gog-datepicker` has no such mode.

```html
<gog-calendar selectionMode="multiple" [(dates)]="days" />
```

**Months and years** (21.21.0). The title over the days is a button: it opens the year's months,
and the year over those opens a decade of years. That is a way around the calendar and picks
nothing. To pick a month or a year, set `precision`:

```html
<gog-datepicker label="Period" precision="month" [(value)]="month" />
```

- **The value is still a `Date`**: the first day of the month or year, at midnight. **A range's `end`
  is the first day of its last month too**, so filter up to the end of that month, not up to `end`.
- The field shows and reads `MM.yyyy` or `yyyy`. An app's `GOG_CONFIG.datepicker.format` gives the
  order and the separator (`MM/dd/yyyy` becomes `MM/yyyy`); a `format` on the field is used as it is.
- `min` and `max` count by whole months or years, and `disabledDates` is asked about the first day.
  `showTime`, `numberOfMonths` and `showThisMonthButton` have no effect, and the "Today" button
  reads "This month" or "This year".

**Time zone** (21.20.0). `timeZone` — on either component, or once as
`GOG_CONFIG.datepicker.timeZone` — is an IANA name (`'Europe/Berlin'`, `'UTC'`) the field and the
grid read and write in. Unset, it is the browser's own zone, exactly as before. **Every `Date` in
or out is still a real instant**: the field shows `value` on that zone's clock, a pick or a typed
time sets the moment that clock time means there, and "today", `min`, `max` and `defaultMonth` are
read there too. `disabledDates` is asked about the instant each day _starts_ in the zone, so read
its fields with `gogToZonedTime(date, zone)` rather than `date.getDay()`. A wall time the zone
skips (02:30 on a spring-forward night) lands that far later; one it passes twice takes the
earlier instant — `Temporal`'s `'compatible'`. An unknown name warns once in dev mode and falls
back to the browser zone. A fixed zone also makes server and browser render the same "today".

**Keyboard.** From the field, <kbd>↓</kbd> or <kbd>Enter</kbd> opens the panel and
<kbd>Escape</kbd> closes it — from anywhere inside it, the calendar button and the day grid
included, and focus returns to the field. In the grid the arrows move by a day and by a week,
<kbd>Home</kbd>/<kbd>End</kbd> go to the ends of the week, <kbd>PageUp</kbd>/<kbd>PageDown</kbd>
change the month and with <kbd>Shift</kbd> the year, and <kbd>Enter</kbd> or <kbd>Space</kbd>
picks. The 42 cells are one tab stop, not 42. Over months and years the arrows
move by one and by a row, and <kbd>PageUp</kbd>/<kbd>PageDown</kbd> change the year or the decade.

Also exported for direct reuse: `formatDate(date, pattern)`, `parseDate(text, pattern)`, and a
family of date-math helpers (`addDays`, `addMonths`, `isSameDay`, `isWithinBounds`, …) from
`date-utils`. Since 21.20.0, also `gogToZonedTime(date, zone)` — a `Date` whose local fields read
`date` on `zone`'s clock — and its inverse `gogFromZonedTime(wall, zone)`.

**Sizing.** `gog-calendar` caps itself at its own month grid — you do not need to give it a
width. `--gog-calendar-max-width` (default `max-content`) is the cap, and it covers the size
variants, `numberOfMonths`, `showTime` and wider locales on its own; set it to `100%` for a
calendar that fills its container. This is also what sizes `inline` mode, because `inline` is
`gog-calendar` with a border and nothing else. The dropdown panel is separate:
`--gog-datepicker-panel-width`, also `max-content`. At `xsm` and `sm` the weekday row draws the
locale's narrow form (`S M T …`), since a short name outgrows a 24px or 28px column; at every size
each column header carries the whole day as its `aria-label` (since 21.15.1).

```html
<gog-datepicker label="Birth date" [(value)]="birthDate" [max]="today" />
<gog-datepicker selectionMode="range" [(value)]="stayRange" [numberOfMonths]="2" />
```

### Display, feedback & status

#### `gog-icon`

| Input        | Type                  | Default                                            |
| ------------ | --------------------- | -------------------------------------------------- |
| `name`       | `GogIconName`         | `'close'`                                          |
| `template`   | `TemplateRef \| null` | `null` — custom markup instead of the built-in SVG |
| `title`      | `string`              | `''`                                               |
| `ariaHidden` | `boolean`             | `true`                                             |

Decorative by default. `[ariaHidden]="false"` makes it a named image — `role="img"` and
`aria-label` from `title`, else from `name` — for an icon that carries meaning no text beside it
repeats. Inside a button with no text, name the button instead (`ariaLabel` on `gog-button`).

The package ships **143** glyphs (`GogBuiltinIconName`), all from [Lucide](https://lucide.dev)
and inlined so the package keeps zero runtime dependencies:

| Group                | Names                                                                                                                                                                                                                                                                   |
| -------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chevrons & arrows    | `chevron-up`, `chevron-down`, `chevron-left`, `chevron-right`, `arrow-left`, `arrow-right`                                                                                                                                                                              |
| Confirm & dismiss    | `check`, `close`, `checkbox`, `checkbox-checked`                                                                                                                                                                                                                        |
| Status               | `success`, `error`, `warning`, `info`                                                                                                                                                                                                                                   |
| Sorting              | `sort`, `sort-up`, `sort-down`, `filter`                                                                                                                                                                                                                                |
| Actions              | `search`, `plus`, `minus`, `trash`, `pencil`, `copy`, `download`, `upload`, `refresh`, `rotate`, `external-link`                                                                                                                                                        |
| Chrome               | `menu`, `more-horizontal`, `more-vertical`, `settings`                                                                                                                                                                                                                  |
| Objects & state      | `user`, `lock`, `mail`, `calendar`, `clock`, `eye`, `eye-off`, `star`, `star-filled`                                                                                                                                                                                    |
| Navigation & layout  | `home`, `arrow-up`, `arrow-down`, `arrow-up-right`, `chevrons-left`, `chevrons-right`, `chevrons-up`, `chevrons-down`, `chevrons-up-down`, `log-in`, `log-out`, `grid`, `list`, `dashboard`, `layers`, `sliders`, `drag`, `maximize`, `minimize`, `zoom-in`, `zoom-out` |
| More actions         | `save`, `share`, `link`, `send`, `printer`, `archive`, `bookmark`, `flag`, `pin`, `undo`, `redo`, `clipboard`, `power`                                                                                                                                                  |
| Files & media        | `file`, `file-text`, `file-plus`, `folder`, `folder-open`, `folder-plus`, `paperclip`, `image`, `camera`, `video`, `mic`, `play`, `pause`, `volume`, `volume-off`, `cloud`, `database`, `code`, `terminal`                                                              |
| Communication        | `bell`, `bell-off`, `message`, `inbox`, `phone`, `at-sign`, `globe`, `map-pin`                                                                                                                                                                                          |
| People & status      | `users`, `user-plus`, `heart`, `thumbs-up`, `thumbs-down`, `help`, `ban`, `shield`, `shield-check`, `key`, `unlock`, `history`, `hourglass`, `zap`, `sparkles`, `lightbulb`                                                                                             |
| Commerce & data      | `shopping-cart`, `credit-card`, `wallet`, `tag`, `gift`, `package`, `truck`, `building`, `briefcase`, `percent`, `chart-bar`, `chart-pie`, `trending-up`, `trending-down`, `activity`                                                                                   |
| Appearance & devices | `sun`, `moon`, `monitor`, `smartphone`, `wifi`, `wifi-off`, `book-open`, `graduation-cap`                                                                                                                                                                               |

A few names are shorter than Lucide's own, for the word an app reaches for: `home` (Lucide's
`house`), `grid` (`layout-grid`), `dashboard` (`layout-dashboard`), `sliders`
(`sliders-horizontal`), `drag` (`grip-vertical`), `share` (`share-2`), `undo`/`redo` (`undo-2`/
`redo-2`), `maximize`/`minimize` (`maximize-2`/`minimize-2`), `volume`/`volume-off` (`volume-2`/
`volume-x`), `message` (`message-square`), `help` (`circle-help`), `unlock` (`lock-open`),
`building` (`building-2`), `chart-bar` (`chart-column`).

`star` / `star-filled` is the one outline/filled pair, for a rating or favourite **toggle** —
the same reason `checkbox` / `checkbox-checked` exists. The set is otherwise outline-only on
purpose; a blanket solid duplicate of every glyph would double the payload for a distinction
almost nothing needs. If you want a filled variant of something else, register it with
`provideGogIcons`.

`Object.keys(ICON_DEFS)` is the runtime list, if you need to enumerate them (an icon picker, a
gallery). Do not hand-copy the names into an array — that is what goes stale.

**Most glyphs load on first use** (since 21.21.0). The 39 that library components draw themselves
— chevrons, `close`, `check`, the statuses, the sort arrows, the password eye — ship with every
component. The other 103 are in a chunk of their own, which `gog-icon` loads the first time
it is asked for one of them, so an app that never names one never downloads them (about 5.5 kB
over the wire). What that means in practice:

- **Server rendering is unaffected.** The server waits for the glyphs, the HTML carries the
  `<svg>`, and hydration keeps it on screen while the client fetches the chunk.
- **Without SSR, such an icon appears one chunk request after the first render.** To draw every
  built-in immediately, register them eagerly — `provideGogIcons(ICON_DEFS)` with `ICON_DEFS`
  imported from `@guildofgleks/ui/icons`. Any static import of `ICON_DEFS` makes the set eager.
- **In unit tests**, `await fixture.whenStable()` waits for the chunk like any pending work; a
  synchronous `detectChanges()` alone sees such an icon empty.
- **An unknown name** is reported (the dev-mode warning) once the catalogue has arrived and does
  not have it.

```html
<gog-icon name="calendar" />
```

##### Registering your own icons — `provideGogIcons(...)`

`name` is typed `GogIconName = GogBuiltinIconName | (string & {})`: the built-ins autocomplete,
and any name you register is accepted. **This is the supported way to use your own icon set** —
prefer it over the `template` input, which costs an `<ng-template>` at every use site and is for
one-offs.

```ts
// app.config.ts
import { provideGogIcons } from '@guildofgleks/ui';

providers: [
  provideGogIcons({
    cart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">…</svg>',
    rocket: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">…</svg>',
  }),
];
```

```html
<gog-icon name="cart" />
<gog-tag iconName="cart">In basket</gog-tag>
<!-- works anywhere an icon *name* is taken -->
```

- **Registered names win over built-ins of the same name** — that is how you replace the
  library's checkmark or chevrons across every component at once, without touching any of them.
- **Nested `provideGogIcons(...)` layers onto the parent set** rather than replacing it, the same
  as `provideGogConfig`: a lazy route can register only what it uses.
- **An unknown name renders nothing and warns in dev mode; it never throws.** An icon is
  decoration — failing the render over a typo would be the worse outcome.
- **`GOG_ICONS`** is the `InjectionToken<Readonly<Record<string, string>>>` behind it, exported
  for the one case `provideGogIcons` does not cover: reading the registered set back
  (`inject(GOG_ICONS)`) to enumerate it in an icon picker. Provide it through
  `provideGogIcons(...)` rather than directly — the helper is what layers a child injector's
  icons onto the parent's instead of replacing them.
- **Write the SVG for inheritance:** a `viewBox`, `stroke="currentColor"` (or `fill`), and no
  width/height — `gog-icon` drives size and stroke width from the `--gog-icon-*` tokens, so a
  registered icon scales and colours like a built-in.
- **Security:** the markup is inserted with `bypassSecurityTrustHtml` (Angular's HTML sanitizer
  strips SVG, so there is no alternative). That is fine for static icon markup you authored;
  **never** build a registered icon string from user input or fetch it at runtime unsanitized.

#### `[gogButton]` — the link-flavoured button

`gog-button` renders its own `<button>`, so it can never _be_ a link. `[gogButton]` inverts that:
the element stays yours and the directive only gives it the look.

```html
<a gogButton routerLink="/pricing">See pricing</a>
<a gogButton variant="ghost" href="https://example.com" target="_blank" rel="noreferrer">Docs</a>
<button gogButton variant="outline" size="sm" type="submit">Save</button>
<a gogButton fullWidth routerLink="/checkout">Checkout</a>
```

| Input       | Type                     | Default                                  |
| ----------- | ------------------------ | ---------------------------------------- |
| `variant`   | `GogVariant`             | `'primary'`                              |
| `severity`  | `GogSeverity`            | `'accent'`; same as `gog-button`         |
| `size`      | `GogSize \| undefined`   | `'md'`; via `GOG_CONFIG.control.size`    |
| `fullWidth` | `boolean` (bare attr ok) | `false`                                  |
| `ripple`    | `boolean \| undefined`   | `false`; via `GOG_CONFIG.ripple.enabled` |

Selector is `a[gogButton], button[gogButton]` — deliberately not a bare `[gogButton]`, because on
a `<div>` the result looks like a button and is invisible to the keyboard and to assistive tech.

**Which to reach for.** `gog-button` for a button that acts on the page: it owns `loading` (a
centred spinner it projects), `debounce` click throttling and the `gogClick` output, none of which
a bare element can provide. `[gogButton]` when the element must be a link, or when you need to
keep directives of your own on it — `routerLink`, `href`, `target`, `download`, `type="submit"`
and anything else keep working because they were never brokered through an input in the first
place. That is also why the library still has no `@angular/router` dependency.

**Never `<gog-button routerLink>` or `<gog-button href>`.** It half-works, which is worse than
failing: `href` on the custom element does nothing, and Angular's `RouterLink`, finding no anchor,
puts `tabindex="0"` on the host — a second, nameless tab stop in front of the real button — and
navigates on click with no link semantics and no "open in new tab". In dev mode `gog-button` warns
when its host carries `href`, `routerLink` or `tabindex` (since 21.21.0). Write
`<a gogButton routerLink="…">`.

Two things it deliberately does not do: no `disabled` on an `<a>` (there is no such thing — drop
the `href` or render a real `<button>`), and no loading state (the spinner is a projected child a
directive cannot add without taking over the element's content).

#### `gog-avatar`

A person or an entity as a picture, with a fallback: **picture → initials → icon**. Use it rather
than an `<img>`: a missing or broken picture shows the initials instead of the browser's
broken-image glyph — including a picture that failed before hydration on a server-rendered page.

| Input        | Type                                     | Default                           |
| ------------ | ---------------------------------------- | --------------------------------- |
| `src`        | `string \| null`                         | `null`                            |
| `name`       | `string`                                 | `''`                              |
| `initials`   | `string \| undefined`                    | `undefined` — derived from `name` |
| `iconName`   | `GogIconName`                            | `'user'`                          |
| `size`       | `GogSize`                                | `'md'`                            |
| `shape`      | `GogAvatarShape` (`'circle'\|'rounded'`) | `'circle'`                        |
| `decorative` | `boolean`                                | `false`                           |

No outputs. Initials are the first grapheme of the first and the last word of `name`, upper-cased
("Ada King Lovelace" → `AL`); `gogAvatarInitials(name)` is exported if you need the same rule
elsewhere. While a slow `src` loads, the initials show under it, so nothing moves when it lands.

```html
<gog-avatar name="Ada Lovelace" [src]="user.photoUrl" />
<gog-avatar name="Acme Inc." initials="AC" shape="rounded" size="lg" />
<gog-avatar name="Ada Lovelace" size="sm" decorative /> Ada Lovelace
```

**Accessibility.** With a `name` it is `role="img"` named by it, once — the picture inside is
`alt=""` and the letters are hidden. Set `decorative` when the name is already written beside it;
an avatar with no `name` is decorative on its own. **An avatar that opens something is not a
button**: put it inside a `gog-button` (or `gogMenuTrigger`), name the button, and make the avatar
`decorative`.

**Sizes** are the skeleton circle's (`--gog-skeleton-circle-size-*`: 24/32/48/64/96px), so
`<gog-skeleton shape="circle" [size]>` is its loading placeholder and swaps for it without moving
anything. `--gog-avatar-size` overrides the diameter on one instance. **Status** is `gogBadge` on
the avatar — no `status` input; on a circle the badge sits on the circle rather than in the empty
corner of its box, and its text reaches a screen reader as the avatar's description.

#### `gog-avatar-group`

A row of overlapping `gog-avatar`s, with a `+N` for the ones past `max`. Project the avatars; each
keeps its own inputs.

| Input       | Type                  | Default                     |
| ----------- | --------------------- | --------------------------- |
| `max`       | `number \| null`      | `null` — draw every avatar  |
| `size`      | `GogSize`             | `'md'`                      |
| `ariaLabel` | `string \| undefined` | `undefined` — names the row |

```html
<gog-avatar-group [max]="4" size="sm" ariaLabel="Assignees">
  @for (person of assignees; track person.id) {
  <gog-avatar [name]="person.name" [src]="person.photoUrl" />
  }
</gog-avatar-group>
```

- **`max` counts the `+N` avatar**: seven avatars at `max="4"` draw three and `+4`, so the row's
  width is known from `max`. The ones not drawn are `display: none` — out of the accessibility tree
  — and the `+N` is named for them: "4 more", from `GOG_CONFIG.labels.moreAvatars`
  (`(count) => string`). Past 99 it draws `99+`; the name keeps the exact count.
- **The group's `size` wins** over each avatar's own: it sets `--gog-avatar-size` on itself, and
  the avatars inherit it.
- **It is `role="group"`**; give it an `ariaLabel` saying what the people are to the content.
- **The ring between avatars is the page background** (`--gog-avatar-group-ring-color`). On a card
  or a panel, set it to that surface: `style="--gog-avatar-group-ring-color: var(--gog-surface-color)"`.

#### `gog-badge`

A count, a short mark or a dot in a line of text: a heading, a tab, a table cell (since 21.21.0).

| Input       | Type                                                                    | Default                               |
| ----------- | ----------------------------------------------------------------------- | ------------------------------------- |
| `value`     | `string \| number \| null \| undefined`                                 | `null`                                |
| `variant`   | `GogBadgeVariant` (`'success'\|'danger'\|'warning'\|'info'\|'neutral'`) | `'danger'`                            |
| `size`      | `GogSize`                                                               | `'md'` — 24px                         |
| `max`       | `number`                                                                | `99` — beyond this, renders `99+`     |
| `dot`       | `boolean`                                                               | `false` — bare dot, one size          |
| `ariaLabel` | `string`                                                                | `''` — read out in place of the value |

```html
<h2>Orders <gog-badge [value]="orders()?.length" variant="neutral" /></h2>
<gog-badge value="NEW" variant="success" />
<gog-badge dot variant="warning" ariaLabel="Unsaved changes" />
```

**A zero is shown**, unlike `[gogBadge]`; `null`, `undefined` and `''` show nothing and take no room.
Use `variant="neutral"` for a plain count: the default is red, for one that needs attention. To pin a
badge to a button or an avatar use `[gogBadge]`, below; to say a status in words use `gog-tag`.

#### `[gogBadge]` — directive, not a component

Decorates an existing element (a button, an icon, an avatar) with a count/status dot — it never
wraps its host.

| Input            | Type                                                                        | Default                          |
| ---------------- | --------------------------------------------------------------------------- | -------------------------------- |
| `gogBadge`       | `string \| number \| null`                                                  | `null` — the content             |
| `badgePosition`  | `GogBadgePosition` (`'top-end'\|'top-start'\|'bottom-end'\|'bottom-start'`) | `'top-end'`                      |
| `badgeVariant`   | `GogBadgeVariant`                                                           | `'danger'`                       |
| `badgeDot`       | `boolean`                                                                   | `false` — bare dot, no text      |
| `badgeMax`       | `number`                                                                    | `99` — beyond this, renders `N+` |
| `badgeHidden`    | `boolean`                                                                   | `false`                          |
| `badgeAriaLabel` | `string`                                                                    | `''`                             |

Renders **nothing** when the value is `0`, `null` or empty and `badgeDot` is off — "0" badges
are impossible by design.

**What a screen reader hears.** On a focusable host (`<button gogBadge>`, `a[gogButton]`) the
badge text — or `badgeAriaLabel` in its place — is part of the host's name: "Inbox 12 unread".
On a host whose focusable element is _inside_ it, like `gog-button`, the badge describes that
element through `aria-describedby` instead: "Inbox, button, 12 unread". On a host whose children are
not read — `role="img"`, which a named `gog-avatar` is — it describes the host itself the same way:
"Ada Lovelace, image, 3". On a host with nothing focusable in it the badge is plain text after the
host's own — and inside a decorative
`gog-icon`, which is `aria-hidden`, nothing is said at all, so put a count on the control it
belongs to rather than on its icon.

```html
<gog-button gogBadge="12" badgeAriaLabel="12 unread">Inbox</gog-button>
<gog-icon name="info" gogBadge badgeDot />
```

#### `gog-split-button`

Since 21.21.0. A main action, and beside it a small button that opens a menu of the others:

```html
<gog-split-button [menu]="more" (gogClick)="save()">Save</gog-split-button>

<gog-menu #more ariaLabel="Other ways to save">
  <button gogMenuItem (click)="saveAndClose()">Save and close</button>
</gog-menu>
```

| Input       | Type                              | Default                                    | Notes                                                           |
| ----------- | --------------------------------- | ------------------------------------------ | --------------------------------------------------------------- |
| `menu`      | `GogMenuComponent` (required)     |                                            | opens under the small button, growing towards the main one      |
| `variant`   | `GogVariant`                      | `'primary'`                                | as on `gog-button`                                              |
| `severity`  | `GogSeverity`                     | `'accent'`                                 | as on `gog-button`                                              |
| `size`      | `GogSize`                         | `'md'`, via `GOG_CONFIG.control.size`      |                                                                 |
| `disabled`  | `boolean`                         | `false`                                    | both buttons                                                    |
| `loading`   | `boolean`                         | `false`                                    | a spinner on the main one, and neither answers                  |
| `fullWidth` | `boolean`                         | `false`                                    |                                                                 |
| `joined`    | `boolean`                         | `false`                                    | no gap between the two; an outlined pair shares one line anyway |
| `type`      | `'button' \| 'submit' \| 'reset'` | `'button'`                                 | the main button's                                               |
| `ariaLabel` | `string \| null`                  | `null`                                     | the main button's name, when its content is not one             |
| `menuLabel` | `string`                          | `labels.splitButtonMenu`, `'More options'` | the second button's name                                        |

Output: `gogClick` — the main button. The menu's items have their own `(click)`.

Tokens: `--gog-split-button-radius`, `-divider-width`, `-toggle-padding`; everything else is `--gog-button-*`.

#### `gog-chip`

| Input                          | Type                                | Default               |
| ------------------------------ | ----------------------------------- | --------------------- |
| `size`                         | `GogSize`                           | `'md'`                |
| `shape`                        | `GogTagShape` (`'rounded'\|'pill'`) | `'rounded'`           |
| `disabled`, `clickable`        | `boolean`                           | `false`, `true`       |
| `selected`                     | `boolean \| null` (two-way)         | `null` — see below    |
| `removable`                    | `boolean`                           | `false`               |
| `fullWidth`                    | `boolean`                           | `false`               |
| `ariaLabel`, `removeAriaLabel` | `string`                            | `''`, `'Remove chip'` |
| `avatarUrl`, `avatarAlt`       | `string \| null` / `string`         | `null`, `''`          |

The avatar is a `gog-avatar` at the chip's own size: a URL that fails shows the initials of
`avatarAlt` (or the person icon without it) rather than a broken image. No `avatarAlt` keeps it
decorative, as `alt=""` did.

| `iconName` | `GogIconName \| null` | `null` |
| `ripple` | `boolean \| undefined` | `false`; via `GOG_CONFIG.ripple.enabled` |

Outputs: `gogClick: MouseEvent | KeyboardEvent`, `gogRemove: void`.

```html
<gog-chip [avatarUrl]="user.photo" [removable]="true" (gogRemove)="removeUser(user)"
  >{{ user.name }}</gog-chip
>
```

**`selected` makes it a filter chip** (21.9.0) — a chip you toggle on and off rather than press.
It is tri-state, and `null` is the default so nothing about an existing chip changes: no
`aria-pressed`, no selected look, activation only emits `gogClick`. Set it to `false` and the chip
is a toggle that is off (`aria-pressed="false"` — a chip with no `aria-pressed` at all is not a
toggle to a screen reader, so "off" has to be stated); `true` and it is on, which draws an inset
ring from `--gog-chip-selected-shadow`. A ring rather than a fill because `:hover` and `:active`
already own the chip's background and the selection has to survive both.

It is a two-way `model`, so the chip flips it on click, Enter and Space — a row of filters needs
no click handler:

```html
@for (f of filters; track f.label) {
<gog-chip [(selected)]="f.on">{{ f.label }}</gog-chip>
}
```

`gogClick` still fires, **after** the flip, so a handler reading `selected()` sees the new value.
Drive the state from that handler instead and you want a one-way `[selected]`, or the two writes
cancel out. A `disabled` chip keeps the ring but drops `aria-pressed`, which needs the
`role="button"` a disabled chip does not carry — "selected, and currently unavailable" is a real
state and hiding it would leave it announced and invisible.

#### `gog-alert`

A **persistent, in-flow message** — the one `gog-toast` cannot be. No timer, no queue, no overlay,
no service: it renders where you write it and stays until your app removes it.

| Input         | Type                               | Default         |
| ------------- | ---------------------------------- | --------------- |
| `severity`    | `GogSeverity`                      | `'accent'`      |
| `heading`     | `string \| undefined`              | `undefined`     |
| `dismissible` | `boolean`                          | `false`         |
| `iconName`    | `GogIconName \| null \| undefined` | `undefined`     |
| `live`        | `GogAlertLive \| undefined`        | _from severity_ |

| Output      | Type   | When                             |
| ----------- | ------ | -------------------------------- |
| `dismissed` | `void` | the close button was **pressed** |

Slot: `<ng-template gogAlertIcon>` for custom icon markup. Body is projected content.

```html
<gog-alert severity="danger" heading="Payment failed" [dismissible]="true" (dismissed)="hide()">
  The card issuer declined the charge. No money has left your account.
</gog-alert>
```

**`dismissed` means pressed, not removed.** The alert stays in the DOM and your app decides what
happens — hide it, retry, navigate. A component that deleted itself would take the focused element
with it and drop a keyboard reader back onto `<body>`.

The severity picks both the edge colour and the glyph (`success`/`error`/`warning`/`info`;
`'accent'` borrows `info`'s, because it claims nothing). `iconName` overrides the glyph and
**`[iconName]="null"` removes it** for a message whose words already carry the meaning.

**How it announces.** `live` is `'assertive' | 'polite' | 'off'`, defaulting from the severity —
`danger` and `warning` interrupt, the rest wait. **Set `'off'` for a message that is already on the
page when it loads**: that is the commonest case and the one the default gets wrong, because a
reader arriving at a page does not need it interrupted about something that was already there.

The component cannot tell those apart for you, and that was measured rather than assumed:
`@angular/core` exposes no stability member a component can read synchronously at construction,
and `afterNextRender` reports its _own_ first render, which every alert has whenever it mounts.

The announcement lives in a **separate visually-hidden region**, empty until one render after the
alert mounts, which is the only way it works: a live region filled in the same pass as its own
creation announces nothing — the trap `gog-toast-container`'s permanently-mounted regions exist to
avoid. Do not "simplify" this by putting `aria-live` on the alert itself.

Since 21.23.0 a text that changes while the alert stays is announced again, once it has stood still for a second and a half, so a
countdown is not read at every tick. Before, the change was not announced; render the alert again there.

`GOG_CONFIG.labels.closeAlert` names the dismiss button.

#### `gog-tag`

| Input       | Type                  | Default     |
| ----------- | --------------------- | ----------- |
| `variant`   | `GogTagVariant`       | `'info'`    |
| `size`      | `GogSize`             | `'md'`      |
| `shape`     | `GogTagShape`         | `'rounded'` |
| `iconName`  | `GogIconName \| null` | `null`      |
| `fullWidth` | `boolean`             | `false`     |

Slot: `<ng-template gogTagIcon>` for custom icon markup.

```html
<gog-tag variant="success">Active</gog-tag>
```

#### `gog-empty-state`

What a region says when it has nothing to show — a search that matched nothing, a list with no items.

```html
@if (results().length === 0) {
<gog-empty-state iconName="search" heading="No results" [headingLevel]="2">
  Nothing matches "{{ query() }}".
  <div gogEmptyStateActions>
    <button gogButton variant="secondary" (click)="clear()">Clear filters</button>
  </div>
</gog-empty-state>
}
```

| Input          | Type                                | Default    |
| -------------- | ----------------------------------- | ---------- |
| `heading`      | `string`                            | `''`       |
| `headingLevel` | `GogEmptyStateHeadingLevel \| null` | `null`     |
| `iconName`     | `GogIconName \| null`               | `null`     |
| `live`         | `'polite' \| 'off'`                 | `'polite'` |
| `size`         | `GogSize`                           | `'md'`     |

Slots: the default slot is the description; `[gogEmptyStateMedia]` (an `<img>` or `<svg>`, hidden
from assistive tech) replaces the icon; `[gogEmptyStateActions]` holds the buttons. Import the two
directives with the component.

- **It announces itself.** The title and description are copied into a polite live region that is
  mounted empty and filled after the first render — an element inserted with its own text is not
  announced — and copied again whenever the message changes while it stays on screen, so each new
  "No results for …" is said. Actions are never read out.
- **`live="off"` for an empty state the page loads with** ("You have no projects yet"), where the
  reader is reading the page anyway. There is no assertive mode.
- **`headingLevel` makes the title a real `<h2>`…`<h6>`**; set it when the empty state is the
  section's content, at the level around it. Unset, the title is styled text, not in the outline.
- **Not a loading state**: render it only once the answer is known to be nothing — before that it is
  `gog-skeleton`. Not an error either: a failed request is `gog-alert`. When the last item vanishes
  by its own button, placing focus (usually on the empty state's action) is the app's.
- No border or fill of its own: put it in a `gog-card`, `gog-panel`, or in place of a table.

#### `gog-carousel` + `gogCarouselItem`

Since 21.21.0. Photos, or anything else, in a row: one or a few in view, moved by a swipe, a trackpad, the
arrows, the dots or the arrow keys.

```html
<gog-carousel [items]="photos()" [(activeIndex)]="index" ariaLabel="Photos of room 12" />

<gog-carousel [items]="rooms()" [itemsPerView]="3" ariaLabel="Rooms">
  <ng-template gogCarouselItem let-room let-index="index" let-active="active">…</ng-template>
</gog-carousel>
```

| Input              | Type                            | Default  | Notes                                                                               |
| ------------------ | ------------------------------- | -------- | ----------------------------------------------------------------------------------- |
| `items`            | `readonly T[]`                  | `[]`     | without a template, photos: `GogImage`                                              |
| `activeIndex`      | `model<number>`                 | `0`      | the first slide in view, from 0                                                     |
| `itemsPerView`     | `number`                        | `1`      | `1.2` shows the edge of the next one                                                |
| `loop`             | `boolean`                       | `false`  | an endless row: after the last slide the first again, and `activeIndex` starts over |
| `autoplayInterval` | `number`                        | `0`      | milliseconds between slides; `0` never moves by itself                              |
| `clickable`        | `boolean`                       | `false`  | makes every slide a button                                                          |
| `showArrows`       | `boolean`                       | `true`   |                                                                                     |
| `indicator`        | `'dots' \| 'counter' \| 'none'` | `'dots'` | past ten slides or so use `'counter'`                                               |
| `ariaLabel`        | `string`                        | `''`     | names the region; dev mode warns without it                                         |

Output: `(gogItemClick)` → `{ item, index }`, with `clickable`.

- `GogImage` is `{ src, alt, caption?, thumbnail? }`. Its box is 16:9 and the photo fills it:
  `--gog-carousel-image-aspect-ratio`, `--gog-carousel-image-fit`.
- `[gogCarouselItemTypeOf]="rooms()"` types `let-room`. With `clickable` the template must hold no buttons or
  links of its own.
- To open a photo in full, share the index with `gog-image-viewer` (below).
- With `loop` any slide can be the first in view, so there are as many dots as slides. The row is drawn with
  copies past its ends; they are `inert`, but a template runs for them too, so keep ids out of it.
- The arrows show while the pointer or the focus is on the slides, and always on a touch screen.
  `--gog-carousel-arrow-idle-opacity: 1` keeps them in sight.
- `autoplayInterval` waits under the pointer, under the keyboard's focus and behind a modal, stops at the last
  slide without `loop`, starts paused under "reduce motion", and always has a button that stops it.
- Labels: `pauseSlides`, `playSlides`, `previousSlide`, `nextSlide`, `goToSlide`, `slidePosition`.
  Tokens: `--gog-carousel-*`.

#### `gog-video-player`

Since 21.21.0. A `<video>` with controls in the app's theme: play, seek, volume, captions, speed, full screen.

```html
<gog-video-player src="tour.mp4" poster="tour.jpg" ariaLabel="A tour of the building" />

<gog-video-player ariaLabel="A tour of the building">
  <source src="tour.webm" type="video/webm" />
  <source src="tour.mp4" type="video/mp4" />
  <track kind="captions" src="tour.en.vtt" srclang="en" label="English" default />
</gog-video-player>
```

| Input           | Type                                            | Default                        | Notes                                                         |
| --------------- | ----------------------------------------------- | ------------------------------ | ------------------------------------------------------------- |
| `src`           | `string \| undefined`                           | `undefined`                    | or `<source>` elements inside                                 |
| `qualities`     | `readonly GogVideoQuality[]`                    | `[]`                           | copies to choose from, `{ label, src? }`, the first one plays |
| `quality`       | `model<string \| undefined>`                    | `undefined`                    | the `label` that plays; unset is the first                    |
| `poster`        | `string \| undefined`                           | `undefined`                    | the picture before it plays                                   |
| `ariaLabel`     | `string`                                        | `''`                           | names the player; dev mode warns without it                   |
| `playbackRates` | `readonly number[]`                             | `[0.5, 0.75, 1, 1.25, 1.5, 2]` | one or none hides the choice                                  |
| `preload`       | `'none' \| 'metadata' \| 'auto'`                | `'metadata'`                   | native                                                        |
| `loop`          | `boolean`                                       | `false`                        | native                                                        |
| `muted`         | `boolean`                                       | `false`                        | native                                                        |
| `autoplay`      | `boolean`                                       | `false`                        | native; browsers allow it only with `muted`                   |
| `crossorigin`   | `'anonymous' \| 'use-credentials' \| undefined` | `undefined`                    | native; for a `<track>` of another origin                     |

Outputs: `(gogPlay)`, `(gogPause)`, `(gogEnded)`. Through a template reference: `play()`, `pause()` and `media`,
the `<video>` itself, for the rest: `player.media.currentTime = 42`.

- It is as wide as its container, and 16:9 whatever the video: `--gog-video-player-aspect-ratio`.
- The bar lies over the picture, white on a shade in every theme, and goes away while the video plays and the
  pointer is still. Captions move up while it is there, except cues with a `line` of their own.
- A press on the picture plays and pauses, a double one is the full screen. A finger's first tap brings the bar;
  two taps at a side move 10 seconds.
- Keys with the focus inside: Space or K, the arrows for 5 seconds and the volume, J and L for 10 seconds, 0–9,
  Home and End, M, C, F.
- Give a video with speech a captions track.
- The captions button turns them on and off; language, quality and speed are in the settings menu. Another
  quality goes on from the same second. All copies should be the same cut.
- It plays what the browser plays. HLS or DASH need their own library, attached to `media`; list its levels in
  `qualities` without a `src` and switch it from `(qualityChange)`.
- Labels: `GOG_CONFIG.labels.video*`. Tokens: `--gog-video-player-*`.

#### `gog-spinner` / `gog-spinner-overlay`

| Input                            | Type                                              | Default                                     |
| -------------------------------- | ------------------------------------------------- | ------------------------------------------- |
| `size`                           | `GogSize`                                         | `'md'`                                      |
| `variant`                        | `GogSpinnerVariant` (`'runic'\|'ring'\|'custom'`) | unset — see below                           |
| `ariaLabel`                      | `string`                                          | `'Loading'`                                 |
| `overlay` (spinner only)         | `boolean`                                         | `false`                                     |
| `loading` (spinner-overlay only) | `boolean`                                         | `false` — toggles the overlay + `aria-busy` |

`variant="custom"` renders your own projected markup, still inheriting the size wrapper and
`--gog-spinner-color` theming.

**To replace the spinner everywhere at once, pass a component to `GOG_CONFIG`** — including the
three places you cannot reach with an input: `gog-button`'s and `gog-autocomplete`'s loading
states, and the spinner `gog-table` draws in place of its rows.

```ts
provideGogConfig({ spinner: { component: HouseLoaderComponent } });
```

It renders inside the same size wrapper as the built-ins, so it keeps the sizing, the overlay
behaviour, the role and the accessible name — only the visual is yours.

**What assistive tech sees.** The host is an indeterminate `role="progressbar"` — no
`aria-valuenow` — named by `ariaLabel`, `'Loading'` by default; name it for what is loading
("Loading invoices") when more than one can spin at once. `ariaLabel=""` makes it decorative: no
role, no name. It is not a live region and announces nothing when it appears; the region that is
busy says so with `aria-busy`, which `gog-spinner-overlay` and every component with a `loading`
input set for you. A spinner inside a control that announces its own state — `gog-button`'s — is
`aria-hidden` there. An instance's own
`variant` still wins over it, so `<gog-spinner variant="ring">` is a ring in an app that has set
a component: a default does not overrule something asked for explicitly.

**Neither component's `variant` has a default value**, and on `gog-spinner-overlay` that is the
whole of the 21.10.0 fix: the overlay forwards its `variant` to the spinner it wraps, so a default
there would have been an instance overruling the config on every overlay ever rendered — which is
exactly what happened before, leaving the one spinner that covers a whole region on the built-in
look while every other spinner in the app was the house one. `size` and `ariaLabel` keep their
defaults: neither has a config key to fall through to.

```html
<gog-spinner-overlay [loading]="isLoading()">
  <app-content-that-loads />
</gog-spinner-overlay>
```

While `loading`, the content is `inert` as well as covered (since 21.15.0): Tab skips it and
nothing in it can be pressed. Focus that was inside when loading began waits on the spinner and
is handed back when it ends, so a "Refresh" pressed inside the region does not strand the reader
on `<body>`. You do not need to disable the controls inside yourself.

#### `gog-skeleton`

| Input             | Type                                               | Default                                              |
| ----------------- | -------------------------------------------------- | ---------------------------------------------------- |
| `shape`           | `GogSkeletonShape` (`'text'\|'circle'\|'rect'`)    | `'text'`                                             |
| `size`            | `GogSize`                                          | `'md'`                                               |
| `animation`       | `GogSkeletonAnimation` (`'pulse'\|'wave'\|'none'`) | `'pulse'`                                            |
| `width`, `height` | `string \| null`                                   | `null`                                               |
| `lines`           | `number`                                           | `1` — `shape="text"` only, last line renders shorter |
| `rounded`         | `boolean`                                          | `true`                                               |
| `ariaLabel`       | `string \| null`                                   | `null` — hidden; set, a `progressbar` (as spinner)   |

```html
<gog-skeleton shape="text" [lines]="3" /> <gog-skeleton shape="circle" width="48px" />
```

#### `gog-progressbar`

| Input             | Type                                                                         | Default         |
| ----------------- | ---------------------------------------------------------------------------- | --------------- |
| `value`, `buffer` | `number` (0–100, clamped)                                                    | `0`             |
| `mode`            | `GogProgressbarMode` (`'determinate'\|'indeterminate'\|'buffer'`)            | `'determinate'` |
| `variant`         | `GogProgressbarVariant` (`'accent'\|'success'\|'danger'\|'warning'\|'info'`) | `'accent'`      |
| `size`            | `GogSize`                                                                    | `'md'`          |
| `animation`       | `GogProgressbarAnimation` (`'none'\|'stripes'\|'shimmer'`)                   | `'none'`        |
| `showValue`       | `boolean`                                                                    | `false`         |
| `ariaLabel`       | `string`                                                                     | `''`            |

```html
<gog-progressbar mode="indeterminate" ariaLabel="Loading" />
<gog-progressbar mode="buffer" [value]="42" [buffer]="70" />
<gog-progressbar [value]="42" animation="stripes" ariaLabel="Uploading" />
```

**`animation`** (21.20.0) puts motion on a fill that reports a value — for a bar whose number holds
still between updates and should still look busy. `'stripes'` travel toward the end the fill grows
to; `'shimmer'` sweeps a highlight across it. Ignored in `'indeterminate'` mode, which already
moves. Under `prefers-reduced-motion` the stripes stay and stop and the shimmer is removed. Neither
says anything a screen reader hears — set it back to `'none'` when the work is done, since a full
bar that still moves reads as "not finished". Tokens: `--gog-progressbar-stripes-tile`,
`-stripes-duration`, `-shimmer-color`, `-shimmer-duration`, `-shimmer-easing`; the stripes reuse
`--gog-progressbar-stripe-size` and `-stripe-color`.

**The fill's end can be marked by two hairlines**, off by default since 21.15.0:
`--gog-progressbar-edge-color` over `--gog-progressbar-edge-backing-color`, each
`--gog-progressbar-edge-width` wide (default `0px`). With `showValue` off the fill/track boundary is
the value, and in every shipped theme the five fills straddle mid-luminance, so no one track colour
clears WCAG 1.4.11's 3:1 against all of them. Set `--gog-progressbar-edge-width: 1px` where that
matters — the two tones always clear it, and `check:contrast` gates the pair — or turn on
`showValue`. If you retint them, keep them a _pair_ whose tones sit on opposite sides of the middle.

#### `gog-divider`

| Input         | Type                                                | Default        |
| ------------- | --------------------------------------------------- | -------------- |
| `orientation` | `GogOrientation`                                    | `'horizontal'` |
| `variant`     | `GogDividerVariant` (`'solid'\|'dashed'\|'dotted'`) | `'solid'`      |
| `inset`       | `boolean`                                           | `false`        |

Label is projected content, not an input — put an icon or a `gog-tag` inside it if needed. The
label **names** the separator (`aria-labelledby` on the host points at it), so a screen reader hears
"separator, OR" — keep it short, and give an icon-only label its own text alternative.

```html
<gog-divider>OR</gog-divider>
```

#### `gogRipple` — directive, not a component

A pointer-position wash that grows from where you pressed and fades when you let go. Drop it on
any element you already have — it adds no wrapper and changes no layout.

| Input            | Type      | Default                                                     |
| ---------------- | --------- | ----------------------------------------------------------- |
| `rippleDisabled` | `boolean` | `false`                                                     |
| `rippleCentred`  | `boolean` | `false` — start from the middle instead of from the pointer |

```html
<button gogRipple>Press me</button>
<div gogRipple rippleCentred class="tile">A tile</div>
```

Four things suppress it, none of which you have to wire up: `rippleDisabled`, a host carrying
`disabled`, a host carrying `aria-disabled="true"`, and `prefers-reduced-motion: reduce` — the
last one **suppressed outright, not shortened**. Keyboard activation (`Enter`/`Space`) is always
centred, because a key press carries no coordinates.

**Put it on the element that paints the surface.** The wash lives in its own layer that clips
itself — the host is never given `overflow: hidden`, so a `gogBadge` on the same element is not
clipped — and that layer takes its corner radius from its host with `border-radius: inherit`. On a
wrapper whose _child_ paints the rounded background, the layer inherits the wrapper's radius (very
often `0`) and the wash squares off at the corners.

Tokens: `--gog-ripple-color` (`currentColor`, so the wash reads as the surface's own foreground on
a filled surface and a ghost one alike), `--gog-ripple-opacity`, `--gog-ripple-enter-duration`,
`--gog-ripple-exit-duration`, `--gog-ripple-easing`. All five are ordinary inherited custom
properties, so setting one anywhere above the host is the per-instance override.

#### Turning the ripple on for the library's own components

You do **not** add `gogRipple` to a `gog-*` component: each one already owns the element that
paints its surface, so it wires its own. What you do is switch it on, once:

```ts
provideGogConfig({ ripple: { enabled: true } });
```

That covers `gog-button`, `[gogButton]`, `gog-button-toggle-group`, `gog-chip`, `gog-tabs`
headers, `gog-accordion` headers, `gogCollapsibleTrigger`, `gogMenuItem`, and the options inside
`gog-select` / `gog-multiselect` / `gog-autocomplete`. `gog-paginator` follows because its page
buttons are `gog-button`s.

**Off by default**, so adding the ripple to the library changed the look of nothing. Every one of
those takes a `ripple` input that beats the config in both directions: `[ripple]="false"` opts one
control out of an app-wide on, `[ripple]="true"` opts one in without switching the app over.

Not covered, and deliberately: `gog-table` rows and `gogCardLink`. A row and a card are hundreds
of pixels wide, so the wave has to travel the whole surface and reads as a flash rather than as
feedback at the point you pressed. An `interactiveRows` row answers a press with a colour instead,
`--gog-table-row-press-bg`, which also survives `prefers-reduced-motion`. Put `gogRipple` on them
yourself if you disagree.

A chip that is not `clickable`, or is `disabled`, never ripples whatever the config says: a label
answering a press is a promise it cannot keep.

#### `gogTooltip` — directive, not a component

Drop on any element — a `gog-*` component's host tag or a plain native one. The hint's id goes into
`aria-describedby` on the element that takes focus (the `<button>` inside a `gog-button`, a
chip's surface) while it shows, **added to** whatever that element already had and taken back
alone when it hides. Before 21.15.0 the directive owned the attribute and wrote `null` over any
description the host had whenever the tooltip was closed.

| Input                 | Type                                                              | Default                                                            |
| --------------------- | ----------------------------------------------------------------- | ------------------------------------------------------------------ |
| `gogTooltip`          | `string \| TemplateRef \| null`                                   | `null` — content                                                   |
| `gogTooltipPosition`  | `GogTooltipPosition` (`'auto'\|'top'\|'bottom'\|'left'\|'right'`) | `'auto'`; via `GOG_CONFIG.tooltip.position`                        |
| `gogTooltipShowDelay` | `number \| undefined`                                             | `300`; via `GOG_CONFIG.tooltip.showDelay`                          |
| `gogTooltipHideDelay` | `number \| undefined`                                             | `100`; via `GOG_CONFIG.tooltip.hideDelay`                          |
| `gogTooltipDisabled`  | `boolean`                                                         | `false`                                                            |
| `gogTooltipClass`     | `string`                                                          | `''` — class on the bubble itself, since it's portaled to `<body>` |

```html
<button gogTooltip="Save changes">💾</button> <gog-chip [gogTooltip]="hintTemplate">Beta</gog-chip>
```

#### `gog-scheduler<T, R>`

**Import from `@guildofgleks/ui/scheduler`** (since 21.20.0) — `GogSchedulerComponent`,
`GogSchedulerEventDirective` and the types below (`GogSchedulerEventChange`,
`GogSchedulerPlace`, `GogSchedulerBlocked`, `GogSchedulerWorkingHours`, `GogSchedulerMoreAction`
among them). The root does not export it, so a route that
loads it lazily keeps it out of the initial bundle.

A month, week or day of the app's own events, an agenda of the days ahead, and, when `views` lists
them, a timeline and a year (since 21.21.0). **It draws events;
it does not own them**: `events` is your array, read through accessors as `gog-select` reads
options, and every press goes back out as an output — the app decides what pressing an empty slot
means (open a form, create a booking). Editable, events move and stretch by drag-and-drop (mouse
and pen) and through a context menu (keyboard, and touch on Android). **Recurring events are the
server's to expand**: pass each occurrence in the period as an event of its own.

| Input              | Type                                                                                   | Default           | Notes                                                                                  |
| ------------------ | -------------------------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------------------------- |
| `events`           | `readonly T[]`                                                                         | `[]`              |                                                                                        |
| `eventStart`       | `GogOptionAccessor<T, Date \| string \| number \| null \| undefined>`                  | `'start'`         | a `Date`, ISO string or timestamp; unreadable → the event is skipped                   |
| `eventEnd`         | same                                                                                   | `'end'`           | exclusive; missing → one `slotDuration` (timed) or its start day                       |
| `eventTitle`       | `GogOptionAccessor<T, string \| null \| undefined>`                                    | `'title'`         |                                                                                        |
| `eventAllDay`      | `GogOptionAccessor<T, boolean \| null \| undefined>`                                   | `'allDay'`        | only `true` counts                                                                     |
| `eventVariant`     | `GogOptionAccessor<T, GogSeverity \| null \| undefined>`                               | `'variant'`       | the event's leading edge colour; anything else is `'accent'`                           |
| `eventResource`    | `GogOptionAccessor<T, unknown>`                                                        | `'resource'`      | the `resourceValue` it is booked on, or an array of them                               |
| `resources`        | `readonly R[]`                                                                         | `[]`              | your rooms, people, machines: columns of the day view, rows of the timeline            |
| `resourceValue`    | `GogOptionAccessor<R, unknown>`                                                        | `'id'`            | what `eventResource` is compared with, by `===`                                        |
| `resourceLabel`    | `GogOptionAccessor<R, string \| null \| undefined>`                                    | `'name'`          |                                                                                        |
| `workingHours`     | `readonly GogSchedulerWorkingHours[]`                                                  | `[]` (all open)   | `{ days: [1, 2], start: '08:00', end: '17:00' }`; a day in none is closed              |
| `blocked`          | `readonly GogSchedulerBlocked[]`                                                       | `[]`              | `{ start, end, label?, resource? }`: closed whatever the hours                         |
| `canPlace`         | `((place: GogSchedulerPlace<T, R>) => boolean) \| null`                                | `null`            | `false` refuses a create, move or new end; called as the pointer moves                 |
| `view`             | `GogSchedulerView` (`'month'\|'week'\|'day'\|'agenda'\|'timeline'\|'year'`), **model** | `'month'`         | `[(view)]`                                                                             |
| `views`            | `readonly GogSchedulerView[]`                                                          | the first four    | the toolbar's switch; one or none hides it. `'timeline'` and `'year'` only when listed |
| `timelineDays`     | `number`                                                                               | `1`               | 1 is drawn by the slot, more a column per day; stepping moves by as many               |
| `hiddenDays`       | `readonly number[]`                                                                    | `[]`              | weekdays left out of every view: `[0, 6]` for no weekend, 0 = Sunday                   |
| `agendaDays`       | `number`                                                                               | `7`               | days the agenda lists, from the anchor day; stepping moves by as many                  |
| `date`             | `Date \| null`, **model**                                                              | `null` (today)    | any instant inside the period; navigation writes it                                    |
| `dayStartHour`     | `number`                                                                               | `0`               | first hour the week/day grid draws                                                     |
| `dayEndHour`       | `number`                                                                               | `24`              | last (exclusive)                                                                       |
| `slotDuration`     | `number` (minutes)                                                                     | `30`              | one row of the hour grid, and the length of a pressed slot                             |
| `scrollToHour`     | `number`                                                                               | `8`               | where the hour grid opens scrolled to                                                  |
| `monthEventLimit`  | `number \| undefined`                                                                  | `3`               | rows a month cell draws, "+N more" included; via `GOG_CONFIG.scheduler`                |
| `moreEventsAction` | `GogSchedulerMoreAction` (`'popover'\|'day'`)                                          | `'popover'`       | what "+N more" opens; via `GOG_CONFIG.scheduler`                                       |
| `readonly`         | `boolean \| undefined`                                                                 | `true`            | off adds dragging and the editing menu; via `GOG_CONFIG.scheduler`                     |
| `loading`          | `boolean`                                                                              | `false`           | events being fetched: grid inert and dim, a bar on the toolbar, busy                   |
| `locale`           | `string \| undefined`                                                                  | `'en-US'`         | via `GOG_CONFIG.datepicker.locale`                                                     |
| `firstDayOfWeek`   | `number \| undefined`                                                                  | locale's own      | via `GOG_CONFIG.datepicker.firstDayOfWeek`                                             |
| `timeZone`         | `string \| undefined`                                                                  | the browser's own | via `GOG_CONFIG.datepicker.timeZone`; see the datepicker's time zones                  |
| `ariaLabel`        | `string`                                                                               | `''`              | names the region; unset, its title ("October 2026") does                               |

| Output           | Payload                                                       | When                                                                              |
| ---------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| `gogEventClick`  | `GogSchedulerEventClick<T>` — `{ event, start, end, allDay }` | an event was pressed; `start`/`end` are the instants it was read as               |
| `gogSlotClick`   | `GogSchedulerSlot<R>` — `{ start, end, allDay, resource? }`   | an empty slot of the hour grid, a month cell or an all-day cell; not a closed one |
| `gogRangeChange` | `GogSchedulerRange` — `{ start, end, view }`                  | the drawn period changed, **and once on first render** — load here                |
| `gogEventCreate` | `GogSchedulerSlot<R>`                                         | editable: "New event" chosen, or empty slots/days dragged across                  |
| `gogEventDelete` | `GogSchedulerEventClick<T>`                                   | editable: "Delete" chosen on an event                                             |
| `gogEventChange` | `GogSchedulerEventChange<T, R>`                               | editable: an event dragged or its end dragged, or a menu move/end                 |

```html
<gog-scheduler
  [events]="bookings()"
  eventStart="from"
  eventEnd="to"
  eventTitle="room"
  [(view)]="view"
  (gogRangeChange)="load($event.start, $event.end)"
  (gogEventClick)="open($event.event)"
  (gogSlotClick)="create($event.start, $event.end)"
>
  <ng-template gogSchedulerEvent let-booking let-time="time" [gogSchedulerEventTypeOf]="bookings()">
    <strong>{{ booking.room }}</strong> {{ time }}
  </ng-template>
</gog-scheduler>
```

**The slot** `gogSchedulerEvent` fills each event's button; the button — colour, name, keyboard —
stays the scheduler's, so put text and icons in it, not controls. Bind `gogSchedulerEventTypeOf` to
the same array as `events` to type `let-` variables as your own event type — it is never read at
runtime (see _The custom-content slot pattern_). Its context
(`GogSchedulerEventContext<T>`): `$implicit`/`event`, `title`, `start`, `end` (instants), `allDay`,
`time` (the range on the scheduler's clock and locale, `''` for all-day — use it rather than
`start.getHours()`, which reads the browser's zone) and `view`.

**Layout.** All-day events and timed ones a day long or more are bars. In the month grid and the
week view's all-day row a bar is **one button across the days it covers** in that week — a CSS grid
places it over the columns, so nothing breaks where one day meets the next — starting a new bar
only in the next week row, where it continues with a square corner. Rows are ordered
all-day/multi-day first (earliest, then longest, on top), then timed events by start, which fill
rows a bar left free. Shorter timed events sit in the hour grid by start and length, overlapping
ones side by side. An event shorter than a slot is drawn a slot tall. A red line marks now in today's column.

**"+N more".** A month cell draws `monthEventLimit` rows (3 by default — set 5 for five, app-wide
with `GOG_CONFIG.scheduler.monthEventLimit`); the cell is as tall as its rows. A fuller day draws
`limit − 1` rows and "+N more", worded by `GOG_CONFIG.labels.moreEvents(count)`. It opens the day's
events in a `gog-popover` list, or — with `moreEventsAction: 'day'` — the day view.

**Agenda** (`view: 'agenda'`). The days that have events, as a list, from the anchor day itself
(not the start of its week) and `agendaDays` long; stepping moves by as many, and the title is the
date range. A multi-day event is listed on each of its days, an all-day one with `labels.allDay` as
its time; a period with none says `labels.noEvents`. A day's heading opens the day view. Every
heading and event is a tab stop, and ↑/↓/Home/End move along the list as well; PageUp/PageDown
step. Choosing a place for a menu Move happens in the grid views — the agenda lists only days that
already have events.

**Loading.** `loading` is for the time between `gogRangeChange` and the events arriving. The grid
stays drawn (it is the shape of what is coming), goes `inert` and dims, and an indeterminate
`gog-progressbar` named `labels.loadingEvents` runs along the toolbar's lower edge, out of the
flow, so nothing moves. The toolbar stays live — stepping on is what starts the next load. The
host carries `aria-busy="true"`.

**Closed time.** What is outside `workingHours`, and each `blocked` interval, is drawn as closed (a
blocked one hatched, with its `label`), is `aria-disabled`, and takes nothing: no `gogSlotClick`, no
"New event", no drop. All of a timed event has to be in open time. An all-day event, or one a day long
or more, may run across closed days but not start or end on one, so a two-week leave is possible.
`canPlace` is asked about what is left and gets `{ change: 'create' | 'move' | 'resize', event, start,
end, allDay, resource? }`, `event` being `null` for a new one; it is called on every step of a drag, so
answer from data at hand, never with a request. A refused drag is outlined and does nothing when let
go; a refused place chosen from the menu says `labels.placeUnavailable` and waits for another. **This
is what the reader is offered, not a check**: the server still validates what it is sent. A break is
two entries of `workingHours` for the same days.

**Resources.** With `resources`, the day view draws a column for each and the timeline a row; the
month, week, agenda and year draw all the events together. An event in several is in each. Events of no
resource listed get a column or row named `labels.noResource`, last, for as long as there are any, so
none is lost from sight. There, `gogSlotClick`, `gogEventCreate` and `gogEventChange` carry `resource` —
**your own object**, or `null` for that last one — and a change `previousResource` as well; in the other
views the field is absent, which means "not changed". With an event in several resources, replace
`previousResource` by `resource` in its list. A `blocked` with a `resource` closes only that one, and is
not drawn in the views that do not show resources, though a move of an event booked on it still minds
it. Columns keep `--gog-scheduler-resource-column-min-width` and scroll sideways past it.

```html
<gog-scheduler
  view="day"
  [views]="['day', 'timeline', 'month']"
  [resources]="rooms()"
  eventResource="roomId"
  [events]="bookings()"
  [workingHours]="[{ days: [1, 2, 3, 4, 5], start: '08:00', end: '17:00' }]"
  [blocked]="closures()"
  [readonly]="false"
  (gogEventChange)="move($event)"
/>
```

**Timeline** (`view: 'timeline'`). Time runs across. `timelineDays` 1 draws the anchor day by the slot,
overlapping events one under another; more draws a column per day, with bars, from the anchor day on.
Without `resources` it is one row. The header and the names stay in place while the rest scrolls inside
`--gog-scheduler-body-max-height`. ←/→ move along the hours or the days, ↑/↓ between the rows.

**Year** (`view: 'year'`). Twelve small months; a day with events is underlined and named with
`labels.eventCount(count)`. A press opens the day, a month's name the month. `gogRangeChange` gives the
whole year: load it, or only its counts as all-day events.

**Dragging** (`readonly` off; mouse and pen). Drag an event to move it: it keeps its length, and
the minute — or, outside the hour grid, the day — it was grabbed by stays under the pointer. Drag
its end edge (the bottom of an event in the hour grid, the end of a bar) to change where it ends.
Drag across empty slots of one day, or across days, to create an event over them. The event is
drawn where it would land until it is let go, the hour grid scrolls near its top and bottom, and
Escape drops the drag. A press that travels under 4px is still a click. The outputs are the menu's
own — `gogEventChange` with `change: 'move' | 'resize'`, `gogEventCreate` — and the click the
release makes is swallowed. Touch is left to the context menu, which a long press opens on every
platform, so a drag would have to compete with it for the same gesture.

**Editing** (`readonly` off; it is on by default). A right-click — or the ContextMenu key, or
Shift+F10 — opens a `gog-context-menu`: **New event** on an empty slot or day (`gogEventCreate`,
the slot's range or the whole day), and **Move**, **Change end**, **Delete** on an event. Move and
Change end then wait for the place, shown in a status line: the next slot or day pressed — pointer,
or arrows and Enter — is where it goes (events let the pointer through meanwhile), and Escape
cancels. A move keeps the length (and, dropped on a day, the time of day); a new end must come
after the start. `gogEventChange` carries `{ event, change: 'move' | 'resize', start, end, allDay,
previousStart, previousEnd, resource?, previousResource? }`. **The scheduler never changes `events`** — apply the change to your
array (or don't), and it redraws:

```ts
change(e: GogSchedulerEventChange<Booking>) {
  this.bookings.update((list) =>
    list.map((b) => (b === e.event ? { ...b, from: e.start, to: e.end } : b)),
  );
}
```

**Keyboard.** The focused day carries the tab stops — its cell (month), or its header, all-day cell
and one slot (week/day), plus its events. ←/→ move a day; ↑/↓ a week in the month and a slot in
the hour grid; Home/End to the ends of the week (or of the day's slots); PageUp/PageDown change
the period; moving past what is drawn moves the view. In a day of resources ←/→ go from column to
column, and PageUp/PageDown change the day. Enter/Space press. Every slot and event is a
button named in full ("Design review, Monday, October 12, 10:00 – 11:30 AM"); the title is a
polite live region, so stepping announces the new period.

**Time zones.** With `timeZone` set, events are drawn on that zone's clock and every `Date` out
(`gogSlotClick`, `gogRangeChange`, `date`) is the instant that clock time means there — the same
rule as `gog-datepicker`.

Labels (`GOG_CONFIG.labels`): `today`, `previousPeriod(view)`, `nextPeriod(view)`, `schedulerViews`,
`monthView`, `weekView`, `dayView`, `agendaView`, `timelineView`, `yearView`, `allDay`,
`moreEvents(count)`, `eventCount(count)`, `noEvents`, `noResource`, `loadingEvents`, and for editing `eventActions`, `newEvent`, `moveEvent`, `resizeEvent`,
`deleteEvent`, `movingEvent(title)`, `resizingEvent(title)`, `placeUnavailable`, `cancel`. Tokens: `--gog-scheduler-*` —
`-slot-height` (one row, default the 24px pointer target), `-body-max-height` (the
hour grid scrolls inside it), `-gutter-width`, `-event-*`, `-today-*`, `-now-color`,
`-agenda-date-width`, `-agenda-time-width`, `-loading-opacity`, `-resize-size` (the end handle),
`-drag-shadow`, `-selection-bg` (the stretch dragged across to create), `-closed-bg`, `-blocked-*`,
`-refused-color`, `-resource-*`, `-timeline-*`, `-year-*`.

#### `gog-gantt<T, L>`

**Import from `@guildofgleks/ui/gantt`** (since 21.23.0): `GogGanttComponent`, `GogGanttColumnComponent`, the three
slot directives, and the types `GogGanttZoom`, `GogGanttLinkType`, `GogGanttBarContext`, `GogGanttCellContext`,
`GogGanttChange`, `GogGanttChangeKind`, `GogGanttPlace`, `GogGanttSaveResult`. The root does not export it.

A plan of work: a tree of tasks and their bars along the days. Read-only unless you say otherwise.

```html
<gog-gantt
  ariaLabel="Project plan"
  [tasks]="tasks()"
  taskKey="taskId"
  taskParent="parentTaskId"
  taskTitle="name"
  taskStart="startDate"
  taskEnd="finishDate"
  taskProgress="progressPct"
  [closedDays]="[0, 6]"
  [(zoom)]="zoom"
  (gogTaskClick)="open($event)"
>
  <gog-gantt-column field="lead.name" header="Assignee" width="10rem" />
  <gog-gantt-column field="status" header="Status">
    <ng-template gogGanttCell let-task [gogGanttCellTypeOf]="tasks()">
      <gog-tag size="sm">{{ task.status }}</gog-tag>
    </ng-template>
  </gog-gantt-column>
</gog-gantt>
```

| Input            | Type                                                                   | Default           | Notes                                                                                                                                |
| ---------------- | ---------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| `tasks`          | `readonly T[]`                                                         | `[]`              | **a flat list**, siblings in the order given; never sorted or changed                                                                |
| `taskKey`        | `GogOptionAccessor<T, unknown>`                                        | `'id'`            | unique; what `taskParent` and `expanded` hold                                                                                        |
| `taskParent`     | `GogOptionAccessor<T, unknown>`                                        | `'parent'`        | the parent's key; one not in the list, or a circle, puts the task at the top                                                         |
| `taskTitle`      | `GogOptionAccessor<T, string \| null \| undefined>`                    | `'title'`         | the first column                                                                                                                     |
| `taskStart`      | `GogOptionAccessor<T, Date \| string \| number \| null \| undefined>`  | `'start'`         | the first day                                                                                                                        |
| `taskEnd`        | same                                                                   | `'end'`           | **the last day, included**; missing: one day                                                                                         |
| `taskProgress`   | `GogOptionAccessor<T, number \| null \| undefined>`                    | `'progress'`      | 0 to 100                                                                                                                             |
| `taskMilestone`  | `GogOptionAccessor<T, boolean \| null \| undefined>`                   | `'milestone'`     | a diamond on its day; only `true` counts                                                                                             |
| `taskVariant`    | `GogOptionAccessor<T, GogSeverity \| null \| undefined>`               | `'variant'`       | the bar's colour; anything else is `'accent'`                                                                                        |
| `taskColor`      | `GogOptionAccessor<T, string \| null \| undefined> \| null`            | `null`            | a CSS colour from the server, over `taskVariant`                                                                                     |
| `taskReadonly`   | `GogOptionAccessor<T, boolean \| null \| undefined>`                   | `'readonly'`      | this one cannot be changed while the rest can; only `true` counts                                                                    |
| `links`          | `readonly L[]`                                                         | `[]`              | what waits for what; see below                                                                                                       |
| `linkFrom`       | `GogOptionAccessor<L, unknown>`                                        | `'from'`          | the key of the task that goes first                                                                                                  |
| `linkTo`         | `GogOptionAccessor<L, unknown>`                                        | `'to'`            |                                                                                                                                      |
| `linkType`       | `GogOptionAccessor<L, GogGanttLinkType \| null \| undefined>`          | `'type'`          | `'FS'`, `'SS'`, `'FF'` or `'SF'`; anything else is `'FS'`                                                                            |
| `titleHeader`    | `string \| undefined`                                                  | `'Task'`          | via `GOG_CONFIG.labels.ganttTask`                                                                                                    |
| `titleWidth`     | `string`                                                               | `'16rem'`         | the first column's                                                                                                                   |
| `zoom`           | `GogGanttZoom` (`'day'\|'week'\|'month'\|'quarter'\|'fit'`), **model** | `'week'`          | `'fit'`: the whole plan in the width there is                                                                                        |
| `zooms`          | `readonly GogGanttZoom[]`                                              | all five          | the toolbar's switch; one or none hides it                                                                                           |
| `expanded`       | `readonly unknown[] \| null`, **model**                                | `null`            | keys of the open tasks; `null` is all of them                                                                                        |
| `closedDays`     | `readonly number[]`                                                    | `[]`              | weekdays shaded, 0 = Sunday; a bar still counts them                                                                                 |
| `readonly`       | `boolean`                                                              | `true`            | editing needs it off **and** a `saveChange`                                                                                          |
| `changes`        | `readonly GogGanttChangeKind[]`                                        | all four          | what is offered, of `'move'`, `'resize'`, `'progress'`, `'link'` (making and removing); an app without links leaves the last one out |
| `canPlace`       | `((place: GogGanttPlace<T>) => boolean) \| null`                       | `null`            | `{ change, task, start, end }`; `false` refuses as the bar moves                                                                     |
| `saveChange`     | `((change: GogGanttChange<T, L>) => GogGanttSaveResult) \| null`       | `null`            | asks the server; see below                                                                                                           |
| `loading`        | `boolean`                                                              | `false`           | the chart inert and dim, a bar on the toolbar, `aria-busy`                                                                           |
| `virtualize`     | `boolean`                                                              | `false`           | draws only the rows in sight; for many hundreds of tasks                                                                             |
| `size`           | `GogSize`                                                              | `'md'`            |                                                                                                                                      |
| `locale`         | `string \| undefined`                                                  | `'en-US'`         | via `GOG_CONFIG.datepicker.locale`                                                                                                   |
| `firstDayOfWeek` | `number \| undefined`                                                  | locale's own      | via `GOG_CONFIG.datepicker.firstDayOfWeek`                                                                                           |
| `timeZone`       | `string \| undefined`                                                  | the browser's own | via `GOG_CONFIG.datepicker.timeZone`                                                                                                 |
| `ariaLabel`      | `string`                                                               | `''`              | names the grid; give it one                                                                                                          |

Outputs: `gogTaskClick` (`T`): the bar or the task's line in the list was pressed, or Enter on its row; `gogLinkClick` (`L`): a
link's line was pressed; `gogSaveError` (`{ change, error }`): `saveChange` failed. Methods:
`expandAll()`, `collapseAll()`, `scrollToToday()`.

`gog-gantt-column`: `field` (a property path), `header`, `width` (`'8rem'`), `align` (`'start'|'center'|'end'`), and a
`gogGanttCell` template with `$implicit` (the task) and `value`.

**Slots on the chart**, both with `GogGanttBarContext<T>` (`$implicit`/`task`, `title`, `start`, `end`, `dates`, `progress`,
`milestone`, `summary`): `gogGanttBar` is what stands in a bar, an icon or a word, since the bar is a button, and its progress is then a strip along the bottom, so the words can be read;
`gogGanttTooltip` is what a pointer or focus on it shows, its dates and progress by default. Type them with
`gogGanttBarTypeOf`, `gogGanttTooltipTypeOf` and `gogGanttCellTypeOf`, bound to `tasks`.

- **Days, not hours, and the end is included**, unlike `gog-scheduler`, whose end is exclusive. For hours use its
  `timeline` view.
- **`'2026-12-25'` is that day in every time zone.** A `Date`, a number or a string with an hour is an instant, read on `timeZone`'s
  clock: send date-only strings if the server keeps dates.
- **A task with no dates keeps its row and says "No dates".** If there are tasks under it that have some, it spans them as a
  bracket (`summary`). A parent with dates of its own is drawn by them.
- **Links**: `[links]="relations()"`, read by the tasks' keys. `'FS'`, the second task starts when the first finishes; `'SS'`, they start
  together; `'FF'`, they finish together; `'SF'`, the second finishes when the first starts. Map a server's own words with a function:
  `[linkType]="typeOf"`. A line is drawn when both tasks are in sight and have a bar; under a closed parent it is not.
- **`gogLinkClick` is for the pointer alone**: the lines are not in the tab order. Every task's name says what it waits for and what follows
  it, so offer whatever the press opens from the task as well.
- **The server confirms every change.** `saveChange` gets what the reader asked for and returns a promise or an observable. Until it
  answers, the bar stays where it was dropped, marked "Saving", and that task takes no other change. **Put the new `tasks` in place before
  the answer ends**: the chart then draws them, whatever the server made of them. An error puts the bar back and comes out of
  `gogSaveError`, for your toast. An observable is never unsubscribed from; its first value or its completion is a yes.

  ```ts
  save = (change: GogGanttChange<Task, Relation>) =>
    this.api.apply(change).pipe(tap((tasks) => this.tasks.set(tasks)));
  ```

  `change.change` is `'move'` or `'resize'` (`task`, `start`, `end`, `previousStart`, `previousEnd`), `'progress'` (`task`, `progress`,
  `previousProgress`), `'link'` (`from`, `to`: the tasks; `type`) or `'unlink'` (`link`). A `Date` is the start of its day, and `end` is
  **the last day**.

- **With a mouse or a pen**: drag the bar, its ends, or the knob under it; from the dot beside it to another bar for a link. **From the
  keyboard and by touch**: the menu key, a right-click or a long press on the task, then arrow keys or the buttons over the chart.
- **What cannot be dragged**: a parent with no dates of its own, a task with no dates, the ends of a milestone, and a progress that is not
  there: a task gets a knob once its progress is a number, 0 included.
- **One link from one task to another.** Circles are the server's to refuse.
- **`virtualize` from about 500 tasks.** Measured with 1000 links: 2000 tasks open in 67 ms instead of 900, and scroll without losing
  frames. It needs a chart with a height, so not `--gog-gantt-max-height: none`. The browser's own search finds only the rows
  that are drawn, which is why it is yours to turn on.
- **It opens on today**, or on the end of the plan nearest to it, and keeps the day in the middle when the scale changes.
- **It computes no schedule**: no critical path, no shifting of what depends on what. Mark a critical task with `taskVariant`.
- **Colour is never the only sign**: put the status in a column too.
- **A plan on a page of its own**: `--gog-gantt-max-height` caps the chart, `none` lets it grow. The title row and the list stay in
  sight. The reader moves the divider beside the list; until then the list takes at most half the chart.

Labels (`GOG_CONFIG.labels`): `today`, `dayView`, `weekView`, `monthView`, `quarterView`, `fitView`, `ganttZooms`, `expandAll`,
`collapseAll`, `ganttTask`, `ganttDays`, `ganttList`, `ganttProgress(percent)`, `ganttNoDates`, `ganttWaitsFor(tasks, type)`, `ganttFollowedBy(tasks)`, `quarter(quarter)`,
and when it can be changed `moveEvent`, `resizeEvent`, `cancel`, `placeUnavailable`, `ganttActions`, `ganttChangeStart`, `ganttChangeProgress`,
`ganttLink`, `ganttUnlink(task)`, `ganttLinkType(type)`, `ganttEditing(task, change, value)`, `ganttEditHint`, `ganttStep(change, more)`, `ganttSave`,
`ganttSaving`, `ganttSaved(task)`, `ganttNotSaved(task)`,
`loadingTasks`. Tokens: `--gog-gantt-*`: `-<scale>-zoom-day-width`, `-<size>-row-height`, `-bar-*`, `-milestone-size`,
`-summary-*`, `-handle-color`, `-refused-color`, `-today-*`, `-closed-bg`, `-line-*`, `-indent`.

Keyboard: ↑/↓/Home/End between tasks, ←/→ close and open, Enter chooses, Tab goes to the task's bar. The menu key or Shift+F10 offers
the changes; in one, ←/→ go by a day or 5% (Shift: a week, 20%), Enter saves, Escape cancels.

#### `gog-chart<T>` and `gog-chart-series`

**Import from `@guildofgleks/ui/chart`** (since 21.23.0): `GogChartComponent`, `GogChartSeriesComponent`, and the types
`GogChartColor`, `GogChartPoint`, `GogChartType`, `GogChartSeriesType`. The root does not export it.

Bars, lines, areas and the parts of a whole, from your own objects. `data` is an array of them, `category` says what a row is, and each `gog-chart-series` names one of its values.

```html
<gog-chart
  ariaLabel="Results by test"
  [data]="tests()"
  category="testName"
  stacked
  [loading]="tests.isLoading()"
  (gogPointClick)="open($event.item)"
>
  <gog-chart-series value="passedCount" label="Passed" color="success" />
  <gog-chart-series value="failedCount" label="Failed" color="danger" />
</gog-chart>
```

| `gog-chart`     | Type                                                                                     | Default  | Notes                                                                                                                                             |
| --------------- | ---------------------------------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------------------------------------------------------------------------- |
| `type`          | `GogChartType`: `'bar' \| 'line' \| 'area' \| 'doughnut' \| 'pie' \| 'polar' \| 'radar'` | `'bar'`  | for every series with no `type` of its own                                                                                                        |
| `data`          | `readonly T[]`                                                                           | `[]`     | drawn in the order given; it never sorts or groups                                                                                                |
| `category`      | `GogOptionAccessor<T, string \| number \| null \| undefined>`                            | `'name'` | a name, or a day already written as you want it                                                                                                   |
| `horizontal`    | `boolean`                                                                                | `false`  | bars lying down, for long names; as tall as its rows need; ignored with a line or an area                                                         |
| `stacked`       | `boolean`                                                                                | `false`  | a row's bars, or areas, on top of each other; never lines                                                                                         |
| `smooth`        | `boolean`                                                                                | `false`  | lines and areas as curves, which never go past the values they join                                                                               |
| `categoryColor` | `GogOptionAccessor<T, GogChartColor \| null \| undefined> \| null`                       | `null`   | a colour per row: a slice, or a bar where there is one series. With statuses give every row one, or a grey: a theme colour may look like a status |
| `valueFormat`   | `((value: number) => string) \| undefined`                                               | a number | on the scale, in the tooltip and in the table                                                                                                     |
| `legend`        | `boolean`                                                                                | `true`   | never for a single series; beside a round chart it lists the rows                                                                                 |
| `loading`       | `boolean`                                                                                | `false`  | what is drawn dims; with nothing yet, a placeholder; `aria-busy`                                                                                  |
| `emptyText`     | `string`                                                                                 | `''`     | no values at all; unset, `labels.chartEmpty`                                                                                                      |
| `locale`        | `string \| undefined`                                                                    | unset    | `GOG_CONFIG.number.locale`, then `LOCALE_ID`                                                                                                      |
| `ariaLabel`     | `string`                                                                                 | `''`     | names the chart; always give one                                                                                                                  |

Output: `gogPointClick` `GogChartPoint<T>` = `{ item, series, value, index }`, `series` being its label. With one series a press anywhere over the row counts; with several lines, one within 24px of a line.

`gog-chart-series`: `value` (required, an accessor; missing or not a number is a gap and never a zero), `label` (required), `color`,
a `GogChartColor`: `1` to `8`, a `GogSeverity`, or a CSS colour (unset, the theme's next colour in the order the series are written), `type`
(unset, the chart's; `type="line"` is a line over the bars) and `dashed`, a broken line for what is planned or expected.

- **Eight colours, and no ninth**: development mode warns. Put the smallest together as "Other", or draw two charts. Give a series
  its own `color` number when some can be switched off, or the ones left change theirs.
- `success` and `danger` are for what is good and bad, not for a second series.
- **A round chart, `'doughnut'` or `'pie'`, draws its rows** by the values of its first series, clockwise from twelve in the order given. A doughnut has
  the total in the middle, the one sum the chart makes. No slice for a missing value, a zero or one below zero. Up to eight slices, and
  for more than five or six a bar chart is easier to read. `stacked`, `horizontal`, `smooth` and a series' `type` do nothing in it.
- **`'polar'`** gives every row the same turn and shows its value, of the first series, by the **area** of the slice. No shares and no total, since the rows are not parts of
  anything; they are listed with their values. A bar chart compares better.
- **`'radar'`** has a side for each row and a shape for each series, on one scale from the middle. For five to eight rows measured the same way, and up to three
  series. A series with `type="line"` is not filled, and a missing value opens the shape.
- **One scale.** Two measures, visits and people, are two charts. Zero is on it wherever there are bars or areas; lines alone start
  higher when all their values are far from zero.
- A missing value breaks a line. Send `0` only where it was measured.
- Your own CSS colour is not checked: it needs 3:1 against `--gog-chart-bg`.
- Tokens: `--gog-chart-*`. `-height` is the plot, without the names and the legend, and does not apply to `horizontal`, and for a round chart it is its width too; `-color-1` to `-color-8`
  and `-success-color`, `-danger-color`, `-warning-color`, `-info-color`; `-bg`, `-padding`, `-bar-size`, `-line-color` (the grid), `-series-width`, `-area-opacity`, `-total-font-size`. **A theme of your own declares all
  twelve colours**, computed against its ground.
- 1000 rows are drawn in about 0.1 s. There is no zoom: past a few hundred bars, send fewer rows or draw a line.

Keyboard: ←/→ go over the rows and ↑/↓ over the series (the other way round when `horizontal`; every arrow over the slices of a round one; a radar as upright), Home/End, Enter is a press, Escape puts the tooltip
away. A screen reader gets a table with the same values.

#### `gog-pdf-viewer`

**Import from `@guildofgleks/ui/pdf-viewer`** (since 21.24.0): `GogPdfViewerComponent`, `provideGogPdfViewer`, and the types
`GogPdfSource`, `GogPdfZoom`, `GogPdfError`, `GogPdfViewerConfig`. The root does not export it.

A PDF on the page, with our own toolbar. It stands on `pdfjs-dist`, which the app installs and whose files the app serves. **One command does both**:

```bash
ng generate @guildofgleks/ui:pdf-viewer
```

It takes `--project`, and changes nothing the second time. By hand: `npm install pdfjs-dist@^4.10.38` (another major is refused, and newer ones up to
6.2.107 let a prepared file run a script), and in the `assets` of `angular.json`:

```json
{ "glob": "pdf.worker.min.mjs", "input": "node_modules/pdfjs-dist/legacy/build", "output": "pdfjs" },
{ "glob": "**/*", "input": "node_modules/pdfjs-dist/cmaps", "output": "pdfjs/cmaps" },
{ "glob": "**/*", "input": "node_modules/pdfjs-dist/standard_fonts", "output": "pdfjs/standard_fonts" }
```

Served from elsewhere, `provideGogPdfViewer({ assetsUrl: '/static/pdfjs/' })`. The server has to send `.mjs` as `text/javascript`.

```html
<gog-pdf-viewer
  ariaLabel="Contract"
  [src]="file()"
  fileName="contract.pdf"
  [(page)]="page"
  (gogError)="report($event)"
/>
```

| Input       | Type                                   | Default   | Notes                                                                                                                      |
| ----------- | -------------------------------------- | --------- | -------------------------------------------------------------------------------------------------------------------------- |
| `src`       | `string \| Blob \| Uint8Array \| null` | `null`    | an address, or the bytes; load a file behind a login with `HttpClient` and give the `Blob`                                 |
| `page`      | `number`, two-way                      | `1`       | from 1; it follows the scroll, and setting it scrolls there                                                                |
| `zoom`      | `number \| 'width' \| 'page'`, two-way | `'width'` | `1` is the size on paper; the fits follow the size of the viewer, and a larger page is made to fit too                     |
| `rotation`  | `number`, two-way                      | `0`       | `90`, `180` or `270`, clockwise from the way the file has the pages. It stays for the next `src`; a download is not turned |
| `fileName`  | `string`                               | `''`      | what a download is called; unset, the last part of the address                                                             |
| `hideTools` | `boolean`                              | `false`   | the pages alone                                                                                                            |
| `ariaLabel` | `string`                               | `''`      | names the document; unset, `labels.pdfViewer`                                                                              |

Outputs: `gogLoad` `number`, how many pages; `gogError` `GogPdfError`: `'network'` (it did not arrive), `'broken'` (it is not a PDF
that can be read), `'engine'` (`pdfjs-dist` or its worker did not start; development mode says why). Methods: `goTo(page)`;
`find(text)`, which marks every place, goes to the nearest one ahead and resolves with how many there are (`''` puts the marks away), `findNext()`,
`findPrevious()`.

- **A protected file is not an error**: the viewer asks for the password itself.
- A PDF's script never runs. Its links open in a new tab, and only `http`, `https` and `mailto` ones.
- **A strict CSP** needs nothing for text and fonts. Images in JPEG 2000, which some scanners write, need `'wasm-unsafe-eval'` in
  `script-src`, also on the worker's own response; without it the place of the image is empty.
- Text can be selected and copied, and a screen reader reads it, on the pages near the window; the others get theirs as they are scrolled to. A scan has no text.
- The search does not count case, Latin accents or line breaks. A word hyphenated over two lines is not found whole. **Ctrl+F opens it while the focus is
  in the viewer** and has its tools: the browser's own search sees only the pages that are drawn.
- There is no printing: offer the download.
- Tokens: `--gog-pdf-viewer-*`. `-height` is the whole viewer. The page stays white in a dark theme.

#### `gog-tree`

Since 21.21.0. A tree of your own objects: name the fields, as on `gog-select`, and change nothing in the
data.

```html
<gog-tree
  ariaLabel="Departments"
  [nodes]="departments"
  selectionMode="checkbox"
  [(selection)]="selectedIds"
  [(expanded)]="openIds"
  filter
/>
```

| Input                | Type                                                | Default                               | Notes                                                                         |
| -------------------- | --------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| `nodes`              | `readonly TNode[]`                                  | `[]`                                  | the top level; never changed                                                  |
| `nodeLabel`          | `GogOptionAccessor<TNode, string>`                  | `'name'`                              | a path or a function, like the five below                                     |
| `nodeKey`            | `GogOptionAccessor<TNode, unknown>`                 | `'id'`                                | unique in the whole tree; what `selection` and `expanded` hold                |
| `nodeChildren`       | `GogOptionAccessor<TNode, readonly TNode[]>`        | `'children'`                          |                                                                               |
| `nodeDisabled`       | `GogOptionAccessor<TNode, boolean>`                 | `'disabled'`                          | cannot be chosen, can still be opened                                         |
| `nodeIcon`           | `GogOptionAccessor<TNode, GogIconName> \| null`     | `null`                                | an icon before the label                                                      |
| `nodeLeaf`           | `GogOptionAccessor<TNode, boolean>`                 | `'leaf'`                              | with `loadChildren`: known to have none, so no arrow                          |
| `loadChildren`       | `((node: TNode) => Promise \| Observable) \| null`  | `null`                                | children on first opening, below                                              |
| `selectionMode`      | `'none' \| 'single' \| 'multiple' \| 'checkbox'`    | `'none'`                              | `'none'`: a click on a row opens it                                           |
| `leavesOnly`         | `boolean`                                           | `false`                               | only nodes without children are in `selection`; a click on any other opens it |
| `selection`          | `readonly TKey[]` (two-way)                         | `[]`                                  | keys, an array in every mode                                                  |
| `expanded`           | `readonly TKey[]` (two-way)                         | `[]`                                  | keys of the open nodes                                                        |
| `guides`             | `boolean`                                           | `false`                               | lines from a node to its children                                             |
| `filter`             | `boolean`                                           | `false`                               | a search box; shows the matches, their parents, and what is under them        |
| `filterMatch`        | `((node: TNode, query: string) => boolean) \| null` | `null`                                | unset, the label contains the query                                           |
| `filterPlaceholder`  | `string`                                            | `'Search...'`                         |                                                                               |
| `filterEmptyMessage` | `string`                                            | `'No matches'`                        |                                                                               |
| `ariaLabel`          | `string`                                            | `''`                                  | give it always                                                                |
| `maxHeight`          | `string`                                            | `''`                                  | any CSS length; past it the tree scrolls inside itself                        |
| `size`               | `GogSize`                                           | `'md'`, via `GOG_CONFIG.control.size` |                                                                               |

Outputs: `gogNodeClick` (the node; a click or Enter) and `gogLoadError` (`{ node, error }`). Methods:
`expandAll()`, `collapseAll()`, `reload(key?)`, and `nodeOf(element)`, which is made for a context menu:
`[gogContextMenuResolve]="tree.nodeOf"`.

**Checkboxes.** A node with children is checked when all of them are, and shows a dash when some are.
`selection` then holds the key of every checked node, parents included. Reading is looser than writing: a
parent's key alone means everything under it, and all the leaves mean the parent. Checking a parent skips
disabled nodes, and during a search the ones it hides. A key with no node in the tree stays in
`selection`. With `leavesOnly` a parent can still be checked, and `selection` holds only the leaves — and the
key of a checked branch whose children have not been loaded.

**`loadChildren`** is asked of a node whose children are `undefined` or `null` — `[]` says there are none —
when it is first opened. The answer is kept by key, so it outlives new `nodes`; `reload(key)` forgets it. A
node whose children failed to come closes, and opening it again asks again:

```ts
load = (folder: Folder) => this.http.get<Folder[]>(`/api/folders/${folder.id}/children`);
```

**Custom rows** — `gogTreeNode`, in place of the icon and the label. Its context: the node, `label`, `level`,
`expanded`, `expandable`, `selected`, `partial`, `disabled`; bind `gogTreeNodeTypeOf` to the same `nodes` to
type it. A button or a link inside does not select the
row.

```html
<gog-tree ariaLabel="Folders" [nodes]="folders">
  <ng-template gogTreeNode [gogTreeNodeTypeOf]="folders" let-folder let-label="label">
    {{ label }} <gog-badge [value]="folder.count" variant="neutral" />
  </ng-template>
</gog-tree>
```

**Keyboard**: one tab stop. ArrowUp/ArrowDown, Home and End move; ArrowRight opens a node, then goes into it;
ArrowLeft closes it, then goes to its parent (the two swap in RTL); `*` opens every node beside this one; a
letter goes to the next label it starts. Space chooses, Enter chooses and raises `gogNodeClick`. With
`'multiple'`: a click adds a node or takes it away, Shift with a click or Space adds all the way from the
last one, and Ctrl+A adds all in sight.

It is not a form control, and has no drag and drop and no `virtualize`.

Tokens: `--gog-tree-*`; the boxes are `--gog-checkbox-*`. Label: `GOG_CONFIG.labels.treeSearch`.

#### `gog-tree-select`

Since 21.21.0. A field that opens a `gog-tree` and holds the key, or the keys, of what is chosen there.
A form control.

```html
<gog-tree-select
  label="Departments"
  [nodes]="departments"
  selectionMode="checkbox"
  [(value)]="departmentIds"
  filter
  clearable
/>
```

From `gog-tree`, with the same meaning and defaults: `nodes`, `nodeLabel`, `nodeKey`, `nodeChildren`,
`nodeDisabled`, `nodeIcon`, `nodeLeaf`, `loadChildren`, `leavesOnly`, `expanded` (two-way),
`filterPlaceholder`, `filterEmptyMessage`, `filterMatch`, the `gogTreeNode` slot, `(gogLoadError)` and
`reload(key?)`. From `gog-select`: `label`, `ariaLabel`, `placeholder`, `clearable`, `clearAriaLabel`,
`minWidth`, `errorMessage`, `errorDisplay`, `size`, `dropdownDirection`, `dropdownZIndex`,
`dropdownWidth`, `dropdownMaxHeight`, `appendToBody`, `disabled`, `fullWidth`, `floatLabel`,
`floatLabelShowPlaceholder`, `filter` (also `GOG_CONFIG.dropdown.filter`) and the `gogDropdownChevron`
slot. Its own:

| Input           | Type                                   | Default    | Notes                                                                                   |
| --------------- | -------------------------------------- | ---------- | --------------------------------------------------------------------------------------- |
| `selectionMode` | `'single' \| 'multiple' \| 'checkbox'` | `'single'` | `'single'` closes the panel on a choice; the others keep it open, and a click toggles   |
| `value`         | `TValue` (two-way)                     | `null`     | `'single'`: a key or `null`. Otherwise an array of keys, `[]` when cleared              |
| `missingLabel`  | `((key: unknown) => string) \| null`   | `null`     | names a chosen key that has no node, such as one in a branch not loaded; unset, the key |

With checkboxes the field names a node checked whole once, not everything under it; what does not fit is
`+N`, with the whole list in a tooltip. `value` is what `gog-tree`'s `selection` would be — every checked
node, parents included — unless `leavesOnly` is set.

The panel opens on what is chosen, with the way to it open. Children brought by `loadChildren` stay while
it is closed.

**Keyboard**: Enter or Space opens and closes; an arrow goes into the panel, to the search box first if
there is one, and ArrowDown from there to the tree; then the tree's own keys. Escape closes and goes back to
the field, Tab goes on past it.

Tokens: `--gog-tree-select-panel-max-height`, `--gog-tree-select-panel-padding`; the field and the panel are
`--gog-multiselect-*`, the rows `--gog-tree-*`.

### Layout & navigation

#### `gog-accordion`

| Input                             | Type                                                                               | Default                                                        |
| --------------------------------- | ---------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `items`                           | `readonly GogAccordionItem[]` (`{ id, title, disabled?, [key: string]: unknown }`) | `[]`                                                           |
| `size`                            | `GogSize \| undefined`                                                             | `'lg'` (not `'md'`); via `GOG_CONFIG.accordion.size`           |
| `expandFirst`, `multi`, `loading` | `boolean`                                                                          | `false`                                                        |
| `skeletonCount`                   | `number`                                                                           | `3` — rows shown while `loading` with no `items` or panels yet |
| `showChevron`                     | `boolean`                                                                          | `true`                                                         |
| `headingLevel`                    | `2\|3\|4\|5\|6 \| undefined`                                                       | `undefined` — wraps headers in `role="heading"` when set       |
| `ripple`                          | `boolean \| undefined`                                                             | `false`; via `GOG_CONFIG.ripple.enabled`                       |

Models: `openIds: ReadonlySet<string | number>`, and `openId: string | number | null` — the one open
section, for single-open mode. They mirror each other, so bind one; writing `openId` closes every
other section, so with `multi` bind `openIds`. Output: `gogToggle: { item, open }`.

Slots: `<ng-template gogAccordionHeader let-item let-open="open">`,
`<ng-template gogAccordionContent let-item>`, `<ng-template gogAccordionChevron let-item let-open="open">`.
This is the library's canonical example of the slot pattern — copy its shape for anything similar.
A `gogAccordionHeader` template does **not** inherit the theme's title casing and tracking
(`--gog-accordion-header-text-transform`, `--gog-accordion-letter-spacing`): those style the
default title only, so a template's markup renders as written — apply them yourself to the part
that is a title if you want it to match.

```html
<gog-accordion [items]="faqItems" [multi]="true">
  <ng-template gogAccordionContent let-item>{{ item.answer }}</ng-template>
</gog-accordion>
```

**`gog-accordion-panel` — sections with markup of their own.** `items` suits like things sharing one
template; when the sections differ, declare each one instead of switching on `item.id`. Everything
else (`multi`, `openId`, `expandFirst`, `loading`, sizes, keyboard) is the accordion's and works the
same.

| Input      | Type                            | Default                                                           |
| ---------- | ------------------------------- | ----------------------------------------------------------------- |
| `panelId`  | `string \| number \| undefined` | generated — set it when `openId`/`openIds` must name the panel    |
| `title`    | `string`                        | `''` — the header text, unless a `gogAccordionHeader` replaces it |
| `disabled` | `boolean`                       | `false`                                                           |

```html
<gog-accordion [(openId)]="section">
  <gog-accordion-panel panelId="contact" title="Contact"><app-contact-form /></gog-accordion-panel>
  <gog-accordion-panel panelId="billing" [disabled]="!canBill()">
    <ng-template gogAccordionHeader let-open="open">Billing <gog-tag>New</gog-tag></ng-template>
    <ng-template gogAccordionContent><app-billing /></ng-template>
  </gog-accordion-panel>
</gog-accordion>
```

- Content written directly in a panel is created at once and hidden while closed. Inside
  `gogAccordionContent` it is created the first time the panel opens, and kept — `gogTabContent`'s
  rule.
- `gogAccordionHeader` and `gogAccordionChevron` inside a panel apply to that panel; on the accordion
  they apply to every panel without its own. `let-item` and `gogToggle`'s `item` are
  `{ id, title, disabled }`.
- `id`, `class` and `data-*` on a panel stay yours: it is the row's own element, so `id="billing"`
  is an anchor target. The input is `panelId` for that reason.
- Put panels directly in the accordion, `@if` and `@for` included. One inside a wrapper component
  opens and closes, but `expandFirst` and `loading` do not count it, and it draws the outer border
  and corners of a first and last row.

#### `gog-collapsible` + `gogCollapsibleTrigger` / `gogCollapsibleContent`

**Headless primitive** — owns no markup at all, just open/close state plus two attribute
directives you place on your own elements. Use this when `gog-accordion`'s opinionated markup
doesn't fit (e.g. a sidebar nav group).

| Input (on `gog-collapsible`) | Type      | Default                                                    |
| ---------------------------- | --------- | ---------------------------------------------------------- |
| `disabled`                   | `boolean` | `false`                                                    |
| `collapseOnFocusOut`         | `boolean` | `false` — close once focus leaves both trigger and content |

Model: `open: boolean`.

```html
<gog-collapsible [(open)]="isOpen">
  <button gogCollapsibleTrigger>Advanced options</button>
  <div gogCollapsibleContent>
    <!-- any markup -->
  </div>
</gog-collapsible>
```

**The trigger can be any element.** On a `<button>` or `<a href>` the directive adds only the
ARIA wiring, because the browser already handles focus and keys. On anything else — a `<div>`, a
`<span>` — it also supplies `role="button"`, `tabindex="0"` and Enter/Space, so the control it
announces is one a keyboard can actually reach. If you set `role` or `tabindex` yourself, the
directive leaves both alone: you have said what the element is.

`gogCollapsibleTrigger` takes a **`ripple`** input of its own (`boolean | undefined`, `false`, via
`GOG_CONFIG.ripple.enabled`) — the trigger is your element, but the directive owns the ripple so
you do not have to add `gogRipple` beside it.

An open panel is as tall as its content — `--gog-collapsible-max-height` defaults to
`max-content`. Set it to a length on an instance to cap one deliberately; the panel is
`overflow: hidden`, so a cap **clips** rather than scrolls. (Before 21.4.4 that default was
`480px`, which clipped taller panels silently.) Uncapped, open content stops clipping once it has
finished animating (since 21.15.0), so a `gog-select`, menu or tooltip inside it is not cut off at
its edge; it clips only while opening and closing.

#### `gog-tabs` + `gog-tab`

| Input (on `gog-tabs`)    | Type                                                   | Default                                              |
| ------------------------ | ------------------------------------------------------ | ---------------------------------------------------- |
| `align`                  | `GogTabsAlign` (`'start'\|'center'\|'end'\|'stretch'`) | `'start'`                                            |
| `orientation`            | `GogOrientation`                                       | `'horizontal'`                                       |
| `size`                   | `GogSize`                                              | `'md'`                                               |
| `fullWidth`, `ariaLabel` |                                                        | `false`, `''`                                        |
| `scrollActiveIntoView`   | `boolean`                                              | `true`                                               |
| `showScrollTrack`        | `boolean \| undefined`                                 | follows `scrollActiveIntoView` (hidden when it's on) |
| `ripple`                 | `boolean \| undefined`                                 | `false`; via `GOG_CONFIG.ripple.enabled`             |

Model: `activeIndex: number`. Output: `gogTabChange: number`.

**An `activeIndex` naming a disabled tab is kept, not corrected.** The tablist shows the first
enabled tab, but the model keeps your value, so a tab disabled while its data loads is selected
again the moment it is enabled. A saved index restored onto a tab that is now disabled therefore
reads back unchanged — check the tab's `disabled` if you need to know what is shown.

| Input (on `gog-tab`) | Type                  | Default |
| -------------------- | --------------------- | ------- |
| `label`              | `string`              | `''`    |
| `iconName`           | `GogIconName \| null` | `null`  |
| `disabled`           | `boolean`             | `false` |

Slots: `<ng-template gogTabHeader let-tab let-active="active">` on `gog-tabs` for custom header
markup; `<ng-template gogTabContent>` **inside** a `gog-tab` to make that tab's content **lazy**
(built on first activation, then kept alive) instead of the default (rendered immediately,
hidden via `[hidden]` while inactive — preserves scroll/input state).

```html
<gog-tabs [(activeIndex)]="tabIndex">
  <gog-tab label="Profile"><app-profile /></gog-tab>
  <gog-tab label="Report" iconName="info">
    <ng-template gogTabContent><app-expensive-report /></ng-template>
  </gog-tab>
</gog-tabs>
```

#### `gog-card` + `gogCardHeader` / `gogCardMedia` / `gogCardFooter` / `gogCardLink`

A surface for one self-contained thing — a product tile, a summary, a search result.

| Input           | Type                                                     | Default                                 |
| --------------- | -------------------------------------------------------- | --------------------------------------- |
| `variant`       | `GogSurfaceVariant` (`'outlined'\|'elevated'\|'filled'`) | `'outlined'`                            |
| `size`          | `GogSize`                                                | `'md'` — drives padding and the row gap |
| `disabled`      | `boolean`                                                | `false`                                 |
| `loading`       | `boolean`                                                | `false`                                 |
| `skeletonLines` | `number`                                                 | `2` — body lines shown while `loading`  |

No outputs. Slots, all **attribute** directives on your own elements (not `ng-template`):
`gogCardHeader`, `gogCardMedia`, `gogCardFooter`, `gogCardLink`. Layout order is fixed by the
component — media, heading, body (the default slot), footer — not by the order you write them.

```html
<gog-card>
  <img gogCardMedia [src]="person.photo" alt="" />
  <h3 gogCardHeader><a gogCardLink [routerLink]="['/people', person.id]">{{ person.name }}</a></h3>
  <p>{{ person.role }}</p>
  <div gogCardFooter>
    <gog-button size="xsm" (gogClick)="shortlist(person)">Shortlist</gog-button>
  </div>
</gog-card>
```

- **`gogCardHeader` names the card.** The card reads that element's `id` (minting one if it has
  none) and points its own `aria-labelledby` at it, with `role="group"`. A card with no header
  gets neither — an unnamed group is noise, not structure. The heading level is yours; the visual
  size comes from `--gog-card-heading-font-size` regardless of it.
- **There is no `interactive` input, and no `gogClick` output.** A card becomes interactive by
  _containing_ a `gogCardLink`, which stretches that link's hit area over the whole surface. The
  link stays yours: `routerLink`, `href`, `target`, middle-click, "open in new tab" and Enter all
  behave normally, and the focus ring is drawn around the card. `gogCardLink` only applies to
  `<a>` and `<button>` — on a `<div>` it does nothing, deliberately.
- **Other controls inside an interactive card still get their own clicks.** A footer button, a
  checkbox, a second link: each sits above the stretched hit area automatically. The card isolates
  that layering (since 21.15.0), so it never paints over a sticky page header — and an inline
  `gog-select`/`gog-multiselect` panel opened inside an interactive card stays inside it too; give
  one there `[appendToBody]="true"`.
- Two costs of the pattern, inherent to it: text in the card cannot be selected by dragging, and
  a second link is reachable by keyboard but not by clicking the surface around it.
- **`loading`** replaces the content with a title bar plus `skeletonLines` text lines and sets
  `aria-busy`; **`disabled`** dims the card, sets `aria-disabled`, and takes the card link out of
  the tab order. Both make the link non-clickable. For a _refresh_ of a card that already has
  content, project a `gog-spinner-overlay` instead — `loading` is the first-paint treatment.
- `gogCardMedia` runs full-bleed to the card's edges, and rounds into its top corners when it is
  the first element in the card.

#### `gog-panel` + `gogPanelHeader` / `gogPanelFooter`

A titled region of a page — a settings section, a dashboard area, a form group.

| Input           | Type                | Default      |
| --------------- | ------------------- | ------------ |
| `variant`       | `GogSurfaceVariant` | `'elevated'` |
| `size`          | `GogSize`           | `'lg'`       |
| `collapsible`   | `boolean`           | `false`      |
| `disabled`      | `boolean`           | `false`      |
| `loading`       | `boolean`           | `false`      |
| `skeletonLines` | `number`            | `3`          |

Model: `open: boolean` (default `true`, ignored while `collapsible` is off). No outputs beyond
`openChange`. Slots: `gogPanelHeader`, `gogPanelFooter` — attribute directives on your elements.

```html
<gog-panel [collapsible]="true" [(open)]="notificationsOpen">
  <h2 gogPanelHeader>Notifications</h2>
  <gog-checkbox label="Email digest" [(checked)]="emailDigest" />
  <div gogPanelFooter><gog-button size="xsm">Save</gog-button></div>
</gog-panel>
```

- **It is a landmark.** With a `gogPanelHeader` it renders `role="region"` named by that heading —
  which is why the panel gets one and `gog-card` gets `role="group"`: a handful of named regions
  is how a page is navigated, a landmark per card would bury that list.
- **Collapsing composes `gog-collapsible`**, so the state, the id wiring and the animation are the
  library's existing ones. The heading stays a heading: the toggle is a separate `<button>` named
  by it through `aria-labelledby`, with its hit area stretched across the header row so clicking
  the title works for the pointer. Without a header the toggle falls back to
  `GOG_CONFIG.labels.togglePanel` (default `'Toggle section'`).
- **A non-collapsible panel does not clip.** It undoes the collapse geometry it inherits,
  `overflow` included, so a dropdown or menu opened inside it escapes the panel's box. A
  _collapsible_ one clips only while animating, exactly like `gog-collapsible` — once open, an
  overlay inside it is not cut off (since 21.15.0; before, prefer `[appendToBody]` there).
- **`loading` keeps the heading and the footer** and replaces only the body: a page section is
  titled before its content arrives, and blanking the title would move the layout twice.
- **The surface is never itself a link** — there is no `gogPanelLink`. Controls live inside a
  panel, and a region that is a link cannot hold them. Use `gog-card` for that.

#### `gog-breadcrumbs` — from `[items]`, or from `*gogBreadcrumb` elements

Where the current page sits, as a trail. The last item is the current page. Two ways to write one.

**From an array** (since 21.20.0) — the short way. Your objects, first item to current page, read
through accessors as `gog-select` reads options:

```html
<gog-breadcrumbs [items]="trail" (gogItemClick)="go($event)" />
```

```ts
trail = [
  { label: 'Home', href: '/', icon: 'home' },
  { label: 'Orders', href: '/orders' },
  { label: '#1042' }, // the current page: drawn as text with aria-current="page"
];

// The package has no router dependency. With a router, take over the navigation — but not a
// Ctrl/Cmd/Shift/Alt click, which the browser opens in a new tab or window. (A middle click
// raises no `click` at all, so it always reaches the browser.)
go({ item, event }: GogBreadcrumbClick<Crumb>) {
  if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  this.router.navigateByUrl(item.href!);
}
```

A parent with an `href` is an `<a href>`; one without is a button that only emits `gogItemClick`.
`itemLabel`, `itemHref`, `itemIcon` (`'label'`, `'href'`, `'icon'` by default) take a property path
or a function. An `ng-template gogBreadcrumbItem` (context: `$implicit`/`item`, `label`, `current`,
`index`; typed with `gogBreadcrumbItemTypeOf`) replaces what is drawn **inside** each link — the
link, `href` and `aria-current` stay the trail's.

**From your own elements** — for anything the element itself must carry (`routerLink`, query
params, a tooltip): mark one element per item with the structural `*gogBreadcrumb`. When `items`
has entries, it wins.

```html
<gog-breadcrumbs [maxItems]="4">
  <a *gogBreadcrumb routerLink="/">Home</a>
  <a *gogBreadcrumb routerLink="/components">Components</a>
  <span *gogBreadcrumb>Breadcrumbs</span>
</gog-breadcrumbs>
```

| Input           | Type                                                     | Default                      |
| --------------- | -------------------------------------------------------- | ---------------------------- |
| `items`         | `readonly T[]`                                           | `[]` — use `*gogBreadcrumb`  |
| `itemLabel`     | `GogOptionAccessor<T, string>`                           | `'label'`                    |
| `itemHref`      | `GogOptionAccessor<T, string \| null \| undefined>`      | `'href'`                     |
| `itemIcon`      | `GogOptionAccessor<T, GogIconName \| null \| undefined>` | `'icon'`                     |
| `maxItems`      | `number \| null`                                         | `null` — never collapse      |
| `itemsBefore`   | `number`                                                 | `1`                          |
| `itemsAfter`    | `number`                                                 | `2`                          |
| `separatorIcon` | `GogIconName`                                            | `'chevron-right'`            |
| `size`          | `GogSize`                                                | `'md'`                       |
| `ariaLabel`     | `string \| undefined`                                    | `undefined` — `'Breadcrumb'` |

Output: `gogItemClick` — `GogBreadcrumbClick<T>` `{ item, index, event }`, for a parent of `items`.

- **It owns the semantics**: a `<nav>` named by `ariaLabel` (or `GOG_CONFIG.labels.breadcrumbs`),
  an `<ol>` with each item in its own `<li>`, `aria-current="page"` set on the last item's element,
  and separators drawn as `aria-hidden` icons — so never write a `/` or `›` between items yourself,
  a screen reader would read it. The separator mirrors under `dir="rtl"`.
- **Collapsing**: past `maxItems` it keeps `itemsBefore` items, a `…` button
  (`GOG_CONFIG.labels.showBreadcrumbs`, "Show full path") and `itemsAfter` items. The button
  expands the trail in place and moves focus to the first item it revealed. A trail that would hide
  nothing does not collapse.
- **With elements, use `*gogBreadcrumb`, with the star** — the trail needs the template, not the element, to wrap
  each item in a list item and to leave items out while collapsed. One element per item; a
  template with two root elements breaks `aria-current`.
- The items' link, hover, focus and current-page styles live in the baseline stylesheet
  (`utilities.css`), since they are your elements: `--gog-breadcrumbs-*` tokens restyle them.

#### `gog-stepper`

Where a reader is in a multi-step task. **An indicator, not a wizard**: it shows the steps and moves
between them; your app renders each step's content from `activeIndex` and marks a step complete
in its own data — the stepper never decides a step is done.

```html
<gog-stepper [steps]="steps()" [(activeIndex)]="step" /> @switch (step()) { @case (0) {
<app-account-form (done)="complete(0)" /> } @case (1) { <app-address-form (done)="complete(1)" /> }
}
```

```ts
interface GogStep {
  label: string;
  description?: string;
  state?: 'complete' | 'error'; // unset: not started
  disabled?: boolean; // never reachable
  optional?: boolean; // shows "Optional"; a linear stepper does not wait for it
}
```

| Input / model | Type                  | Default        |
| ------------- | --------------------- | -------------- |
| `steps`       | `readonly GogStep[]`  | `[]`           |
| `activeIndex` | `number` (model)      | `0`            |
| `linear`      | `boolean`             | `true`         |
| `orientation` | `GogOrientation`      | `'horizontal'` |
| `size`        | `GogSize`             | `'md'`         |
| `ariaLabel`   | `string \| undefined` | `'Progress'`   |

- **Reachability**: a press can always go back; forward, when `linear`, only as far as every step
  before is `complete` or `optional`. A reachable step is a `<button>`; the current one and the
  unreachable ones are plain text, not disabled buttons — no tab stops to walk past.
- **What it says**: `aria-current="step"` on the current step, and each step's state as hidden
  words after its label ("Account, completed", "Card, has an error"), from
  `GOG_CONFIG.labels.stepCompleted` / `stepError`; `stepOptional` and `stepper` (the list's name)
  too. Change the state in your data to change what is said.
- **Width**: a horizontal step is never narrower than its longest word, so a horizontal row has a
  minimum width; in a narrow container use `orientation="vertical"`.

#### `gog-timeline<T>`

What happened, in order: an order's history, an audit log (since 21.22.0). Your own objects, read
through accessors; the names are `gog-scheduler`'s. Not the scheduler's `timeline` view, which draws
bookings along the hours.

```html
<gog-timeline
  [events]="history()"
  eventDate="modifiedAt"
  eventTitle="operation"
  eventDescription="note"
  groupByDay
/>
```

| Input              | Type                                                                  | Default           | Notes                                                               |
| ------------------ | --------------------------------------------------------------------- | ----------------- | ------------------------------------------------------------------- |
| `events`           | `readonly T[]`                                                        | `[]`              | drawn in the order given, **never sorted**                          |
| `eventDate`        | `GogOptionAccessor<T, Date \| string \| number \| null \| undefined>` | `'date'`          | none or unreadable: drawn without a time                            |
| `eventTitle`       | `GogOptionAccessor<T, string \| null \| undefined>`                   | `'title'`         |                                                                     |
| `eventDescription` | same                                                                  | `'description'`   |                                                                     |
| `eventVariant`     | `GogOptionAccessor<T, GogSeverity \| null \| undefined>`              | `'variant'`       | the mark's colour; anything else is `'accent'`                      |
| `eventIcon`        | `GogOptionAccessor<T, GogIconName \| null \| undefined>`              | `'icon'`          | in the mark; without one it is a dot                                |
| `groupByDay`       | `boolean`                                                             | `false`           | a heading per day, and only the hour in the rows                    |
| `timePosition`     | `GogTimelineTimePosition` (`'above'\|'beside'`)                       | `'above'`         | `'beside'`: a column of its own before the line                     |
| `loading`          | `boolean`                                                             | `false`           | placeholder rows, as many as there are events or three; `aria-busy` |
| `size`             | `GogSize`                                                             | `'md'`            |                                                                     |
| `locale`           | `string \| undefined`                                                 | `'en-US'`         | via `GOG_CONFIG.datepicker.locale`                                  |
| `timeZone`         | `string \| undefined`                                                 | the browser's own | via `GOG_CONFIG.datepicker.timeZone`; the days are read there too   |
| `ariaLabel`        | `string`                                                              | `''`              | names the list                                                      |

No outputs. Two slots on an `<ng-template>`, both with the context `GogTimelineEventContext<T>`
(`$implicit`/`event`, `title`, `description`, `date`, `time`, `index`), typed by binding the same array to
`gogTimelineEventTypeOf` or `gogTimelineMarkerTypeOf`:

```html
<gog-timeline [events]="audit()" eventDate="modifiedAt">
  <ng-template gogTimelineMarker let-record [gogTimelineMarkerTypeOf]="audit()">
    <gog-avatar size="xsm" [name]="record.author" />
  </ng-template>
  <ng-template gogTimelineEvent let-record [gogTimelineEventTypeOf]="audit()">
    <a [routerLink]="record.id">{{ record.field }}</a> was {{ record.was }}
  </ng-template>
</gog-timeline>
```

- **`gogTimelineEvent`** replaces the title and the description, and the time stays the timeline's: do not
  write it again. Links and buttons go here.
- **`gogTimelineMarker`** replaces the mark. It is not hidden from assistive tech as the built-in mark is, so
  put `aria-hidden="true"` on decoration, and an opaque background, or the line shows through.
- **Say what happened in the title.** The colour and the icon are decoration: "Payment failed", not "Payment"
  beside a red mark.
- **Order and paging are yours.** With `groupByDay` an unsorted array shows a day twice. For a long history
  append to `events` from a "Show more" button below; `loading` replaces what is shown, so it is for the first
  load. With no events it draws nothing: use `gog-empty-state`.
- **With SSR, set `timeZone`** (or `GOG_CONFIG.datepicker.timeZone`), or the server renders its own zone's times.
- Tokens: `--gog-timeline-*`: `-marker-ratio` and `-dot-ratio` (of the font size), `-marker-border-*`, `-line-*`,
  `-gap`, `-event-gap`, `-day-gap`, `-time-width` (the column of `'beside'`), and `-<severity>-bg`/`-color`.

#### `gog-descriptions` and `gog-description`

A record as labels and values: an employee, an order (since 21.23.0). A `<dl>`, with a dash for what is missing.

```html
<gog-descriptions [columns]="2" [loading]="employee.isLoading()">
  <gog-description label="Department" [value]="person()?.department" />
  <gog-description label="Hired" [value]="person()?.hired | date" />
  <gog-description label="Status" [value]="person()?.status">
    <gog-tag>{{ person()?.status }}</gog-tag>
  </gog-description>
  <gog-description label="Notes" [value]="person()?.notes" wide />
</gog-descriptions>
```

| `gog-descriptions` | Type                                                 | Default    | Notes                                                            |
| ------------------ | ---------------------------------------------------- | ---------- | ---------------------------------------------------------------- |
| `columns`          | `number`                                             | `1`        | the most there can be; fewer when they do not fit                |
| `labelPosition`    | `GogDescriptionsLabelPosition` (`'beside'\|'above'`) | `'beside'` | `'beside'` becomes `'above'` by itself where there is no room    |
| `dividers`         | `boolean`                                            | `false`    | a line under each row                                            |
| `loading`          | `boolean`                                            | `false`    | the labels stay, a placeholder for each value; `aria-busy`       |
| `emptyText`        | `string`                                             | `''`       | for a missing value; unset, a dash read as `labels.notSpecified` |
| `size`             | `GogSize`                                            | `'md'`     |                                                                  |
| `ariaLabel`        | `string`                                             | `''`       | names the list, where no heading does                            |

| `gog-description` | Type                                    | Default   | Notes                                                           |
| ----------------- | --------------------------------------- | --------- | --------------------------------------------------------------- |
| `label`           | `string`                                | required  | no colon                                                        |
| `value`           | `string \| number \| null \| undefined` | not bound | the text; `null`, `undefined` and blank are missing, `0` is not |
| `wide`            | `boolean`                               | `false`   | takes the whole row                                             |

- **Content between the tags takes the place of the text**: a tag, a link, a button. Bind `value` as well and a missing
  one is a dash, with no `@if` around the tag. Content without `value` is always drawn.
- **Each `gog-description` is a direct child**, inside `@if` or `@for` as well, and not inside a `<div>` or a component of yours.
  It is not in the document itself, so a class on it does nothing.
- **Dates are yours to format**, with a pipe. **No title and no border**: put it in a `gog-panel` or a `gog-card`.
- With `dividers` and several columns give a tag `size="sm"`: a taller one stands lower than the text beside it.
- Several records compared field by field are `gog-table`.
- Tokens: `--gog-descriptions-*`: `-label-width`, `-value-min-width` and `-column-min-width` (in em, what decides when a label
  moves and a column goes), `-gap`, `-row-gap`, `-column-gap`, `-label-*`, `-value-*`, `-empty-color`, `-divider-*`.

#### `gog-paginator`

| Input                           | Type                                             | Default                                            |
| ------------------------------- | ------------------------------------------------ | -------------------------------------------------- |
| `fullWidth`, `totalPages`       | `boolean`, `number`                              | `true`, `1`                                        |
| `rangeMode`                     | `GogPaginatorRangeMode` (`'window'\|'ellipsis'`) | `'window'` — see note                              |
| `visiblePages`                  | `number`                                         | `5` — `'window'` mode only                         |
| `showFirstPage`, `showLastPage` | `boolean`                                        | `false` — `'window'` mode only                     |
| `siblingCount`                  | `number`                                         | `2` — `'ellipsis'` mode only                       |
| `size`                          | `GogSize \| undefined`                           | `'sm'`; via `GOG_CONFIG.paginator.size`            |
| `disabled`, `ariaLabel`         |                                                  | `false`, `'Pagination'`                            |
| `totalRecords`                  | `number \| null`                                 | `null` — see below                                 |
| `pageSize`                      | `model<number>`                                  | `10` — two-way bindable                            |
| `showPageSizeSelect`            | `boolean \| undefined`                           | `false`; via `GOG_CONFIG.paginator`                |
| `pageSizeOptions`               | `readonly number[] \| undefined`                 | `[10, 20, 30, 40, 50]`; via `GOG_CONFIG.paginator` |

The step buttons (`'Previous page'`/`'Next page'`) and the per-page names are configured, not
input-driven: `GOG_CONFIG.labels.previousPage`/`nextPage`, and `labels.page`, a
`(page: number, isCurrent: boolean) => string` formatter defaulting to
`` `Page ${page}` `` / `` `Go to page ${page}` ``. The current page's button carries
`aria-current="page"`, which a screen reader announces itself — so a translated `labels.page`
should not say "current" in the name as well, or it is heard twice.

Models: `page: number` (1-based, self-clamps) and `pageSize: number`.

**`gogPaginate` is the one event to load rows from**, since 21.21.0: `GogPaginateEvent`
(`{ page, pageSize, first }`, `first` being the 0-based index of the page's first row). It comes once
for a press, a new page size or `goTo(page)`, and not when the app binds `page` or the page is clamped.
`pageChange` and `pageSizeChange` both fire when a new size returns to page 1.

**Give it `totalRecords` instead of `totalPages` when you know the row count** — it then derives
the page count from `pageSize` itself, which is what removes the
`computed(() => Math.ceil(total / size))` a consumer would otherwise have to write _and_ keep in
sync with the rows-per-page select:

```html
<gog-paginator
  [(page)]="page"
  [(pageSize)]="size"
  [totalRecords]="items().length"
  [showPageSizeSelect]="true"
/>
```

`totalPages` still works and is the right input when the server tells you a page count directly;
`totalRecords` wins when both are set. Changing the page size always returns to page 1 — "page 5"
of 10-row pages is not "page 5" of 50-row ones, so clamping alone would leave the user somewhere
they never asked to be.

`'window'`: a fixed number of page buttons that slides to keep the current page centered.
`'ellipsis'`: first/last pinned, `siblingCount` around the current page, "…" fills the gap
(what `gog-table`'s built-in pagination uses).

```html
<gog-paginator [(page)]="page" [totalPages]="totalPages" />
```

#### `gog-table<T>`

**Import from `@guildofgleks/ui/table`** — `GogTableComponent`, `GogColumn` and its template directives, `defaultCompare`, and the table's
event and context types. **The root does not export them** (it did,
deprecated, until 21.13.0), which is what lets a route that loads them lazily keep their code out of
the initial bundle. Their dependencies from the root — buttons, icons, scroll, and for the table
the paginator and select — still land wherever the root does.

| Input                         | Type                                | Default                                                                           |
| ----------------------------- | ----------------------------------- | --------------------------------------------------------------------------------- |
| `value`                       | `readonly T[] \| null \| undefined` | `[]` — `null` and `undefined` are no rows, so `response()?.rows` needs no `?? []` |
| `fullWidth`                   | `boolean`                           | `true`                                                                            |
| `pageSize`                    | `model<number>`                     | `0` (no pagination) — two-way                                                     |
| `showPageSizeSelect`          | `boolean \| undefined`              | `false`; forwarded to the paginator                                               |
| `pageSizeOptions`             | `readonly number[] \| undefined`    | `[10, 20, 30, 40, 50]`; forwarded                                                 |
| `showRowNumbers`, `showTotal` | `boolean`                           | `true`, `false`                                                                   |
| `emptyPlaceholder`            | `string`                            | `'-'` — a cell whose value is null                                                |
| `emptyMessage`                | `string \| undefined`               | `'No data'`; via `GOG_CONFIG.labels.tableEmpty`                                   |
| `ariaLabel`                   | `string \| undefined`               | names the table and its scroll region                                             |

**`<ng-template gogTableEmpty>`** replaces `emptyMessage` when there are no rows. Put a
`gog-empty-state` in it and a table emptied by a filter is announced, which the plain text cell is
not. Import `GogTableEmptyDirective` from `@guildofgleks/ui/table`.

| `paginatorPosition` | `'left'\|'center'\|'right'` | `'center'` |
| `totalPosition` | `'left'\|'right'\|'opposite'` | `'opposite'` |
| `loading` | `boolean` | `false` |
| `showColumnBorders` | `boolean` | `false` |
| `striped` | `boolean` | `false` |
| `showHeader` | `boolean` | `true` |
| `rowClass` | `((row: T, index: number) => string) \| null` | `null` |
| `rowStyle` | `((row: T, index: number) => Record<string, string>) \| null` | `null` |
| `stickyHeader` | `boolean` | `false` — pair with `maxHeight` |
| `maxHeight` | `string \| null` | `null` — any CSS length |
| `size` | `GogSize \| undefined` | `'lg'` (row density — not `'md'`); via `GOG_CONFIG.table.size`. The built-in pagination follows `paginator.size` |
| `lazy` | `boolean` | `false` — see below |
| `sort` | `GogTableSortEvent \| null` | `null` — seeds the sort; see below |
| `totalRecords` | `number \| null` | `null` — `lazy` only |
| `selectionMode` | `GogTableSelectionMode` | `'none'` |
| `selection` | `model<T[]>` | `[]` — two-way bindable |
| `dataKey` | `string` | `''` — row identity field |
| `showSelectionColumn` | `boolean` | `true` (once selection is on) |
| `interactiveRows` | `boolean` | `false` |
| `selectOnRowClick` | `boolean` | `false` — needs `selectionMode` |
| `virtualize` | `boolean` | `false` — needs `maxHeight` + `fullWidth` |

Outputs: `gogSortChange: GogTableSortEvent` (`{ field, direction }`, `{ field: '', direction:
null }` when the third click clears it), `gogPageChange: number` (1-based; **does not fire** on
first render, nor for the page reset a new sort causes — that reset belongs to the sort),
`gogRowClick: GogTableRowClickEvent<T>` (`{ row, index, originalEvent }`), and `gogLoadError`, for
`loadChildren` below.

**`fullWidth` also picks the layout algorithm.** Left at its default the table is `100%` wide with
`table-layout: fixed`; since 21.6.0 `[fullWidth]="false"` makes it `fit-content` with
`table-layout: auto`, so the columns are measured against their content instead of splitting the
total evenly. Before 21.6.0 that split clipped the widest header, and a `width` on the column was
the workaround — under auto layout a stated `width` is a suggestion weighed against content
rather than a hard split, so those can usually go.

**`<ng-template gogRowDetail>`** opens under a row — see _Row detail_ below.

**`virtualize` renders only the rows in view**, for a table long enough that stamping every row is
the cost. It **requires `maxHeight` and `fullWidth`**, does nothing without either, and says which
is missing in a dev-mode warning rather than half-working:

- Without `maxHeight` the table never scrolls vertically on its own, so there is no viewport to
  window against — the same constraint `stickyHeader` has, below.
- `fullWidth="false"` means `table-layout: auto`, and the browser then sizes columns from the rows
  that are **rendered**. Measured: rendering 2 of 24 rows moved columns by up to 7.8px, so a
  windowed table would shift its own columns as you scroll.

Unlike the three dropdowns' `virtualize`, this one deals in rows whose heights genuinely differ —
**a table row's height cannot be pinned**, because `height` on a `<tr>` or `<td>` is a _minimum_ in
table layout, so a cell whose content wraps makes its row taller and no CSS stops it. The window
measures each row as it renders and corrects itself, which means the scroll height is an estimate
that sharpens as you scroll rather than an exact figure from the start.

What else changes while it is on: `Ctrl+F` finds only the rendered rows, CSS targeting
`:last-child` matches the last rendered one, and with `interactiveRows` scrolling a focused row out
of view moves focus to the scroll region, because the row it was on no longer exists.
`aria-rowcount` and `aria-rowindex` keep the announced size and position honest, and every index
the table hands out — `gogRowClick`'s `index`, the `showRowNumbers` column, and
`GogColumnBodyContext.index` — still counts from the top of the page rather than the top of the
window. There is a ceiling: Chrome clamps an element at 33 554 426px, about **745 000 rows** at 45px, and a dev-mode warning says so once when a table passes it — past that the rows stay correct while the scrollbar stops reaching the end of the data.

**Nested rows** are `rowChildren`, below.

**Where `gog-table` stops.** No collapsing of **row groups**, no editing in place. `[lazy]="true"` keeps the
_fetch_ small, which is usually the half that hurts; `virtualize` above is the DOM half, and
neither substitutes for the other. If a request needs more, it needs a data grid, and
this is not one — say so rather than reaching for `::ng-deep`.

**Frozen columns**, since 21.23.0: `frozen` on a `gog-column` holds it at the start of the table while the rest scrolls sideways, and
`frozen="end"` at the end. A frozen column is drawn at its edge wherever it is declared; the checkbox, the row number and the expand button are
held with the first one. In a table too narrow to leave half of its width to the other columns nothing is held. Give the
columns a `width` or a `minWidth`, or there is nothing to scroll. `stickyHeader` is the other axis and works with it.
With `reorderable`, a header moves among the frozen columns or among the rest, never from one to the other, and `columnOrder` keeps the place a
frozen column would have if it were not. With `resizable`, a frozen column stops growing at the point where the table would let go of it, and one
held at the end has its handle at its start. The heading of a group stays in sight.

**`stickyHeader` needs `maxHeight`** (both since 21.6.0 for the pairing). A sticky element
resolves against its nearest scroll container, and the table wraps itself in a `gog-scroll`;
once that scroller moves on either axis it is a scroll container on _both_, because CSS coerces
`overflow-y: visible` to `auto` beside a scrolling `overflow-x` (and `clip` to `hidden`). So the
header can only ever stick to something inside the table — and without `maxHeight` that viewport
is exactly as tall as its content and never scrolls, so there is nothing to stick to.

```html
<gog-table [value]="rows" maxHeight="260px" [stickyHeader]="true">…</gog-table>
```

A capped table draws its frame on the scroll viewport rather than on the table, so the frame stays
put while rows scroll, and with `stickyHeader` the vertical scrollbar starts below the header
(since 21.15.0).

`maxHeight` takes any CSS length and is what makes the table own its vertical scrolling. Left
`null`, the table grows to its content and an ancestor scrolls it — the header then follows that
ancestor's scroll like everything else, which is the pre-21.6.0 behaviour and is fine as long as
you are not asking for a sticky header.

Columns are declared as **projected `gog-column` children**, not an input array:

```html
<gog-table [value]="rows">
  <gog-column field="name" header="Name" sortable="true" />
  <gog-column field="email" header="Email" />
  <gog-column field="status" header="Status">
    <ng-template gogColumnBody [gogColumnBodyTypeOf]="rows" let-row let-value="value">
      <gog-tag [variant]="row.active ? 'success' : 'danger'">{{ value }}</gog-tag>
    </ng-template>
  </gog-column>
</gog-table>
```

| `gog-column` input              | Type                                           | Default              |
| ------------------------------- | ---------------------------------------------- | -------------------- |
| `field`                         | `string`, a name or a dot-path                 | **required**, unique |
| `header`                        | `string`                                       | `''`                 |
| `sortable`                      | `boolean`                                      | `false`              |
| `width`, `minWidth`, `maxWidth` | `string`, any CSS length                       | `''`                 |
| `frozen`                        | `GogColumnFrozen`: `'start' \| 'end' \| false` | `false`              |
| `align`                         | `GogColumnAlign`: `'start'\|'center'\|'end'`   | `'start'`            |
| `cellClass`                     | `string \| (row, index) => string`             | `''`                 |
| `comparator`                    | `((a: unknown, b: unknown) => number) \| null` | `null`               |
| `filterable`, `filterMatch`     | see _Searching the rows_ and _Column filters_  | `true`, `'contains'` |

**`minWidth` makes the table scroll sideways** where the columns no longer fit, instead of squeezing them.
Columns with no `width` share the room equally, so the widest `minWidth` among them holds for each; give a
column a `width` to size it alone.

**Columns can come from a loop or sit behind `@if`**, in an `<ng-container>` too, and reordering the
loop's array reorders them. Keep `field` unique, an actions column included.

**`rowClass` and `cellClass` need a global class.** The `<tr>` and `<td>` belong to `gog-table`, so a
class from your component's own stylesheet does not match them under Angular's default encapsulation;
use a utility or a class from `styles.css`, or `rowStyle` for inline styles. Both functions take the
row and its index on the page. A typed callback (`(row: Order) => string`) is accepted as it is.

```html
<gog-table [value]="orders()" striped [rowStyle]="overdueStyle">
  <gog-column field="client" header="Client" cellClass="fw-bold" />
  <gog-column field="total" header="Total" align="end" sortable />
</gog-table>
```

**`[showHeader]="false"`** renders no `<thead>`: no titles, sorting, filters or select-all, and no
column names for a screen reader.

##### Resizable columns

`[resizable]="true"` lets the reader drag a header's edge, or Tab to it and use the arrow keys (Shift
for a larger step, Home for the narrowest, Escape to drop a drag).

| Input          | Type                            | Default                            |
| -------------- | ------------------------------- | ---------------------------------- |
| `resizable`    | `boolean`                       | `false`; on a `gog-column`, `true` |
| `resizeMode`   | `GogTableResizeMode`            | `'expand'`                         |
| `columnWidths` | `model<Record<string, number>>` | `{}` — px by `field`, two-way      |

- **`'expand'`** grows the table, which then scrolls sideways, and leaves the other columns alone.
  **`'fit'`** keeps the table's width and takes from the next column.
- **`(columnWidthsChange)` fires once per drag**, with every column, so save it as it comes and bind
  it back on load. `{}` restores the columns' own widths.
- A column's `minWidth` and `maxWidth` bound it when they are in `px` or `%`; the floor is 48px
  otherwise.

```html
<gog-table [value]="rows" [resizable]="true" [(columnWidths)]="widths">
  <gog-column field="name" header="Name" minWidth="120px" />
  <gog-column field="actions" [resizable]="false" width="80px" />
</gog-table>
```

##### Reorderable columns

`[reorderable]="true"` lets the reader drag a header to another place with a mouse or a pen, or press
Ctrl+Shift+ArrowLeft/ArrowRight on it. Every header then takes focus, not only the sortable ones. A
drag does not sort, Escape drops it, and dragging to the side of a scrolled table scrolls it. Touch
does not reorder: a finger scrolls.

| Input         | Type                       | Default                                      |
| ------------- | -------------------------- | -------------------------------------------- |
| `reorderable` | `boolean`                  | `false`                                      |
| `columnOrder` | `model<readonly string[]>` | `[]`, the declared order — `field`s, two-way |

- **Save `(columnOrderChange)` as it comes** and bind it back on load. `[]` restores the declared order.
- A saved order survives the columns changing: one it does not name appears where the template
  declares it, and one hidden behind `@if` comes back to its place.
- `columnOrder` works without `reorderable` too, for a settings dialog of your own.

```html
<gog-table [value]="rows" [reorderable]="true" [(columnOrder)]="order">
  <gog-column field="name" header="Name" />
  <gog-column field="team" header="Team" />
</gog-table>
```

##### Row detail

A `gogRowDetail` template is shown under an open row, across the whole table. Having the template is
all it takes: the table adds the column of buttons itself, first.

| Input           | Type                                 | Default                                    |
| --------------- | ------------------------------------ | ------------------------------------------ |
| `expandedRows`  | `model<T[]>`                         | `[]` — the open rows, two-way              |
| `expandMode`    | `GogTableExpandMode`                 | `'multiple'`; `'single'` keeps one open    |
| `rowExpandable` | `((row: T) => boolean) \| undefined` | every row; a row it refuses gets no button |

```html
<gog-table [value]="orders()" dataKey="id" [(expandedRows)]="open">
  <gog-column field="id" header="Order" />
  <ng-template gogRowDetail [gogRowDetailTypeOf]="orders()" let-order let-index="index">
    <app-order-lines [order]="order" />
  </ng-template>
</gog-table>
```

- **Set `dataKey`** if the rows are ever fetched again; without it, new objects are closed rows.
- The template is created when the row opens and destroyed when it closes, so a component in it loads
  its data on demand. `(expandedRowsChange)` fires at the same moment.
- The state is yours: `open.set([])` closes everything, `open.set(orders())` opens it. To open a row
  by pressing it anywhere, set `interactiveRows` and write `expandedRows` from `gogRowClick`.
- `gogRowDetailTypeOf` types `let-order` from the array you bind; it is never read at runtime.
- A table inside the detail is an ordinary `gog-table`.
- `virtualize` is off in a table with a `gogRowDetail`, with a dev-mode warning.

##### Row groups — `groupBy`

`groupBy="team"` puts the rows with one value of that field together, under a heading row. The data
needs no order of its own.

| Input          | Type                   | Default                                            |
| -------------- | ---------------------- | -------------------------------------------------- |
| `groupBy`      | `string`               | `''` — a field, dot-paths included                 |
| `groupDisplay` | `GogTableGroupDisplay` | `'heading'`; `'span'` is one cell beside the group |

```html
<gog-table [value]="people()" groupBy="team">
  <gog-column field="name" header="Name" [sortable]="true" />
  <ng-template gogRowGroup [gogRowGroupTypeOf]="people()" let-team let-rows="rows">
    {{ team }}: {{ rows.length }}
  </ng-template>
</gog-table>
```

- Without a `gogRowGroup` template the heading is the value. `gogRowGroupTypeOf` types `rows`. `let-team` is `unknown`, as a cell's
  `value` is; take anything more from `rows[0]`.
- **Groups come in the order the data first mentions them**, and a sort works inside each. Sorting by
  the `groupBy` column orders the groups.
- `pageSize` counts rows and not headings. A group that runs over a page is headed again on the next,
  and `rows` is the whole of it.
- **`groupDisplay="span"`** needs a column for the field, which draws the cell, and no `gogRowDetail`;
  otherwise the groups get headings and a dev-mode warning. The spanning cell belongs to no row: a
  press on it fires no `gogRowClick`, and `rowOf` gives `null`.
- Under `lazy` the server orders the rows; the table joins neighbours, and `rows` is this page's.
- `virtualize` is off with it, with a dev-mode warning.

##### Nested rows — `rowChildren`

`rowChildren="children"` shows the rows as a tree: a row with nested ones gets an arrow, and they open
under it in the same columns. It **needs `dataKey`**, unique in the whole tree. For a tree without columns
use `gog-tree`.

| Input              | Type                                          | Default                                       |
| ------------------ | --------------------------------------------- | --------------------------------------------- |
| `rowChildren`      | `GogOptionAccessor<T, readonly T[]> \| null`  | `null` — a field, or a function of the row    |
| `treeColumn`       | `string`                                      | the first column — where the arrows are       |
| `expandedKeys`     | `model<readonly TKey[]>`                      | `[]` — `dataKey`s of the open rows, two-way   |
| `loadChildren`     | `((row: T) => Promise \| Observable) \| null` | `null` — fetches nested rows on first opening |
| `rowLeaf`          | `GogOptionAccessor<T, boolean>`               | `'leaf'` — with `loadChildren`: no arrow      |
| `selectionCascade` | `boolean`                                     | `false` — ties a parent to those under it     |

```html
<gog-table
  #table
  [value]="departments()"
  dataKey="id"
  rowChildren="children"
  [(expandedKeys)]="openIds"
  selectionMode="multiple"
  [selectionCascade]="true"
  [(selection)]="selected"
>
  <gog-column field="name" header="Department" [sortable]="true" />
  <gog-column field="people" header="People" [sortable]="true" />
</gog-table>
```

- **`expandedKeys` holds keys and `expandedRows` holds rows**: the first is nested rows, the second the
  `gogRowDetail` under a row. Both work in one table.
- A sort orders each level by itself. `filter` keeps what it finds with its parents and what is under it,
  opens the way to it, and never writes to `expandedKeys`.
- **Pages count the top level**, and so do `showTotal`, the row numbers and `totalRecords`, so a page never
  cuts a branch. `gogRowClick`'s `index` counts every row on the page.
- **`selectionCascade`** needs `selectionMode="multiple"`. Checking a row checks all under it, and a row is
  checked when all under it are; `selection` then holds every checked row, parents included. Without it each
  row is chosen by itself, and select-all takes the rows in sight.
- **`loadChildren`** is asked of a row whose own nested rows are `undefined` or `null`; `[]` says it has none.
  The table keeps the answer and never changes `value`. A failure closes the row and emits
  `gogLoadError: { row, error }`; opening it again tries again. `rowChildren` is then optional.
- Methods: `expandAll()` (only what is already known), `collapseAll()`, `reloadChildren(key?)`.
- Under `lazy`, nested rows are shown in the order they come; call `reloadChildren()` after a new sort if it
  is to reach them.
- `groupBy` does nothing with it and `virtualize` is off, each with a dev-mode warning.
- It stays a plain `table` for assistive tech: the arrow is a button with `aria-expanded`
  (`GOG_CONFIG.labels.tableRowChildren`), and a nested row's level is said in hidden words
  (`tableRowLevel`). Tokens: `--gog-table-tree-indent`, `--gog-table-tree-gap`.

##### A context menu on the rows — `rowOf`

`table.rowOf(element)` is the row an element belongs to, or `null`. It is made to be handed straight
to `gogContextMenuResolve`:

```html
<gog-table
  #table
  [value]="orders()"
  [interactiveRows]="true"
  [gogContextMenu]="menu"
  [gogContextMenuResolve]="table.rowOf"
  >…</gog-table
>

<gog-context-menu #menu ariaLabel="Order actions">
  <ng-template gogContextMenuContent let-order [gogContextMenuContentTypeOf]="orders()">
    <button gogMenuItem (click)="open(order)">Open</button>
  </ng-template>
</gog-context-menu>
```

- The menu types its data as `T | null`, so read a field as `order?.id`.
- An open `gogRowDetail` counts as its row. Over the header, the paginator and an empty table it is
  `null`, and the browser's own menu stays.
- From the keyboard the menu needs focus in a row: `interactiveRows`, or a control in a cell.
- In a table inside a cell, each table's `rowOf` gives its own row.

##### A table you write yourself — `table[gogTable]`

`GogTableDirective`, from `@guildofgleks/ui/table`, for a table that is not rows of one shape under
columns: names and values, cells that span, rows that differ. It gives your own `<table>` the look of
`gog-table`, from the same `--gog-table-*` tokens, and nothing else: no sorting, paging, selection or
hover. **If the rows are alike, use `gog-table`.**

| Input               | Type                   | Default                             |
| ------------------- | ---------------------- | ----------------------------------- |
| `size`              | `GogSize \| undefined` | `'lg'`; via `GOG_CONFIG.table.size` |
| `striped`           | `boolean`              | `false`                             |
| `showColumnBorders` | `boolean`              | `false`                             |

```html
<table gogTable size="sm">
  <tbody>
    <tr>
      <th scope="row">Blocked</th>
      <td>No</td>
    </tr>
  </tbody>
</table>
```

Write the `<thead>`, `<tbody>` and `<tfoot>` out: rows directly under `<table>` are not styled. Give
every `<th>` a `scope`. The cells are yours, so classes from your component's stylesheet do match
them. Wrap it in `<gog-scroll axis="horizontal">` if it can be wider than its place.

##### Searching the rows — `filter`

`[filter]="search()"` shows only the rows with that text in one of their columns, ignoring case. The
field the reader types into is yours, wherever it stands.

| Input          | Type                                     | Default                                               |
| -------------- | ---------------------------------------- | ----------------------------------------------------- |
| `filter`       | `string`                                 | `''`, every row                                       |
| `filterFields` | `readonly string[] \| null \| undefined` | `[]` — fields with no column to search too, dot-paths |
| `filterable`   | `boolean`                                | `true`, on a `gog-column`; `false` leaves it out      |

```html
<gog-inputfield ariaLabel="Search orders" [(value)]="search" />
<gog-table [value]="orders()" [filter]="search()" [filterFields]="['client.phone']">
  <gog-column field="client.name" header="Client" />
  <gog-column field="actions" [filterable]="false" />
</gog-table>
```

- **It searches the data, not the screen.** A `gogColumnBody` that draws a date or a status name is
  not read, so add the text to the row if it has to be found.
- `filter` is a model since 21.21.0, so a page that holds the table can write `table.filter.set(text)`.
  `table.reset()` clears the text, the column filters, the sort and the page; `table.scrollToTop()` scrolls the rows back.
- A new text goes to page 1, without `gogPageChange`; `showTotal` counts what was found.
- A selected or open row that is filtered out stays in `selection` and `expandedRows`.
- Put a `gog-empty-state` in `gogTableEmpty`, so that finding nothing is announced.
- It does nothing under `lazy`, with a dev-mode warning. For anything cleverer, filter `value`
  yourself in a `computed`.

##### Column filters — `showColumnFilters`

One switch. On, every column has a field under its title that filters by that column alone, together with
the others and with `filter`. Off (the default), there is no such row and nothing is filtered by a column;
what the fields held is kept for when they are back.

```html
<gog-table [value]="orders()" [showColumnFilters]="filtersOn()" [(columnFilters)]="filters">
  <gog-column field="client" header="Client" />
  <gog-column field="status" header="Status" filterMatch="equals">
    <ng-template gogColumnFilter let-value="value" let-set="set" let-size="size">
      <gog-select
        ariaLabel="Filter by status"
        [size]="size"
        clearable
        appendToBody
        [options]="statuses"
        [value]="value"
        (valueChange)="set($event)"
      />
    </ng-template>
  </gog-column>
  <gog-column field="total" header="Total" [filterMatch]="null" />
  <gog-column field="actions" [filterable]="false" />
</gog-table>
```

| Input               | Type                             | Default                                                    |
| ------------------- | -------------------------------- | ---------------------------------------------------------- |
| `showColumnFilters` | `boolean`                        | `false`                                                    |
| `columnFilters`     | `model<Record<string, unknown>>` | `{}` — the values by `field`; bind it to save or seed them |
| `filterMatch`       | `GogColumnFilterMatch \| null`   | `'contains'`, on a `gog-column`; `null` gives it no field  |

- `filterMatch` is `'contains'`, `'startsWith'`, `'equals'` (text, ignoring case) or
  `(value, filter, row) => boolean`. A filter that is not text, a number or a `Date`, has to be the same
  value; a list, as from `gog-multiselect`, matches any one of its values.
- **`<ng-template gogColumnFilter>`** (`GogColumnFilterDirective`) puts another control in the column's place.
  Its context has `value`, `set`, the `size` of the table's own fields, and the header template's. Give the control a name, and a dropdown
  `appendToBody`, or the table's scroll region clips its panel.
- `table.setColumnFilter('city', 'Lviv')` does the same from code, for a field with no column too; `null`,
  `''` and `[]` stop it.
- `[filterMatch]="null"` leaves the column to the table's `filter`; `[filterable]="false"` takes it from both.
- It reads the data and not what a `gogColumnBody` draws, as `filter` does. The row pins with
  `stickyHeader` and stays usable while `loading`. Each field is named by `labels.filterColumn` and the
  column's header.
- **Under `lazy` the table filters nothing**: send `columnFilters` with the request, from
  `(columnFiltersChange)`, and ask for page 1, where the table already is, without a `gogPageChange`.

##### Server-driven tables — `lazy`

By default the table owns the whole data set: it sorts `value` and slices the page itself. With
`[lazy]="true"` it does neither — `value` **is** the current page, already sorted, and the table
renders it untouched. Supply `totalRecords` (without it the table cannot know how many pages
exist, so pagination stays hidden and it warns in dev), then refetch from the two outputs:

```html
<gog-table
  [value]="page()"
  [lazy]="true"
  [totalRecords]="total()"
  [pageSize]="20"
  [loading]="loading()"
  dataKey="id"
  (gogSortChange)="sort.set($event); reload()"
  (gogPageChange)="pageNumber.set($event); reload()"
></gog-table>
```

Row numbers still count from the current page (`(page - 1) * pageSize + i + 1`), and `showTotal`
reports `totalRecords` rather than `value.length`. **Do not** sort or slice `value` yourself in
addition — that is what the flag turns off.

##### Rows per page

`pageSize` is a **`model`**, not an input: `[pageSize]="20"` works exactly as before, and
`[(pageSize)]="size"` becomes possible. That is what makes the rows-per-page select work with no
wiring — the table binds its own model straight to the paginator's, the select writes back
through it, and there is no intermediate signal to keep in sync in either direction.

```html
<!-- off by default; turn it on per table, or app-wide via GOG_CONFIG.paginator -->
<gog-table
  [value]="rows"
  [(pageSize)]="size"
  [showPageSizeSelect]="true"
  [pageSizeOptions]="[5, 10, 20]"
></gog-table>
```

Changing the size returns to page 1 and does **not** emit `gogPageChange` — the consumer already
knows from `pageSizeChange`, and firing both would make a lazy table fetch twice. In `lazy` mode
`pageSizeChange` is the refetch signal; bind `[pageSize]` + `(pageSizeChange)` rather than the
banana-box if you need to act on it.

The footer stays visible at a single page whenever the select is on — hiding it would strand the
user on whatever size produced that one page, with no control left to pick a smaller one.

##### Selection

`selectionMode` turns it on; `[(selection)]` is always a `T[]`, including in `'single'` mode
where it holds zero or one row — one shape rather than a union to narrow on every read.

```html
<gog-table
  [value]="rows"
  selectionMode="multiple"
  [(selection)]="selected"
  dataKey="id"
></gog-table>
```

- **Set `dataKey`.** Without it rows are matched by object identity, so any refetch that produces
  new objects silently drops the selection. It is also the `@for` track key, which is what lets
  the DOM survive a refetch instead of being rebuilt.
- The checkbox column renders automatically (`showSelectionColumn` to turn it off). **With it
  off, a selected row's first cell starts with visually hidden text** — `'Selected'`, via
  `GOG_CONFIG.labels.tableRowSelected` — because nothing else states the selection to a screen
  reader: `aria-selected` on a `<tr>` is supported only in a `grid`, and this is a plain table.
- **`selectOnRowClick` toggles a row's selection when the row itself is pressed** (since 21.15.0),
  the usual partner of `[showSelectionColumn]="false"`. It makes the rows interactive on its own —
  focusable, and toggled by Enter or Space on the focused row — so do not also reach for
  `interactiveRows` to make it keyboard-reachable. A press on a control inside a cell (link,
  button, form field, the row checkbox) keeps its own meaning, and a click that ends a text
  selection inside the row does not toggle. `gogRowClick` still fires; if rows also navigate,
  leave this off rather than selecting and navigating on one press.
- The header select-all appears only in `'multiple'` mode and covers **the current page**, never
  the whole data set: in `lazy` mode the table has never seen the other pages, and a control that
  behaved differently between the two modes would be worse than either.

##### Clickable rows

`gogRowClick` fires on a click regardless, but a `<tr>` is not focusable, so on its own that is a
mouse-only affordance. `interactiveRows` makes rows focusable and styles them as clickable, and
Enter/Space then activate the focused row — only the row itself: those keys on a checkbox, button
or link inside a cell stay with that control (since 21.15.0; before it, Space on the selection
checkbox fired the row instead of ticking the box). If the action is really "open this one thing", a link
or button inside a cell is better than a whole-row target.

`gog-column` inputs: `field` (required, dot-paths ok), `header`, `sortable` (default `false`),
`width`/`minWidth`/`maxWidth`, `comparator` (custom `(a, b) => number`, defaults to a
locale-aware collator for strings). Slots inside a column: `<ng-template gogColumnBody [gogColumnBodyTypeOf]="rows" let-row let-value="value" let-index="index">`
(the `TypeOf` binding types `row`; `value` is `unknown` either way),
`<ng-template gogColumnHeader let-header let-field="field">`. **In a sortable column the header
template renders inside the sort `<button>`**, and it names that button — so keep it to text and
decorative marks: a link, button or form control in it would be a control nested in a control.

**Sorting, empty/loading states and pagination are all built in** — sortable columns toggle
asc → desc → unsorted on click (the header holds a real `<button>`, so Enter and Space work and a
screen reader hears "Name, button"; the state is `aria-sort` on the `<th>`), `loading` shows a spinner in place of rows, an empty `value`
shows `emptyMessage` (`'No data'`), and `pageSize > 0` turns on the internal paginator automatically. You
don't need to hand-roll any of this.

**Data that arrives sorted — set `sort`.** `[sort]="{ field: 'createdAt', direction: 'desc' }"`
makes the header say what the server did; without it a `lazy` table with a server-side default
order shows unsorted headers. A header press still moves the sort, and setting `sort` does not
fire `gogSortChange`, so `[sort]="sort()" (gogSortChange)="sort.set($event)"` is a two-way binding.

#### `gog-scroll`

Drop-in replacement for `overflow: auto` — content still scrolls natively (wheel, touch,
keyboard); only the browser's own scrollbar chrome is replaced with a themeable overlay thumb.
Used internally by several other components (a dialog's body, `gog-select`'s panel,
`gog-tabs`' header row) and equally usable directly in your own markup for any scrollable
region — the library's official recommendation over a raw `overflow-x`/`overflow-y`.

| Input                | Type                                                                     | Default                                                                                                                                                      |
| -------------------- | ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `axis`               | `GogScrollAxis` (`'vertical'\|'horizontal'\|'both'`)                     | `'vertical'`                                                                                                                                                 |
| `size`               | `GogScrollSize \| undefined` (`'normal'\|'thin'`)                        | `'normal'`; via `GOG_CONFIG.scroll.size`                                                                                                                     |
| `autoHide`           | `boolean \| undefined`                                                   | `true`; via `GOG_CONFIG.scroll.autoHide`                                                                                                                     |
| `hideDelay`          | `number \| undefined`                                                    | `800`; via `GOG_CONFIG.scroll.hideDelay`                                                                                                                     |
| `reachThreshold`     | `number`                                                                 | `0`                                                                                                                                                          |
| `focusable`          | `boolean`                                                                | `true` — a tab stop and `role="region"` **only while the content overflows**; turn off when the parent already owns focus (a dialog with its own focus trap) |
| `ariaLabel`          | `string`                                                                 | `''`                                                                                                                                                         |
| `overscrollBehavior` | `GogScrollOverscrollBehavior \| undefined` (`'auto'\|'contain'\|'none'`) | `'auto'`; via `GOG_CONFIG.scroll.overscrollBehavior`                                                                                                         |
| `showTrack`          | `boolean \| undefined`                                                   | `true`; via `GOG_CONFIG.scroll.showTrack`                                                                                                                    |
| `horizontalWheel`    | `boolean \| undefined`                                                   | `false`; via `GOG_CONFIG.scroll.horizontalWheel`                                                                                                             |

**`fill`** (`boolean`, `false`, since 21.23.0) gives the content the viewport's height, so that a child with `height: 100%`
fills it; taller content still scrolls. Without it a percentage has nothing to be a part of.

**`horizontalWheel` turns a vertical wheel into horizontal scrolling** (21.9.0), for the case a
consumer hits first: hover a horizontal-only row, turn the wheel, and the _page_ moves. That is
the browser's own behaviour and the component deliberately did nothing about it until now.

It is off by default because it changes what an existing instance does with a gesture it
currently passes on; `provideGogConfig({ scroll: { horizontalWheel: true } })` turns it on
app-wide. It only acts when the viewport cannot scroll vertically (checked against live
geometry, so `axis="both"` scrolls down while there is down to go), the event carries no
horizontal delta of its own (a trackpad swipe and `Shift`+wheel already work), `ctrlKey` is
clear (pinch-zoom), and there is room left in the direction of the turn. **That last condition is
the point:** at the content's end the event is left alone and the page picks it up, so the wheel
never goes dead over a scrolled-to-the-end region. `overscrollBehavior: 'contain'` still
contains — that boundary is the browser's and this never reaches past it.

Outputs: `gogScroll: GogScrollMetrics`, `gogReachStart`/`gogReachEnd: GogScrollDirection`
(`'vertical' | 'horizontal'`, exported since 21.15.0).
Methods (via template ref): `scrollTo(options)`, `scrollToTop()`, `scrollToBottom()`,
`scrollToLeft()`, `scrollToRight()`.

```html
<gog-scroll size="thin" [focusable]="false" overscrollBehavior="contain" style="max-height: 320px">
  <!-- content that might overflow -->
</gog-scroll>
```

**`--gog-scroll-track-start`** (default `0px`, since 21.15.0) moves the top of the vertical track
down. Set it to the height of anything you pin over the top of the viewport, so the thumb runs
beside the content and not over the pinned part; `gog-table` sets it to its sticky header's height
on its own.

### Overlays

**Overlays and the viewport — the caveat that bites once per project.** `gog-dynamic-dialog`'s backdrop,
`gog-toast-container` and `gog-spinner [overlay]` are `position: fixed`, which covers the viewport
only while no ancestor establishes a containing block. `contain`, `transform`, `filter`,
`backdrop-filter` or `will-change` anywhere above retargets them to that element's box — and
**`gog-scroll` sets `contain: layout style`**, so a dialog opened inside a scroller dims the
scroller rather than the page. Place the dialog and toast outlets in the root component. The
dropdown panels and `gog-menu` sidestep it by rendering into `<body>`.

Those `<body>` overlays — the dropdown panels, the datepicker's panel, `gog-menu` and `gogTooltip`
— follow their trigger while the page scrolls, and close once the trigger has scrolled entirely out
of view (past the viewport or a clipping ancestor), without moving focus (since 21.15.0).

#### `gog-image-viewer`

Since 21.21.0. Photos over the whole window, to look at closely: next and previous, zoom by the buttons, the
wheel, a double click or a pinch, and a drag of the zoomed image.

```html
<gog-carousel
  [items]="photos()"
  [(activeIndex)]="index"
  clickable
  (gogItemClick)="viewing.set(true)"
  ariaLabel="Photos of room 12"
/>
<gog-image-viewer [images]="photos()" [(open)]="viewing" [(activeIndex)]="index" />
```

| Input            | Type                  | Default              | Notes                                               |
| ---------------- | --------------------- | -------------------- | --------------------------------------------------- |
| `images`         | `readonly GogImage[]` | `[]`                 | `{ src, alt, caption?, thumbnail? }`; one is enough |
| `open`           | `model<boolean>`      | `false`              | Escape, the button and a press beside it close it   |
| `activeIndex`    | `model<number>`       | `0`                  | from 0                                              |
| `loop`           | `boolean`             | `false`              |                                                     |
| `showThumbnails` | `boolean`             | `false`              | a row of small copies, from `thumbnail` or `src`    |
| `ariaLabel`      | `string`              | `labels.imageViewer` | names the window                                    |

- A native modal `<dialog>`: put it anywhere, a `gog-dialog` included. No outlet is needed, and the focus goes
  back to what opened it.
- Open it from a real `<button>`, not from a click on an `<img>`.
- Toasts and tooltips of the page are under it while it is open.
- The buttons fade out behind a still mouse. If any image has a caption, every image keeps the room for one.
- Dark in every theme. Labels: `imageViewer`, `closeImageViewer`, `previousImage`, `nextImage`, `zoomIn`,
  `zoomOut`, `imageError`, `slidePosition`. Tokens: `--gog-image-viewer-*`.

#### `gog-menu` + `gogMenuTrigger` / `gogMenuItem`

A command menu. The trigger is a directive on **your own button** — usually the icon button you
already styled — and the items are your own buttons too, so an item can hold an icon, a label and
a shortcut hint without an input per piece:

```html
<button gogButton variant="ghost" [gogMenuTrigger]="rowMenu" aria-label="Row actions">
  <gog-icon name="more-vertical" />
</button>

<gog-menu #rowMenu ariaLabel="Row actions">
  <button gogMenuItem (click)="edit(row)"><gog-icon name="check" /> Edit</button>
  <button gogMenuItem disabled>Transfer ownership</button>
  <button gogMenuItem (click)="remove(row)"><gog-icon name="close" /> Remove</button>
</gog-menu>
```

| Input       | Type                       | Default  | Notes                                                                        |
| ----------- | -------------------------- | -------- | ---------------------------------------------------------------------------- |
| `direction` | `'auto' \| 'up' \| 'down'` | `'auto'` | `'auto'` drops down whenever the panel fits and flips up only when it cannot |
| `ariaLabel` | `string`                   | `''`     | Names the panel itself                                                       |

Methods `open(trigger)`, `close()`, `toggle(trigger)`: the trigger is the element or, since 21.21.0, the
event of the press.

**There is no `appendToBody`.** The panel always renders into `<body>` and is placed from the
trigger's measured rect, so a menu inside `gog-scroll`, `gog-table` or any `overflow: hidden`
ancestor is not clipped and needs no configuration. It also takes the `--gog-dropdown-z` its
trigger inherits, so a menu opened inside a `gog-dialog` stacks above the dialog.

`gogMenuItem` takes a **`ripple`** input (`boolean | undefined`, `false`, via
`GOG_CONFIG.ripple.enabled`). The item is your own `<button>`, but the directive owns the ripple,
so there is no `gogRipple` to add.

Output: `gogClosed` — fires after every close, whatever caused it.

**A submenu** (since 21.21.0) is an item that carries a `gogMenuTrigger` of its own. The menu it opens
is a `gog-menu` like any other, declared beside the first and not inside it; any depth works, and so
does an item of a `gog-context-menu`:

```html
<gog-menu #file ariaLabel="File">
  <button gogMenuItem [gogMenuTrigger]="exportTo">Export</button>
</gog-menu>
<gog-menu #exportTo ariaLabel="Export">
  <button gogMenuItem (click)="pdf()">PDF</button>
</gog-menu>
```

It opens beside the panel — on the inline end, or the other side where there is no room — on hover, on
a click, or with ArrowRight (ArrowLeft in RTL); the opposite arrow and Escape go back one level. Tab, a
press outside and a chosen command close every level, with the focus back on the first trigger. The
item draws its own arrow. An item may also be a link, `<a gogMenuItem routerLink="…">`, which answers
Space as well as Enter.

Public methods, for driving it yourself: `open(trigger, 'first' | 'last' | 'none')`, `close(restoreFocus?)`,
`toggle(trigger)`, and the `isOpen` signal. Since 21.20.0 also `openAt({ x, y }, returnFocusTo,
'first' | 'last')`, which opens at a viewport point instead of under a trigger and closes when the
page scrolls — what `gog-context-menu` is built on. Items are found in the rendered panel, so items
stamped from a template work as well as items written between the tags.

**Keyboard**, the WAI-ARIA menu button pattern: Enter/Space/ArrowDown open with the first item
focused, ArrowUp opens with the last, arrows and Home/End move between items and step over
disabled ones, Escape closes and returns focus to the trigger, Tab closes and lets focus move on.
A press outside closes without pulling focus back.

**Disabling an item** is the native `disabled` attribute on your own button — static or bound,
there is no input for it:

```html
<button gogMenuItem disabled>Transfer ownership</button>
<button gogMenuItem [disabled]="isLocked()" (click)="edit()">Edit</button>
```

A disabled item stays in the list rather than disappearing (removing it would shift the others
under the pointer), the arrow keys step over it, and clicking it does nothing.

**A long menu scrolls itself**, using `gog-scroll` — the same thin, auto-hiding scroller as
everywhere else in the package, with `overscrollBehavior="contain"` so a wheel at the end of the
list does not scroll the page behind it. Arrowing past the last visible item scrolls it into view.

The panel's height is the smallest of three: its own content, `--gog-menu-max-height` (320px by
default), and the room between the trigger and the viewport edge. Lower the token to make a menu
scroll sooner. **In 21.5.0 the token did nothing** — the measured room was written onto the panel
as an inline `max-height`, which beat it; fixed in 21.5.1.

A closed menu renders nothing at all, so its commands are not in the accessibility tree until it
opens.

#### `gog-menubar` + `gogMenubarItem`

Since 21.21.0. An application's main menu: a row of your own buttons and links, each a command, a link,
or — with `gogMenuTrigger` beside it — the way into a `gog-menu`. Submenus are `gog-menu`'s.

```html
<gog-menubar ariaLabel="Main menu">
  <button gogMenubarItem [gogMenuTrigger]="file">File</button>
  <button gogMenubarItem [gogMenuTrigger]="edit">Edit</button>
  <a gogMenubarItem routerLink="/help">Help</a>
</gog-menubar>

<gog-menu #file ariaLabel="File"><button gogMenuItem (click)="save()">Save</button></gog-menu>
<gog-menu #edit ariaLabel="Edit"><button gogMenuItem (click)="undo()">Undo</button></gog-menu>
```

| `gog-menubar` input | Type     | Default | Notes                         |
| ------------------- | -------- | ------- | ----------------------------- |
| `ariaLabel`         | `string` | `''`    | names the bar; give it always |

`gogMenubarItem` takes `ripple`, as `gogMenuItem` does. The `collapsed` signal says whether the bar is
folded.

**It folds by itself** into one button with a list under it when the items stop fitting the width the
bar has — its own width, not the page's, so there is no breakpoint to set. In a flex row it takes the
free room; put a logo or a search box beside it, not in it. The button's name is
`GOG_CONFIG.labels.menubarToggle`, `'Menu'` by default.

**Keyboard**: one tab stop; ArrowLeft/ArrowRight, Home and End move between items, Enter, Space or
ArrowDown open a menu. While one is open, moving to another item — by arrow, from inside the menu too, or
by mouse — opens that one's. In the folded list ArrowUp/ArrowDown move, ArrowRight goes into an item's
menu and ArrowLeft comes back.

A disabled item is the native `disabled` on your button. **This is for an application's commands.** A
site's plain list of links reads better to a screen reader as `<nav>` with links in it.

Tokens: `--gog-menubar-gap`, `--gog-menubar-item-radius`; the rest is `--gog-menu-item-*`, and the folded
list reads `--gog-menu-*`.

#### `gog-nav-menu` + `gog-nav-group` / `gogNavItem`

Since 21.21.0. An application's side navigation: your own links in a column, and groups of them that open in
place, to any depth.

```html
<gog-nav-menu ariaLabel="Main">
  <a gogNavItem routerLink="/orders" routerLinkActive ariaCurrentWhenActive="page">
    <gog-icon name="file" /> Orders
  </a>
  <gog-nav-group label="Directories" icon="folder">
    <a gogNavItem routerLink="/people" routerLinkActive ariaCurrentWhenActive="page">People</a>
  </gog-nav-group>
</gog-nav-menu>
```

| Input                        | Type                       | Default     | Notes                                |
| ---------------------------- | -------------------------- | ----------- | ------------------------------------ |
| `ariaLabel` (`gog-nav-menu`) | `string`                   | `''`        | names the navigation; give it always |
| `label` (`gog-nav-group`)    | `string`                   | required    | the heading, which opens the group   |
| `icon` (`gog-nav-group`)     | `GogIconName \| undefined` | `undefined` | in front of the label                |
| `open` (`gog-nav-group`)     | `model<boolean>`           | `false`     | two-way                              |

- **The current page is the link with `aria-current`.** With the router write
  `routerLinkActive ariaCurrentWhenActive="page"` on it; a `routerLinkActive` class alone marks nothing here.
  Without a router bind `[attr.aria-current]` yourself.
- **A group opens by itself when it comes to hold the current page**, nested ones too. The reader can close it;
  its heading then carries the bar of the page inside, until another page of it becomes current. This
  happens in the browser, so a prerendered page has it closed: bind `[open]="true"` where that matters.
- `gogNavItem` goes on an `<a>` or a `<button>` and takes `ripple`, as `gogMenuItem` does. Put an icon or a
  `gog-badge` inside it; a disabled entry is the native `disabled` on a button.
- It is `role="navigation"` with links in it, not a menu: Tab reaches each, and a closed group is skipped.
  For an application's commands use `gog-menubar`.
- There is no mode with icons alone. Its width is its container's.

Tokens: `--gog-nav-menu-*`.

#### `gog-splitter` + `gog-splitter-pane`

Since 21.21.0. Two panes or more, with handles between them that the reader drags or moves from the keyboard.

```html
<gog-splitter [(sizes)]="sizes" style="height: 400px">
  <gog-splitter-pane ariaLabel="Files" minSize="200px">…</gog-splitter-pane>
  <gog-splitter-pane ariaLabel="Preview">…</gog-splitter-pane>
</gog-splitter>
```

| Input                           | Type                       | Default        | Notes                                               |
| ------------------------------- | -------------------------- | -------------- | --------------------------------------------------- |
| `orientation` (`gog-splitter`)  | `GogOrientation`           | `'horizontal'` | panes side by side; `'vertical'`, one under another |
| `sizes` (`gog-splitter`)        | `model<readonly number[]>` | `[]`           | percent per pane, in order; empty is equal          |
| `minSize`, `maxSize` (the pane) | `string`                   | `''`           | any CSS length, along the splitter                  |
| `ariaLabel` (the pane)          | `string`                   | `''`           | names the pane and the handle after it              |

- **It takes its container's height.** `'vertical'` needs one, its own or the container's; `'horizontal'`
  without one is as tall as its panes.
- **`(sizesChange)` fires once per drag, at its end**, and after each key. Nothing is stored for you: save it
  and bind it back.
- A handle moves the edge between its two neighbours only. A pane scrolls by itself, in a `gog-scroll` since 21.23.0
  (so a `position: fixed` element inside one is placed by the pane: see README, _Overlays and the viewport_); put a splitter in a pane
  to divide it further.
- Keys on a handle: the arrows along the splitter, Shift for a larger step, Home and End for the limits,
  Escape to drop a drag. Under RTL they turn round.
- `@if` around a pane works, and `sizes` goes by position, so set it anew if its count should match.
- It draws no box. Label: `GOG_CONFIG.labels.resizePane`. Tokens: `--gog-splitter-*`.

#### `gog-context-menu` + `[gogContextMenu]` / `gogContextMenuContent`

Since 21.20.0. `gog-menu` opened where the pointer right-clicks, where a touch or pen is **held
still for 500ms** — or, from the keyboard, under the focused element on the ContextMenu key or
**Shift+F10** — and handed data about what was clicked.
The panel, items, keyboard, styling and tokens are `gog-menu`'s (`gogMenuItem` buttons,
`--gog-menu-*`).

```html
<ul [gogContextMenu]="fileMenu" [gogContextMenuResolve]="fileAt">
  @for (file of files; track file.id) {
  <li><button [attr.data-id]="file.id">{{ file.name }}</button></li>
  }
</ul>

<gog-context-menu #fileMenu ariaLabel="File actions">
  <ng-template gogContextMenuContent let-file [gogContextMenuContentTypeOf]="files">
    <button gogMenuItem (click)="rename(file)">Rename</button>
    <button gogMenuItem (click)="remove(file)">Delete</button>
  </ng-template>
</gog-context-menu>
```

```ts
// One listener for the whole list; null leaves the browser's own menu for that spot.
fileAt = (target: HTMLElement) =>
  this.files.find((f) => f.id === target.closest<HTMLElement>('[data-id]')?.dataset['id']) ?? null;
```

| `[gogContextMenu]` input | Type                                                        | Default | Notes                                                             |
| ------------------------ | ----------------------------------------------------------- | ------- | ----------------------------------------------------------------- |
| `gogContextMenu`         | `GogContextMenuComponent<T>` (required)                     |         | the menu this region opens                                        |
| `gogContextMenuData`     | `T \| null`                                                 | `null`  | one value for the whole region                                    |
| `gogContextMenuResolve`  | `((target: HTMLElement) => T \| null \| undefined) \| null` | `null`  | data from the clicked element; `null`/`undefined` = no menu there |
| `gogContextMenuDisabled` | `boolean`                                                   | `false` | leaves the browser's own menu                                     |

`gog-context-menu`: input `ariaLabel` (names the menu); outputs `gogOpened` (the data) and
`gogClosed`; methods `open(event, data?)` for a handler of your own, `openAt({ x, y }, source, data?)`,
`openFor(element, data?)`, `close()`;
signals `data` and `isOpen`. The items go in an `ng-template gogContextMenuContent` that receives the
data as `let-x` (typed through `gogContextMenuContentTypeOf`), or straight between the tags when
they do not depend on it. Focus goes to the first item and comes back to what was clicked; the menu
closes on Escape, Tab, a press elsewhere, or a page scroll. **Make every action reachable another
way as well** — a right-click is a shortcut, not the only door.

**Long press.** iOS Safari never raises `contextmenu`, so the trigger times a touch or pen press
itself: held within 10px for 500ms, it opens the menu at the finger. Android raises its own
`contextmenu` for the same hold; whichever arrives first opens the menu and the other is swallowed,
so it opens once. The click the release makes is swallowed too, so the row pressed is not also
activated, and the trigger sets `-webkit-touch-callout: none` so iOS draws no link or image callout
over it. A mouse is never timed. `gogContextMenuDisabled` turns this off with the rest.

#### `gog-popover` + `[gogPopoverTrigger]`

Since 21.20.0. A panel of anything — text, a list, a small form — anchored to the element that
opened it. **A non-modal dialog**: `role="dialog"`, focus moves to the first focusable element
inside (or the panel), Tab moves through it, and focus leaving it, Escape (focus back to the
trigger) or a press outside closes it. It does not trap focus or block the page — that is
`gog-dialog`. Like `gog-menu`, it renders into `<body>`, follows its trigger on scroll, and takes
the trigger's `--gog-dropdown-z`.

```html
<button gogButton variant="ghost" [gogPopoverTrigger]="details">Details</button>
<gog-popover #details ariaLabel="Order details">
  <p>Shipped on 3 October.</p>
</gog-popover>
```

| Input            | Type                       | Default  | Notes                                     |
| ---------------- | -------------------------- | -------- | ----------------------------------------- |
| `direction`      | `'auto' \| 'up' \| 'down'` | `'auto'` | flips up only when there is no room below |
| `ariaLabel`      | `string`                   | `''`     | the dialog's name                         |
| `ariaLabelledby` | `string`                   | `''`     | or the id of a heading inside it          |

Outputs `gogOpened`, `gogClosed`. Methods `open(trigger)`, `close(restoreFocus?)`,
`toggle(trigger)`; signal `isOpen`. `open` and `toggle` take the element or, since 21.21.0, the event of
the press: `(click)="load(row); details.toggle($event)"`, which suits one popover shared by many rows.
The panel is placed again when its content changes size. A `gogPopoverTrigger` gets `aria-haspopup="dialog"`, `aria-expanded` and,
while open, `aria-controls`. Tokens `--gog-popover-*`; the width is a measure,
`min(52ch, calc(100vw - 32px))`, and the height caps at `--gog-popover-max-height` and the room
beside the trigger, scrolling inside.

#### `gog-dynamic-dialog`

A **single** `<gog-dynamic-dialog />` renders **every** dialog — each `DialogService.open(...)`
and each open `<gog-dialog>` — place it once, typically in your root app component's template,
not per-page and not per-dialog call:

```html
<!-- app.html -->
<router-outlet />
<gog-dynamic-dialog />
```

**Renamed in 21.21.0: this outlet was `<gog-dialog />`**, and `GogDialogComponent` was its class.
Both names now belong to the declarative dialog below; the outlet is `GogDynamicDialogComponent`
(PrimeNG's `p-dynamicDialog`). An app that still writes `<gog-dialog />` gets a closed declarative
dialog and no outlet — `DialogService.open()` warns about it once in dev mode.

It has no inputs of its own — everything is driven through `DialogService` (see
[Services](#services) above). Supports nesting, dragging (when `draggable !== false` and the
dialog has a title or close button), a focus trap for modal dialogs, `Escape` to close (when
`closable !== false`), and click-outside-to-close on a modal dialog's backdrop.

#### `gog-dialog`

A dialog **declared in the template that owns it**, opened and closed by `[(open)]` (since
21.21.0) — PrimeNG's `<p-dialog [(visible)]>`. It renders through the same `<gog-dynamic-dialog />`
outlet as `DialogService.open()`, so stacking, the focus trap, Escape, scroll lock and focus return
are one implementation; the outlet must be in the app as for any dialog.

| Input                              | Type                        | Default                                                 |
| ---------------------------------- | --------------------------- | ------------------------------------------------------- |
| `open`                             | `boolean` (model)           | `false`                                                 |
| `title`, `ariaLabelledBy`          | `string \| undefined`       | unset — `ariaLabelledBy` wins; one of them is needed    |
| `modal`, `closable`, `draggable`   | `boolean`                   | `true`                                                  |
| `maximizable`                      | `boolean`                   | `false` — a header button that makes it fill the window |
| `maximized`                        | `boolean` (model)           | `false` — whether it fills the window                   |
| `closeOnEscape`, `closeOnBackdrop` | `boolean \| undefined`      | unset — follows `closable`                              |
| `height`                           | `string \| undefined`       | unset — as tall as the content                          |
| `role`                             | `'dialog' \| 'alertdialog'` | `'dialog'`                                              |
| `width`, `maxWidth`                | `string \| undefined`       | `'auto'`, `'90vw'`                                      |
| `closeIconName`                    | `GogIconName \| undefined`  | `'close'`                                               |
| `closeAriaLabel`                   | `string \| undefined`       | `GOG_CONFIG.labels.closeDialog`, then English           |

Outputs: `openChange` and `maximizedChange` (via the models). Escape, the close button and a backdrop press set `open` to
`false`; setting it `false` yourself closes the dialog, and so does destroying the component.

```html
<gog-dialog [(open)]="editing" title="Edit project" width="28rem">
  <app-project-form [project]="project()" (saved)="editing.set(false)" />
</gog-dialog>
```

- **The content is yours, not the dialog's.** Its bindings, change detection and injector are the
  declaring template's — a lazy route's services resolve, and there is no `DIALOG_DATA` or
  `DIALOG_REF` to inject: read your own signals, and close by setting `open`.
- **`gogDialogFooter` on an element of your own is the row of buttons** (since 21.21.0): it stays in sight while the
  content scrolls. It is a direct child of `gog-dialog`, or alone in its own `@if`; inside a block with other
  content it scrolls with them. A component opened by `DialogService` cannot have one.
- **The content is created with the declaring template**, like any `<ng-content>`, and only
  moved into the dialog while it is open — it is not lazy. Wrap a heavy body in `@if (open())`.
- **`maximized` is kept when the dialog closes**, so it opens again as it was left; set it `false` in
  `(openChange)` for one that always opens small. `[maximized]="true"` without `maximizable` always
  fills the window. `--gog-dialog-maximized-inset` is what it leaves around it: `4rem 0 0` keeps a top
  bar in view.
- **The options are read when the dialog opens**, all but `maximized`. A `title` changed while it is open shows on the
  next opening.
- **`DialogService.open()` is still the path** for a dialog opened from code — a confirmation, a
  result to await, content reused across pages.

#### `gog-drawer`

**Import from `@guildofgleks/ui/drawer`** (since 21.21.0): `GogDrawerComponent`, `GogDrawerFooterDirective`,
`GogDrawerSide`. A panel that slides in from an edge of the window, over the page: filters, a record beside its table,
a phone's navigation. It is a dialog in another place and **needs the same `<gog-dynamic-dialog />` in the app**;
the focus trap, Escape, scroll lock and stacking are the dialogs'.

| Input                              | Type                                    | Default                                                           |
| ---------------------------------- | --------------------------------------- | ----------------------------------------------------------------- |
| `open`                             | `boolean` (model)                       | `false`                                                           |
| `side`                             | `'start' \| 'end' \| 'top' \| 'bottom'` | `'end'` — `start` and `end` follow the text direction             |
| `title`, `ariaLabelledBy`          | `string \| undefined`                   | unset — `ariaLabelledBy` wins; one of them is needed              |
| `width`                            | `string \| undefined`                   | unset — `--gog-drawer-width`; for `start` and `end` only          |
| `height`                           | `string \| undefined`                   | unset — `--gog-drawer-height`, the content's; for `top`, `bottom` |
| `modal`, `closable`                | `boolean`                               | `true`                                                            |
| `closeOnEscape`, `closeOnBackdrop` | `boolean \| undefined`                  | unset — follows `closable`                                        |
| `closeIconName`, `closeAriaLabel`  | as on `gog-dialog`                      |                                                                   |

Output: `openChange` (via the model).

```html
<gog-drawer [(open)]="filtering" title="Filters">
  <app-filters [(value)]="filters" />
  <div gogDrawerFooter><gog-button (gogClick)="apply()">Apply</gog-button></div>
</gog-drawer>
```

- `gogDrawerFooter` works as `gogDialogFooter` does, and so do the content's bindings, laziness and injector.
- From code: `dialogs.open({ component: Order, title: 'Order 42', side: 'end' })`.
- **It lies over the page and does not push it.** For a column that stays, use `gog-splitter` or `gog-nav-menu`.
- A link in it does not close it: set `open` to `false` in its `(click)`. Put navigation in your own `<nav>`.
- On a narrow window `--gog-drawer-gap` of the page stays in sight; `0px` lets `width="100vw"` fill it.
- Tokens: `--gog-drawer-*` for the size and the motion; its colours, header and footer are `--gog-dialog-*`.

#### `gog-toast` / `gog-toast-container`

Same pattern — place **one** `<gog-toast-container />`, typically in the root component:

```html
<gog-toast-container [maxVisiblePerPosition]="5" />
```

`maxVisiblePerPosition` (default `5`) caps how many toasts stack at once per corner; the rest
queue. Individual `gog-toast` instances are rendered internally by the container from
`ToastService.toasts()` — you don't place these yourself. Toasts auto-dismiss after their
`duration` unless `isSticky`; hovering pauses the countdown (front-of-stack toast only). Sticky toasts stand behind timed ones.

Announcements come from two permanently-mounted, visually-hidden live regions the container
owns — polite, and assertive for `error`/`warning`. The toasts themselves carry no
`role`/`aria-live`: a live region created in the same tick as its text is routinely skipped by
screen readers, and a second region would announce everything twice. Don't add either back.

---

## Reading the deprecations at runtime — `GOG_DEPRECATIONS`

Everything the package currently deprecates, as data:

```ts
import { GOG_DEPRECATIONS, type GogDeprecation } from '@guildofgleks/ui';

GOG_DEPRECATIONS; // 47 entries: 46 unprefixed component class names and one value, GogSize 'slg'
```

`kind` is `'symbol'` for an export or input, `'token'` for a `--gog-*` custom property and `'value'`
for one value of a type that itself stays. The list is generated from the library's source, so it
matches what actually still resolves in the version you installed.

**As of 21.21.0 the symbol half holds the 46 component class names without the `Gog` prefix** —
`ButtonComponent` for `GogButtonComponent`, and so on: `name` is the old spelling,
`replacement` the new one, `removedIn` `22.0.0`. Migrating is a rename of the identifier and
nothing else; the selector, inputs and behaviour are the same class's. The one `'value'` is
`GogSize 'slg'`, also removed in `22.0.0`: use `'lg'`. The token half is empty:
the three abbreviated token prefixes that used to fill it are gone rather than deprecated — see the
removal table below. (From 21.16.0 to 21.20.0 the list was empty on both halves.)

## Removed in 21.7.0

**Nothing in this table exists any more.** Three CSS custom-property prefixes, abbreviations of a
component's own name, are gone — each was honoured only as a fallback the spelled-out token wrapped
(`--gog-button-x: var(--gog-btn-x, value)`), never declared on its own.

| Removed           | Replacement                   |
| ----------------- | ----------------------------- |
| `--gog-btn-*`     | `--gog-button-*`              |
| `--gog-ms-*`      | `--gog-multiselect-*`         |
| `--gog-confirm-*` | `--gog-confirmation-dialog-*` |

A consumer's CSS that still sets one of the left-hand names doesn't fail their build — an
unresolved `var()` just stops matching anything, silently. If a themed surface stopped picking up
an override after upgrading to 21.7.0, this table is the first thing to check.

## Removed in 21.5.0

**Nothing in this table exists any more.** It is here so that code written against 21.4.x — or
generated from a stale copy of this file — can be migrated: each row names what a call site must
become. If you are writing new code, ignore this section entirely and use the right-hand column,
which is documented in full above.

| Removed                                                                                                          | Replacement                                                                                                     |
| ---------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `gog-select`/`gog-multiselect` `chevronTemplate` input                                                           | `<ng-template gogDropdownChevron>`                                                                              |
| `gog-checkbox` `checkIconTemplate` input                                                                         | `<ng-template gogCheckboxIcon>`                                                                                 |
| `gog-tag` `iconTemplate` input                                                                                   | `<ng-template gogTagIcon>`                                                                                      |
| `gog-multiselect` `clearIconTemplate` input                                                                      | `<ng-template gogMultiselectClearIcon>`                                                                         |
| `gog-inputfield` `iconStartTemplate`/`iconEndTemplate`/`iconStartFn`/`iconEndFn`/`iconStartLabel`/`iconEndLabel` | `<span gogInputAddonStart>`/`<span gogInputAddonEnd>` (or a `<button>` with its own handler)                    |
| `gog-table`'s `[template]` attribute (`<ng-template template="field" type="body">`)                              | `<ng-template gogColumnBody>` / `<ng-template gogColumnHeader>` declared **inside** the matching `<gog-column>` |
| `<column>` selector / `Column` export                                                                            | `<gog-column>` / `GogColumn`                                                                                    |
| `GogSelectOption` / `GogMultiselectOption` types                                                                 | `GogDropdownOption` (the same type — they were aliases of it)                                                   |
| `@guildofgleks/ui/src/styles/…` asset path                                                                       | `@guildofgleks/ui/styles/…`                                                                                     |

The general rule they all followed: a `TemplateRef` **input** or a string-keyed lookup was the old
shape; a **projected content directive with a typed context**, declared where it's used, is the
current one. If you're about to write `fooTemplate` next to an existing `foo` input, or key
something off a string that has to match another string elsewhere, that's this exact
anti-pattern — reach for a slot directive instead.

## Full type reference

Shared enum-like types (`import type { ... } from '@guildofgleks/ui'`):

| Type                          | Values                                                                                                              |
| ----------------------------- | ------------------------------------------------------------------------------------------------------------------- |
| `GogSize`                     | `'xsm' \| 'sm' \| 'md' \| 'lg' \| 'slg'`                                                                            |
| `GogVariant`                  | `'primary' \| 'secondary' \| 'outline' \| 'ghost'`                                                                  |
| `GogSurfaceVariant`           | `'outlined' \| 'elevated' \| 'filled'` — `gog-card` and `gog-panel`                                                 |
| `GogAriaCurrent`              | `boolean \| 'page' \| 'step' \| 'location' \| 'date' \| 'time'` — `gog-button`'s `ariaCurrent`                      |
| `GogAriaHasPopup`             | `boolean \| 'menu' \| 'listbox' \| 'tree' \| 'grid' \| 'dialog'` — `gog-button`'s `ariaHasPopup`                    |
| `GogTagVariant`               | `'success' \| 'danger' \| 'warning' \| 'info'`                                                                      |
| `GogOrientation`              | `'horizontal' \| 'vertical'`                                                                                        |
| `GogTagShape`                 | `'rounded' \| 'pill'`                                                                                               |
| `GogSpinnerVariant`           | `'runic' \| 'ring' \| 'custom'`                                                                                     |
| `GogSkeletonShape`            | `'text' \| 'circle' \| 'rect'`                                                                                      |
| `GogSkeletonAnimation`        | `'pulse' \| 'wave' \| 'none'`                                                                                       |
| `GogPaginatorRangeMode`       | `'window' \| 'ellipsis'`                                                                                            |
| `GogScrollAxis`               | `'vertical' \| 'horizontal' \| 'both'`                                                                              |
| `GogScrollDirection`          | `'vertical' \| 'horizontal'` — the payload of `gog-scroll`'s `gogReachStart` / `gogReachEnd`                        |
| `GogScrollSize`               | `'normal' \| 'thin'`                                                                                                |
| `GogScrollOverscrollBehavior` | `'auto' \| 'contain' \| 'none'`                                                                                     |
| `GogTooltipPosition`          | `'auto' \| 'top' \| 'bottom' \| 'left' \| 'right'`                                                                  |
| `GogFloatLabelVariant`        | `'none' \| 'in' \| 'on' \| 'over'`                                                                                  |
| `GogDropdownFilterPosition`   | `'top' \| 'bottom'`                                                                                                 |
| `GogDividerVariant`           | `'solid' \| 'dashed' \| 'dotted'`                                                                                   |
| `GogBadgeVariant`             | `'success' \| 'danger' \| 'warning' \| 'info' \| 'neutral'`                                                         |
| `GogBadgePosition`            | `'top-end' \| 'top-start' \| 'bottom-end' \| 'bottom-start'`                                                        |
| `GogProgressbarMode`          | `'determinate' \| 'indeterminate' \| 'buffer'`                                                                      |
| `GogProgressbarVariant`       | `'accent' \| 'success' \| 'danger' \| 'warning' \| 'info'`                                                          |
| `GogButtonToggleAppearance`   | `'joined' \| 'separated'`                                                                                           |
| `GogTabsAlign`                | `'start' \| 'center' \| 'end' \| 'stretch'`                                                                         |
| `GogDateSelectionMode`        | `'single' \| 'range'`                                                                                               |
| `GogHourFormat`               | `'12' \| '24'`                                                                                                      |
| `GogTextareaResize`           | `'vertical' \| 'horizontal' \| 'both' \| 'none'`                                                                    |
| `GogInputType`                | `'text' \| 'password' \| 'email' \| 'number' \| 'search' \| 'tel' \| 'url' \| 'date' \| 'time' \| 'datetime-local'` |
| `GogInputMode`                | `'none' \| 'text' \| 'decimal' \| 'numeric' \| 'tel' \| 'search' \| 'email' \| 'url'`                               |
| `GogTableSelectionMode`       | `'none' \| 'single' \| 'multiple'`                                                                                  |
| `GogTableSortEvent`           | `{ field: string; direction: SortDirection }`                                                                       |
| `GogTableRowClickEvent<T>`    | `{ row: T; index: number; originalEvent: MouseEvent \| KeyboardEvent }`                                             |
| `GogErrorDisplay`             | `'auto' \| 'manual'`                                                                                                |
| `GogDropdownDirection`        | `'auto' \| 'up' \| 'down'`                                                                                          |
| `GogTooltipSide`              | `'top' \| 'bottom' \| 'left' \| 'right'` (resolved form of `GogTooltipPosition`, no `'auto'`)                       |
| `GogBuiltinIconName`          | the 20 glyphs the package ships — see [`gog-icon`](#gog-icon)                                                       |
| `GogIconName`                 | `GogBuiltinIconName \| (string & {})` — built-ins plus anything registered via `provideGogIcons`                    |
