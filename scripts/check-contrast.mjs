#!/usr/bin/env node
/**
 * WCAG AA contrast check for every shipped theme's palette.
 *
 * ## Why
 *
 * `gleks-ui-library.instructions.md` states AA as non-negotiable, but until this script nothing
 * in `scripts/` or CI ever computed a contrast ratio — two themes (`light`/`dark`) could be
 * eyeballed by whoever wrote them; five cannot, and the whole point of `docs/themes.md`'s
 * catalogue (modern/classic/retro/historical) is themes nobody eyeballs one at a time before
 * merging. `docs/themes.md`, iteration 2.
 *
 * ## What it checks, and against which threshold
 *
 * Every shipped palette — `light`/`dark` in `theme.css`, plus every file in `styles/presets/` —
 * resolved to its literal `--gog-*` colour values (no `var()`/`color-mix()` in a palette block
 * today; if that changes, this script needs a real resolver, not a bigger regex). Two kinds of
 * pair:
 *
 *   - **Text** (4.5:1, WCAG 1.4.3): `text`/`background`, `text`/`surface`,
 *     `mutedText`/`background`, `mutedText`/`surface`, `accentText`/`accent` — the last is a
 *     button's own label colour against its filled background, not a foundation pair, but it is
 *     real text a user reads and every theme declares both halves.
 *   - **Non-text UI** (3:1, WCAG 1.4.11): `accentDim`/`background`, `accentDim`/`surface`, and
 *     `accent`/`background`, `accent`/`surface` for the focus ring. `accentDim` — not
 *     `--gog-border-color` — because that is the colour a *rest-state form field's border*
 *     actually resolves to (`grep -n 'field-border: var(--gog-accent-dim)' theme.css`); it is the
 *     token WCAG 1.4.11 applies to, the one thing standing between "this is a text field" and "this
 *     is a flat rectangle". A focus ring is drawn from `--gog-accent-color` everywhere in the
 *     library (`grep -rn 'focus-ring.*var(--gog-accent-color)' theme.css`), so that is the pair
 *     checked, against both surfaces a focused element commonly sits on.
 *
 * **Both claims in the paragraph above were wrong, and the boundary sweep is what found out**
 * (21.12.0). `accentDim` is what the *base* theme resolves a field border to; `material` and
 * `primeng` re-point `--gog-input-field-border` and four siblings to `--gog-border-color`, so on
 * those two the token being gated was not the token being painted, and seven control boundaries
 * shipped at 1.18:1 with this script green. And focus rings are *not* all drawn from
 * `--gog-accent-color`: six read `--gog-accent-pale`, and for the checkbox, the radio and the
 * multiselect that wash was the entire focus indicator, measured at 1.38:1. Both are fixed;
 * the lesson is that **a proxy token is not a boundary**, and only reading the declaration that
 * paints survives a theme re-pointing it.
 *
 * `--gog-border-color` is **not** a gated pair, on purpose, even though it is the pair
 * `docs/themes.md` iteration 2 names literally ("border/surface"). It is used for
 * decoration in this library — panel outlines, dividers, table hairlines
 * (`grep -n 'var(--gog-border-color)' theme.css`) — never as the sole way to identify an
 * interactive control, which is what SC 1.4.11 actually requires a 3:1 ratio for. **That
 * sentence used to say "exclusively", and three controls disproved it**: `gog-chip`,
 * `gog-toggle` and `gog-button-toggle` all drew their own edge from it, in every theme, and
 * neither their border nor their fill reached 3:1 anywhere. They read
 * `--gog-control-boundary-color` now — a separate foundation token for exactly this job, whose
 * per-theme values came out of `npm run suggest:color` rather than out of anyone's eye. Every shipped
 * theme fails it well below 3:1 (measured 1.4–1.7:1 across all five, 2026-08-29) while its actual
 * job — a soft hairline that is visible without being loud — is exactly what a low ratio means to
 * do. Printed anyway, informationally, so the number stays visible rather than silently dropped
 * from the audit the plan asked for; it does not fail the check.
 *
 * ## Wired into CI on 2026-08-29, once every finding was resolved
 *
 * `.github/workflows/ci.yml` runs this after the other token checks. It was deliberately kept
 * out until the last real failure was fixed: a step that is permanently red over a known,
 * tracked, undecided condition teaches everyone to ignore CI, which is worse than not checking.
 * ## Two halves, since 21.9.0
 *
 * `PAIRS` compares **palette** tokens: hex against hex, straight out of a theme block. That is the
 * foundation, and it is blind to a label sitting on a `color-mix()` wash, because the wash has no
 * colour until it is composited over whatever it covers. Two real AA failures went through that
 * gap and were found by hand — the outline button's hover label, failing in all 11 themes, and
 * the ghost button's, failing in three.
 *
 * `WASH_PAIRS` closes it for the states this library thought to list: `token-color.mjs` resolves
 * a component token the way a browser does (theme block, then the `@supports` mixed layer, then
 * the derived layer, then the literals), composites it over the ground that component actually
 * sits on, and the label is measured against the result. It found 24 problems on its first run,
 * every one of them real.
 *
 * `collectStatePairs` closes it for the states nobody listed. It reads the *compiled* stylesheets
 * and takes every pair the rules themselves state — a rule setting `color` and `background-color`
 * together names the pair outright; a rule setting one takes the other from its own base rule. So
 * a component added next year is covered without anyone remembering to add it here, which is the
 * property a hand-maintained table cannot have. That sweep found one more real failure across the
 * whole library (`gog-autocomplete`'s selected option, 4.12:1 in light) and, just as usefully,
 * confirmed the other 180-odd states were already fine.
 *
 * `collectVariantPairs` closes the hole that sweep still had, and it was a wide one. Both of the
 * passes above take a pair from a rule that sets `color` and `background-color`; **a variant class
 * in this library sets neither.** `.gog-tag--danger` sets `--gog-tag-variant-color`,
 * `.gog-btn--outline` sets `--gog-button-variant-bg`/`-color`, `.gog-badge--warning` sets
 * `--gog-badge-variant-*`, and in each case one painting rule reads that layer through a `var()`
 * chain. So until 2026-09-05 the sweep saw the *default* variant of every component and nothing
 * else, while reporting a healthy pair count — which is how `gogBadge` shipped eleven AA failures
 * across four themes with this script green.
 *
 * The join is made by resolving each painting rule twice, once as written and once with a
 * modifier rule's declarations layered above the theme's own block, the way a class on the element
 * outranks `[data-theme]` on the root. Identical results mean the modifier changes nothing that
 * rule paints — a size class, a state that only moves a shadow — and no pair is emitted. Different
 * results are a state a user can see, and it is measured. **It found one real failure on its first
 * run:** `slate`'s secondary button, white on Tailwind sky-500, 2.77:1 — a shipped palette value
 * in a shipped variant, and the last of the family the badge belonged to. 493 pairs, and the four
 * hand-written `badge *` entries in `WASH_PAIRS` are now redundant with it rather than load-bearing
 * (kept: they state the intent, and the sweep is machinery).
 *
 * **What it does not gate yet: a progressbar's fill against its own track.** That variant changes
 * `--gog-progressbar-variant-bg` on a rule painting a background and no text, so there is no label
 * to measure; the pair a checker would form instead is fill-against-track, and 51 of the 55
 * shipped combinations are under 3:1 (1.13:1 to 4.28:1). It is left ungated because **no single
 * track colour can fix it** — the five fills straddle mid-luminance in every palette, so a track
 * dark enough to carry the amber warning sits on top of the blue info; a sweep of the whole
 * `text`-to-`border` axis, 21 points per theme, tops out at a worst-fill ratio of 1.58–3.45
 * (`docs/backlog.md` carries the table). Gating it would make eleven themes permanently red over
 * something they cannot satisfy, which is the failure mode this script's own header argues
 * against.
 *
 * **It is a real defect, not a metric artefact**, and the note here said otherwise until
 * 2026-09-05: it claimed the bar renders its value as text beside it, when `showValue` defaults to
 * `false`, and leaned on the fills differing in hue rather than luminance. Rendered in greyscale —
 * which is what a reader with achromatopsia sees — `primeng`'s success, warning and info bars lose
 * their boundary almost entirely. The fix is a boundary marker rather than a palette change; see
 * `docs/backlog.md`.
 *
 * Icons are held to 3:1 rather than 4.5:1 — WCAG 1.4.11 rather than 1.4.3 — through
 * `NON_TEXT_ELEMENTS`. Two of the sweep's first three findings were a spin-button glyph and a
 * panel chevron at 4.35:1 and 4.40:1, which are fine and would otherwise have been "fixed" into
 * near-black.
 *
 * All 11 shipped themes now pass all 1648 pairs. **A new preset that does not is what this is
 * here to stop** — and a preset is one file, so the failure names the file to fix.
 *
 * ## What this found (2026-08-29) — every finding now fixed
 *
 * Nine gated failures were found when this script was first run, across five themes, and all
 * nine are now fixed. What each one cost is worth keeping, because the pattern repeats:
 *
 *   - `light`      accent #9e6f00 -> #926600, hover #c88e00 -> #7a5500
 *   - `primeng`    one step down Aura's own ramp, #3b82f6 -> #2563eb
 *   - `slate`      muted #64748b -> #5c6b80, hover #6366f1 -> #5b5ee8 (both missed by <0.15)
 *   - `one-dark`   muted #5c6370 -> #9099a8
 *   - `one-light`  muted #a0a1a7 -> #6e6f77, accent #4078f2 -> #2f66db, hover -> #2456c4
 *
 * **`one-dark`/`one-light` deliberately reproduce a real editor palette, and this changed it.**
 * `#5c6370` is One Dark's own comment colour: correct for code a reader skims past, 2.32:1
 * against its own background, and well under AA for UI text a reader has to act on. Fidelity
 * lost to legibility on those tokens, by an explicit decision, and the file comments say so.
 *
 * **Three of the nine were on the hover fill, a pair this script did not have until the same
 * day.** `--gog-accent-bright` is `--gog-button-primary-hover-bg`, so it is the same label on
 * the same button one hover later — and in most themes it is *lighter* than the accent, so
 * white on it is strictly worse than the rest state that was being measured. It caught a
 * failure in `slate`, which passed every pair the script previously had.
 *
 * Usage: node scripts/check-contrast.mjs
 */
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { glob } from 'node:fs/promises';

import * as sass from 'sass';

import {
  appliesWhenDisabled,
  buildLayers,
  contrast,
  makeResolver,
  over,
  parseDecls,
  toHex,
} from './token-color.mjs';
import { SPLIT_DIRS } from './library-sources.mjs';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const uiSrc = path.join(rootDir, 'projects/gleks/ui/src');

/** The palette tokens every theme block declares, mapped to the short names pairs below use. */
const PALETTE_TOKENS = {
  background: '--gog-background-color',
  surface: '--gog-surface-color',
  text: '--gog-text-color',
  mutedText: '--gog-muted-text-color',
  accent: '--gog-accent-color',
  accentText: '--gog-accent-text-color',
  accentBright: '--gog-accent-bright',
  accentDim: '--gog-accent-dim',
  danger: '--gog-danger-color',
  border: '--gog-border-color', // informational only — see header
};

/** [label, colorA, colorB, threshold, gate]. gate: false = printed, never fails the check. */
const PAIRS = [
  ['text/background', 'text', 'background', 4.5, true],
  ['text/surface', 'text', 'surface', 4.5, true],
  ['mutedText/background', 'mutedText', 'background', 4.5, true],
  ['mutedText/surface', 'mutedText', 'surface', 4.5, true],
  ['accentText/accent', 'accentText', 'accent', 4.5, true],
  // The same label, on the same button, one hover later. `--gog-accent-bright` is
  // `--gog-button-primary-hover-bg` (grep it in theme.css), so this pair is as real as the one
  // above — and it was missing until 2026-08-29, which hid four failures, one of them in a theme
  // that passed every pair the check did have. A rest state that clears AA says nothing about the
  // hover: in most themes `bright` is *lighter* than `accent`, so white on it is strictly worse.
  ['accentText/accentBright(hover)', 'accentText', 'accentBright', 4.5, true],
  // And one press later. 21.9.0 gave the press a colour of its own — `--gog-accent-dim` is
  // `--gog-button-primary-active-bg` — because the press used to be a transform that
  // `prefers-reduced-motion` switched off, leaving no feedback at all. That makes `dim` a fill
  // under a label for the first time; it was only ever a field border before, which is why the
  // two `accentDim` pairs below ask for 3.0 and this one asks for 4.5. Added with the state
  // itself rather than after a report, which is the lesson the pair above is here to teach.
  ['accentText/accentDim(press)', 'accentText', 'accentDim', 4.5, true],
  // Error text. `--gog-danger-color` is what every `--gog-<block>-error-color` resolves to, so
  // this is the colour a validation message is printed in — text, at 4.5:1, not a decorative
  // accent. Added 2026-09-03 after `check:app-contrast` caught it in `ui-showcase`: this script
  // had no danger pair at all, so a field error below AA was invisible to it.
  ['danger(error text)/background', 'danger', 'background', 4.5, true],
  ['danger(error text)/surface', 'danger', 'surface', 4.5, true],
  ['accentDim(field border)/background', 'accentDim', 'background', 3.0, true],
  ['accentDim(field border)/surface', 'accentDim', 'surface', 3.0, true],
  ['accent(focus ring)/background', 'accent', 'background', 3.0, true],
  ['accent(focus ring)/surface', 'accent', 'surface', 3.0, true],
  ['border(decorative)/background', 'border', 'background', 3.0, false],
  ['border(decorative)/surface', 'border', 'surface', 3.0, false],
];

/**
 * Component states whose colour only exists once composited — a label on a `color-mix()` wash,
 * over whatever that surface sits on. `PAIRS` above cannot express these: it compares palette
 * hexes, and a wash is not in the palette.
 *
 * Every entry here is a state that shipped or changed in 21.9.0, plus the hover it steps past,
 * because the two failures this table was built for were both hovers. Grounds are listed per
 * entry: a menu item sits on `--gog-menu-bg`, a ghost button on the page *or* on a card, and the
 * worse of the two is the one that counts.
 *
 * [label, labelToken, backgroundToken, groundTokens, threshold]
 */
/**
 * Boundaries marked by a **pair** of tones, where neither tone alone can do the job.
 *
 * `gog-progressbar`'s fill ends somewhere, and that somewhere is the value — `showValue` is
 * `false` by default, so nothing else states it. Neither the fill nor the track can carry the
 * boundary (see the header), and no single marker colour works either: the five fills straddle
 * mid-luminance, so a tone that reads on the amber warning disappears on the blue info. Two tones
 * do, and the rule is "whichever side you are on, at least one of them contrasts":
 *
 *   [label, toneA, toneB, neighbours, threshold]
 *
 * Every neighbour must clear `threshold` against **the better of the two tones**. That is weaker
 * than gating each tone and it is the correct requirement: the marker is two adjacent hairlines
 * whose own contrast is the theme's text pair, so the one that reads is the one you see.
 */
/**
 * Two-tone markers, gated against what sits **outside** them.
 *
 * `--gog-progressbar-edge-*` marks where a tier ends, and since 21.13.0 the buffer carries it as
 * well as the fill. Since 21.15.0 the marker is off by default (`-edge-width: 0px`); the pair is
 * still gated, so a theme or consumer that switches it on gets a marker that works. The five `*-buffer-bg` tints are deliberately **not** in the grounds below,
 * and the reason is the one `collectBoundaryPairs` already states for borders: a boundary is
 * adjacent to what is outside it. The pair that locates the buffer's edge is the marker against
 * the bare track — measured at 3.25:1 to 9.57:1 across all 55 theme/variant combinations, and
 * `--gog-progressbar-track-base-bg` is in the list. Against the buffer tint *inside* it the best
 * tone runs 2.94:1 to 9.2:1, and the one combination under three (`one-dark`'s danger) is the
 * marker not separating from the tint it is drawn on — which is not what tells a reader where the
 * buffer ends, and gating it would buy a palette change for a pair that carries no information.
 */
const EDGE_PAIRS = [
  [
    'progressbar fill edge',
    '--gog-progressbar-edge-color',
    '--gog-progressbar-edge-backing-color',
    [
      '--gog-progressbar-track-base-bg',
      '--gog-progressbar-accent-bg',
      '--gog-progressbar-success-bg',
      '--gog-progressbar-warning-bg',
      '--gog-progressbar-danger-bg',
      '--gog-progressbar-info-bg',
    ],
    3.0,
  ],
];

const WASH_PAIRS = [
  [
    'button ghost hover',
    '--gog-button-ghost-hover-color',
    '--gog-button-ghost-hover-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button ghost press',
    '--gog-button-ghost-press-color',
    '--gog-button-ghost-press-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'menu item hover',
    '--gog-menu-item-hover-color',
    '--gog-menu-item-hover-bg',
    ['--gog-menu-bg'],
    4.5,
  ],
  ['menu item press', '--gog-menu-item-color', '--gog-menu-item-press-bg', ['--gog-menu-bg'], 4.5],
  // A label on a status fill, which `gogBadge` paints for all four and which `PAIRS` cannot
  // express: `--gog-<status>-text-color` is derived in theme.css rather than stated in a palette
  // block, so it only exists once resolved. Added 2026-09-04 with the defect it found — the
  // badge had been putting `--gog-accent-text-color` on all four fills, which is white on a light
  // theme, and it failed AA in four of them (`material` amber 1.97:1, `primeng` green 2.28:1,
  // `slate` and `one-light` across all three of success/warning/info). `danger` passed
  // everywhere, and that was the tell: a danger pair was added the day before and the palettes
  // were tuned to it, while the other three had never been measured against anything.
  [
    'badge success',
    '--gog-badge-success-color',
    '--gog-badge-success-bg',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'badge danger',
    '--gog-badge-danger-color',
    '--gog-badge-danger-bg',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'badge warning',
    '--gog-badge-warning-color',
    '--gog-badge-warning-bg',
    ['--gog-surface-color'],
    4.5,
  ],
  ['badge info', '--gog-badge-info-color', '--gog-badge-info-bg', ['--gog-surface-color'], 4.5],
  // `gog-button`'s severity (21.9.0), every state of every shape. The transparent variants are
  // the reason `--gog-button-<status>-ink` exists rather than the raw status colour: as text on
  // the page the raw hue clears AA in five of the eleven themes, and the ink mix is what the rest
  // needed. Listed exhaustively rather than by sample, because the two failures the wash table
  // was built for were both a state nobody thought to list.
  [
    'button success fill',
    '--gog-button-success-on-fill',
    '--gog-button-success-fill',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button success fill hover',
    '--gog-button-success-on-fill',
    '--gog-button-success-fill-hover',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button success fill press',
    '--gog-button-success-on-fill',
    '--gog-button-success-fill-press',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button success ink',
    '--gog-button-success-ink',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'button success ink on surface',
    '--gog-button-success-ink',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'button success ghost hover',
    '--gog-text-color',
    '--gog-button-success-wash',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button danger fill',
    '--gog-button-danger-on-fill',
    '--gog-button-danger-fill',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button danger fill hover',
    '--gog-button-danger-on-fill',
    '--gog-button-danger-fill-hover',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button danger fill press',
    '--gog-button-danger-on-fill',
    '--gog-button-danger-fill-press',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button danger ink',
    '--gog-button-danger-ink',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'button danger ink on surface',
    '--gog-button-danger-ink',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'button danger ghost hover',
    '--gog-text-color',
    '--gog-button-danger-wash',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button warning fill',
    '--gog-button-warning-on-fill',
    '--gog-button-warning-fill',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button warning fill hover',
    '--gog-button-warning-on-fill',
    '--gog-button-warning-fill-hover',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button warning fill press',
    '--gog-button-warning-on-fill',
    '--gog-button-warning-fill-press',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button warning ink',
    '--gog-button-warning-ink',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'button warning ink on surface',
    '--gog-button-warning-ink',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'button warning ghost hover',
    '--gog-text-color',
    '--gog-button-warning-wash',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button info fill',
    '--gog-button-info-on-fill',
    '--gog-button-info-fill',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button info fill hover',
    '--gog-button-info-on-fill',
    '--gog-button-info-fill-hover',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button info fill press',
    '--gog-button-info-on-fill',
    '--gog-button-info-fill-press',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button info ink',
    '--gog-button-info-ink',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'button info ink on surface',
    '--gog-button-info-ink',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'button info ghost hover',
    '--gog-text-color',
    '--gog-button-info-wash',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  // A file upload's prompt, its "browse", hint and file names, on the page and a surface; its dashed
  // border is what shows the zone at all, so it is held to 3:1.
  [
    'file upload prompt',
    '--gog-file-upload-prompt-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'file upload browse',
    '--gog-file-upload-browse-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'file upload browse on surface',
    '--gog-file-upload-browse-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'file upload browse on hover',
    '--gog-file-upload-browse-color',
    '--gog-file-upload-zone-active-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'file upload hint',
    '--gog-file-upload-hint-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'file upload hint on surface',
    '--gog-file-upload-hint-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'file upload zone border',
    '--gog-file-upload-zone-border-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'file upload zone border on surface',
    '--gog-file-upload-zone-border-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    3,
  ],
  // A stepper's labels and indicators. The current step's number is accent ink on the page, and its
  // ring is what marks it for a reader who cannot tell the colours apart, so it is held to 3:1 too.
  [
    'stepper label',
    '--gog-stepper-label-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper label on surface',
    '--gog-stepper-label-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'stepper pending number',
    '--gog-stepper-indicator-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper current number',
    '--gog-stepper-current-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper current number on surface',
    '--gog-stepper-current-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'stepper complete mark',
    '--gog-stepper-complete-color',
    '--gog-stepper-complete-bg',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper error mark',
    '--gog-stepper-error-color',
    '--gog-stepper-error-bg',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper error label',
    '--gog-stepper-error-label-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'stepper error label on surface',
    '--gog-stepper-error-label-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'stepper pending ring',
    '--gog-stepper-indicator-border-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'stepper description',
    '--gog-stepper-description-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'input group text',
    '--gog-input-group-text-color',
    '--gog-input-group-text-bg',
    ['--gog-surface-color'],
    4.5,
  ],
  // A chart's words, and the line its bars stand on. Its colours have a check of their own.
  ...['--gog-chart-color', '--gog-chart-muted-color'].map((ink) => [
    `chart ${ink}`,
    ink,
    '--gog-chart-bg',
    ['--gog-chart-bg'],
    4.5,
  ]),
  ['chart zero line', '--gog-chart-zero-color', '--gog-chart-bg', ['--gog-chart-bg'], 3],
  // What the PDF viewer says where the page would be.
  [
    'pdf viewer message',
    '--gog-pdf-viewer-color',
    '--gog-pdf-viewer-bg',
    ['--gog-pdf-viewer-bg'],
    4.5,
  ],
  // A gantt's words over its rows and its shaded days, the lines that mean something, and today's date.
  ...[
    '--gog-gantt-color',
    '--gog-gantt-head-color',
    '--gog-gantt-unit-color',
    '--gog-gantt-note-color',
  ].map((ink) => [`gantt ${ink}`, ink, '--gog-gantt-bg', ['--gog-gantt-bg'], 4.5]),
  [
    'gantt note on a closed day',
    '--gog-gantt-note-color',
    '--gog-gantt-closed-bg',
    ['--gog-gantt-bg', '--gog-gantt-closed-bg'],
    4.5,
  ],
  [
    'gantt today’s date',
    '--gog-gantt-today-text-color',
    '--gog-gantt-today-bg',
    ['--gog-gantt-bg', '--gog-gantt-today-bg'],
    4.5,
  ],
  ...[
    '--gog-gantt-bar-border-color',
    '--gog-gantt-summary-color',
    '--gog-gantt-today-color',
    '--gog-gantt-divider-color',
    '--gog-gantt-link-color',
    '--gog-gantt-link-hover-color',
    '--gog-gantt-link-press-color',
    '--gog-gantt-handle-color',
    '--gog-gantt-refused-color',
    '--gog-gantt-focus-ring-color',
  ].map((ink) => [`gantt ${ink}`, ink, '--gog-gantt-bg', ['--gog-gantt-bg'], 3]),
  // A record's labels, values and dashes, on the page and in a panel.
  ...['label', 'value', 'empty'].flatMap((part) =>
    ['background', 'surface'].map((ground) => [
      `descriptions ${part} on ${ground}`,
      `--gog-descriptions-${part}-color`,
      `--gog-${ground}-color`,
      [`--gog-${ground}-color`],
      4.5,
    ]),
  ),
  // A timeline's words; the ring of a mark, which is what shows the mark on a theme whose status
  // colours are pale, at 3:1 on the page and on a surface; and the icon in a mark at 3:1 on it.
  [
    'timeline mark ring',
    '--gog-timeline-marker-border-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'timeline mark ring on surface',
    '--gog-timeline-marker-border-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    3,
  ],
  [
    'timeline title',
    '--gog-timeline-title-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'timeline title on surface',
    '--gog-timeline-title-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'timeline description',
    '--gog-timeline-description-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'timeline description on surface',
    '--gog-timeline-description-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'timeline time',
    '--gog-timeline-time-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'timeline time on surface',
    '--gog-timeline-time-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'timeline day',
    '--gog-timeline-day-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'timeline day on surface',
    '--gog-timeline-day-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'timeline accent icon',
    '--gog-timeline-accent-color',
    '--gog-timeline-accent-bg',
    ['--gog-background-color'],
    3,
  ],
  [
    'timeline success icon',
    '--gog-timeline-success-color',
    '--gog-timeline-success-bg',
    ['--gog-background-color'],
    3,
  ],
  [
    'timeline danger icon',
    '--gog-timeline-danger-color',
    '--gog-timeline-danger-bg',
    ['--gog-background-color'],
    3,
  ],
  [
    'timeline warning icon',
    '--gog-timeline-warning-color',
    '--gog-timeline-warning-bg',
    ['--gog-background-color'],
    3,
  ],
  [
    'timeline info icon',
    '--gog-timeline-info-color',
    '--gog-timeline-info-bg',
    ['--gog-background-color'],
    3,
  ],
  // An empty state's title and description, on the page or the surface it usually sits in; its
  // icon is decorative but the largest mark in the block, so it is held to 3:1.
  [
    'empty state heading',
    '--gog-empty-state-heading-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'empty state heading on surface',
    '--gog-empty-state-heading-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'empty state description',
    '--gog-empty-state-description-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'empty state description on surface',
    '--gog-empty-state-description-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'empty state icon',
    '--gog-empty-state-icon-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'empty state icon on surface',
    '--gog-empty-state-icon-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    3,
  ],
  // A rating's stars are graphics: the empty outline is what shows there is a star to press, and
  // the fill is what says which are chosen, so both are held to 3:1.
  [
    'rating empty star',
    '--gog-rating-empty-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'rating empty star on surface',
    '--gog-rating-empty-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    3,
  ],
  [
    'rating filled star',
    '--gog-rating-fill-color',
    '--gog-background-color',
    ['--gog-background-color'],
    3,
  ],
  [
    'rating filled star on surface',
    '--gog-rating-fill-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    3,
  ],
  // A breadcrumb trail's parent links, its hover, and the current page, on the page or a surface.
  [
    'breadcrumbs link',
    '--gog-breadcrumbs-link-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'breadcrumbs link on surface',
    '--gog-breadcrumbs-link-color',
    '--gog-surface-color',
    ['--gog-surface-color'],
    4.5,
  ],
  [
    'breadcrumbs current',
    '--gog-breadcrumbs-current-color',
    '--gog-background-color',
    ['--gog-background-color'],
    4.5,
  ],
  [
    'breadcrumbs more hover',
    '--gog-breadcrumbs-link-hover-color',
    '--gog-breadcrumbs-more-hover-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  // An avatar's initials (and its fallback icon) on its own fill. Body text, not large text: at
  // `xsm` the letters are under 10px.
  [
    'avatar initials',
    '--gog-avatar-color',
    '--gog-avatar-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  ['chip hover', '--gog-chip-color', '--gog-chip-hover-bg', ['--gog-chip-bg'], 4.5],
  ['chip press', '--gog-chip-color', '--gog-chip-press-bg', ['--gog-chip-bg'], 4.5],
  // The selected filter chip's ring (21.9.0), against the two backgrounds it has to stay visible
  // over — which is the whole argument for a ring rather than a fill, so both are checked rather
  // than the rest state alone. A boundary, not text: 3:1 per WCAG 1.4.11, the same bar the focus
  // ring is held to.
  [
    'chip selected ring on hover',
    '--gog-accent-color',
    '--gog-chip-hover-bg',
    ['--gog-chip-bg'],
    3,
  ],
  [
    'chip selected ring on press',
    '--gog-accent-color',
    '--gog-chip-press-bg',
    ['--gog-chip-bg'],
    3,
  ],
  [
    'tab press',
    '--gog-tabs-press-color',
    '--gog-tabs-press-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'accordion header hover',
    '--gog-accordion-hover-color',
    '--gog-accordion-hover-bg',
    ['--gog-accordion-header-bg'],
    4.5,
  ],
  [
    'accordion header press',
    '--gog-accordion-hover-color',
    '--gog-accordion-press-bg',
    ['--gog-accordion-header-bg'],
    4.5,
  ],
  [
    'button-toggle hover',
    '--gog-button-toggle-hover-color',
    '--gog-button-toggle-hover-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'button-toggle press',
    '--gog-button-toggle-rest-color',
    '--gog-button-toggle-press-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'select option hover',
    '--gog-select-option-color',
    '--gog-select-option-hover-bg',
    ['--gog-select-panel-bg'],
    4.5,
  ],
  [
    'select option press',
    '--gog-select-option-color',
    '--gog-select-option-press-bg',
    ['--gog-select-panel-bg'],
    4.5,
  ],
  [
    'multiselect option hover',
    '--gog-multiselect-option-color',
    '--gog-multiselect-option-hover-bg',
    ['--gog-multiselect-panel-bg'],
    4.5,
  ],
  [
    'multiselect option press',
    '--gog-multiselect-option-color',
    '--gog-multiselect-option-press-bg',
    ['--gog-multiselect-panel-bg'],
    4.5,
  ],
  [
    'nav menu item hover',
    '--gog-nav-menu-item-color',
    '--gog-nav-menu-item-hover-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'nav menu item press',
    '--gog-nav-menu-item-color',
    '--gog-nav-menu-item-press-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'nav menu item current',
    '--gog-nav-menu-item-color',
    '--gog-nav-menu-item-current-bg',
    ['--gog-background-color', '--gog-surface-color'],
    4.5,
  ],
  [
    'tree row hover',
    '--gog-tree-color',
    '--gog-tree-row-hover-bg',
    ['--gog-background-color', '--gog-surface-color', '--gog-multiselect-panel-bg'],
    4.5,
  ],
  [
    'tree row press',
    '--gog-tree-color',
    '--gog-tree-row-press-bg',
    ['--gog-background-color', '--gog-surface-color', '--gog-multiselect-panel-bg'],
    4.5,
  ],
  [
    'tree row selected',
    '--gog-tree-color',
    '--gog-tree-row-selected-bg',
    ['--gog-background-color', '--gog-surface-color', '--gog-multiselect-panel-bg'],
    4.5,
  ],
  [
    'picklist option hover',
    '--gog-picklist-color',
    '--gog-picklist-option-hover-bg',
    ['--gog-picklist-bg'],
    4.5,
  ],
  [
    'picklist option press',
    '--gog-picklist-color',
    '--gog-picklist-option-press-bg',
    ['--gog-picklist-bg'],
    4.5,
  ],
  [
    'picklist option marked',
    '--gog-picklist-color',
    '--gog-picklist-option-marked-bg',
    ['--gog-picklist-bg'],
    4.5,
  ],
  [
    'autocomplete option hover',
    '--gog-autocomplete-option-hover-color',
    '--gog-autocomplete-option-hover-bg',
    ['--gog-autocomplete-panel-bg'],
    4.5,
  ],
  // A striped row's text, and its muted row number. On the flat stripe too, which is the header's
  // ground: a browser without `color-mix()` draws that one,
  // with the row number in the text colour, since muted is 4.16:1 on it in `one-light`.
  ['table stripe', '--gog-table-text-color', '--gog-table-stripe-bg', ['--gog-table-surface'], 4.5],
  [
    'table stripe number',
    '--gog-table-muted-color',
    '--gog-table-stripe-bg',
    ['--gog-table-surface'],
    4.5,
  ],
  [
    'table flat stripe',
    '--gog-table-text-color',
    '--gog-hover-color',
    ['--gog-table-surface'],
    4.5,
  ],
  [
    'autocomplete option press',
    '--gog-autocomplete-option-color',
    '--gog-autocomplete-option-press-bg',
    ['--gog-autocomplete-panel-bg'],
    4.5,
  ],
];

/**
 * Elements that are a glyph rather than text — a chevron, a spinner arrow, a clear ×. WCAG asks
 * 3:1 of them (1.4.11, non-text contrast) rather than 4.5:1 (1.4.3), and holding an icon to the
 * text bar would either fail states that are fine or push every icon to near-black.
 *
 * Matched on the BEM element, so the list stays readable and a new component inherits nothing by
 * accident: anything not named here is treated as text, which is the safer default of the two.
 */
const NON_TEXT_ELEMENTS = [
  '__icon',
  '__spin-btn',
  '__chevron',
  '__mark',
  '__thumb',
  '__arrow',
  '__caret',
  '__remove',
  '__close',
  '__nav',
  '__toggle', // gog-panel's collapse control is its chevron; it renders no label
];

/**
 * Rest-state pairs that read as a pair in CSS and never render as one.
 *
 * `.gog-checkbox__box` states the tick's colour and the *unchecked* box's background in the same
 * rule, because the tick inherits `color` from the box. But the tick is only in the DOM while the
 * box is checked (`checkbox.component.html`), and checking it also swaps the background — so the
 * two values in this rule never appear together. In `ledger` both resolve to `#ffffff` and the
 * sweep read 1.00:1, which is arithmetically true and describes nothing a user can see. The pair
 * that does render — the tick on `--gog-checkbox-checked-bg` — is measured by the variant sweep,
 * and passes.
 *
 * **Add to this only for that exact shape:** an ink that no state renders against the ground
 * stated beside it. Anything else belongs in the palette, not here — an exclusion list is how a
 * contrast check quietly stops checking.
 */
const REST_PAIRS_NOT_RENDERED = [
  { selector: '.gog-checkbox__box', colour: '--gog-checkbox-icon-color' },
];

function isRestPairRendered(candidate) {
  return !REST_PAIRS_NOT_RENDERED.some(
    (skip) =>
      candidate.selector === skip.selector && (candidate.colour ?? '').includes(skip.colour),
  );
}

/**
 * 3:1 for a mark, 4.5:1 for text.
 *
 * **SC 1.4.3's large-text allowance (3:1 at 24px, or 18.66px bold) is deliberately not modelled,
 * and it is not an omission — it has no instance here.** Measured 2026-09-11, and the reason is
 * structural rather than a matter of effort: in this library a colour pair belongs to a
 * *variant* and a font size belongs to a *size step*, and the two are independent. `.gog-btn`'s
 * label/fill pair serves `xsm` at 12px and `slg` at 20px bold from one set of tokens; the same is
 * true of `.gog-tabs__tab`, 12px through 24px. Granting either the large-text threshold because
 * its largest step qualifies would lower the bar for its smallest, which is the opposite of what
 * the allowance is for.
 *
 * That leaves pairs that exist *only* at a large size, and there are none. The two blocks that
 * are unconditionally large — `.gog-dialog__title` and `.gog-panel__heading`, both
 * `--gog-text-xl` — declare a colour and no background, so neither forms a pair at all; their
 * ink is measured where the background actually is, on the panel, at the panel's own 16px.
 *
 * So the 4.5 below is stricter than WCAG for exactly zero of the pairs this script measures. The
 * cost `docs/backlog.md` worried about — "it invites a palette to be darkened for a heading that
 * never needed it" — cannot arise, because no heading is measured on its own. Revisit only if a
 * component gains a colour pair that is large at every size it offers.
 */
function thresholdFor(selector) {
  return NON_TEXT_ELEMENTS.some((part) => selector.includes(part)) ? 3.0 : 4.5;
}

/**
 * Every "this label meets this ground" pair the library's own rules actually state, read out of
 * the compiled stylesheets rather than listed by hand.
 *
 * `WASH_PAIRS` above is the curated half: it names the exact ground each state sits on, including
 * the two-ground case (a ghost button is on the page *or* on a card). This is the broad half —
 * it finds pairs nobody thought to list, and it keeps finding them as components are added. A
 * rule that sets `color` and `background-color` together states the pair outright; a rule that
 * sets only one takes the other from its own base rule.
 */
/**
 * The value of one painted declaration: a `var()` chain, a `color-mix()`, or a literal hex.
 *
 * Written as literals rather than built with `new RegExp` from a property name, which is how the
 * first draft of this had every escape eaten by its own template string — `\s` became `s` and the
 * sweep silently matched nothing at all, reporting a healthy pair count over zero rules read. A
 * checker that fails open is worse than no checker, so: literals, one per property.
 */
const COLOUR_DECL = /(?:^|;|\s)color:\s*((?:var|color-mix)\([^;]*?\)|#[0-9a-fA-F]{3,8})\s*(?:;|$)/;
const BACKGROUND_COLOR_DECL =
  /(?:^|;|\s)background-color:\s*((?:var|color-mix)\([^;]*?\)|#[0-9a-fA-F]{3,8})\s*(?:;|$)/;
const BACKGROUND_DECL =
  /(?:^|;|\s)background:\s*((?:var|color-mix)\([^;]*?\)|#[0-9a-fA-F]{3,8})\s*(?:;|$)/;

/**
 * Every rule in one stylesheet, with its custom-property declarations kept alongside its painted
 * colours. `collectStatePairs` throws the declarations away, which is exactly why it cannot see a
 * variant; `collectVariantPairs` below needs them.
 */
function readRules(css) {
  const rules = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m;
  while ((m = re.exec(stripComments(css)))) {
    const selector = m[1].trim();
    if (!selector || selector.startsWith('@')) continue;
    const body = m[2];
    const value = (pattern) => {
      const hit = body.match(pattern);
      return hit ? hit[1].trim() : null;
    };
    rules.push({
      selector,
      body,
      colour: value(COLOUR_DECL),
      bg: value(BACKGROUND_COLOR_DECL) ?? value(BACKGROUND_DECL),
      decls: parseDecls(body),
    });
  }
  return rules;
}

/** Every `--token` named inside a declaration value, however deeply nested in `var()`/`color-mix()`. */
function referencedTokens(value) {
  return [...value.matchAll(/var\(\s*(--[a-z0-9-]+)/gi)].map((m) => m[1]);
}

/**
 * A selector that only ever matches when a modifier class is present — a variant, a severity, a
 * size, a state. Anything else is treated as the component's own unconditional rule, whose custom
 * properties are the defaults every painter in that file resolves against.
 */
function isModifierSelector(selector) {
  return /--[a-z]/i.test(selector) || /:(?:hover|active|focus|checked|disabled)/.test(selector);
}

/**
 * The variant half of the sweep — the gap `collectStatePairs` left open, and the one that let
 * `gogBadge` ship eleven AA failures with this script green.
 *
 * **The shape of the problem.** A variant class in this library paints nothing. It re-points an
 * indirection layer — `.gog-tag--danger` sets `--gog-tag-variant-color`, `.gog-btn--outline` sets
 * `--gog-button-variant-bg`/`-color` — and the block's one painting rule reads that layer through
 * a `var()` chain. So a sweep that takes pairs from rules setting `color` and `background-color`
 * sees the *default* variant of every component and nothing else, while reporting a healthy pair
 * count. There is no colour maths missing; the missing part is joining the rule that declares to
 * the rule that reads.
 *
 * **How the join is made.** For every painting rule P and every modifier rule V in the same
 * stylesheet, P's colours are resolved twice — once as they are, once with V's declarations
 * layered on top, above the theme's own block, the way a class on the element outranks
 * `[data-theme]` on the root. If the two resolutions are identical, V changes nothing P paints
 * (a size class, a state that only moves a shadow) and no pair is emitted. If they differ, that
 * difference *is* a state a user sees, and it gets measured.
 *
 * **Combinations, without inventing states that cannot exist.** `gog-button`'s severity is
 * orthogonal to its variant, so the real states are products: the rule that says what an outline
 * button does with a severity sets `--gog-button-variant-color: var(--gog-button-severity-ink)`,
 * and nothing declares `--gog-button-severity-ink` except the four severity classes. Rather than
 * multiplying every modifier by every other — which would measure `.gog-btn--primary.gog-btn--ghost`,
 * a thing no component can render — a seed rule pulls in only the rules that declare the tokens it
 * *references and does not itself declare*, transitively, branching where several rules supply the
 * same token. The combinations that come out are the ones the stylesheet says are possible.
 */
/**
 * One stylesheet's rules, its unconditional defaults, and the modifier chains those defaults can
 * be layered with — the machinery `collectVariantPairs` was written around, factored out because
 * `collectBoundaryPairs` needs exactly the same thing and for exactly the same reason. A variant
 * class in this library paints nothing; it re-points an indirection layer. That is as true of
 * `.gog-btn--outline`'s *border* as it is of its label colour.
 */
function variantEnvironments(uiSrcDir, file) {
  const css = file.endsWith('.scss')
    ? sass.compile(file, { style: 'expanded', sourceMap: false }).css
    : readFileSync(file, 'utf8');
  const rules = readRules(css).map((rule) => ({
    ...rule,
    selector: rule.selector.replace(/\[_ng(?:content|host)[^\]]*\]/g, '').trim(),
  }));

  const modifiers = rules.filter(
    (rule) => rule.decls.size > 0 && isModifierSelector(rule.selector),
  );

  // The component's own defaults: every unconditional rule's declarations, in source order.
  const defaults = new Map();
  for (const rule of rules) {
    if (isModifierSelector(rule.selector)) continue;
    for (const [k, v] of rule.decls) defaults.set(k, v);
  }

  /** Adds the rules that declare what `seed` references but nobody has declared yet. */
  const complete = (chain) => {
    const declared = new Map(chain.flatMap((rule) => [...rule.decls]));
    for (const rule of chain) {
      for (const [, value] of rule.decls) {
        for (const token of referencedTokens(value)) {
          if (declared.has(token) || defaults.has(token)) continue;
          const suppliers = modifiers.filter(
            (other) => !chain.includes(other) && other.decls.has(token),
          );
          if (suppliers.length === 0) continue;
          return suppliers.flatMap((supplier) => complete([...chain, supplier]));
        }
      }
    }
    return [chain];
  };

  return { rules, modifiers, defaults, complete };
}

function collectVariantPairs(uiSrcDir, files) {
  const candidates = [];

  for (const file of files) {
    const { rules, modifiers, defaults, complete } = variantEnvironments(uiSrcDir, file);
    const painters = rules.filter((rule) => rule.colour || rule.bg);

    // The rest state, with no modifier at all. Neither sweep above measures it: `collectStatePairs`
    // only emits `:hover`-shaped rules, and it uses a rest rule solely as the ground for one. So a
    // component whose default look fails — `gog-tag` in `one-dark`, 3.74:1, found the day this was
    // added — had nothing looking at it. Emitted here rather than in a fourth pass because the
    // machinery is identical: it is the variant sweep with an empty variant.
    for (const painter of painters) {
      const env = new Map(defaults);
      for (const [k, v] of painter.decls) env.set(k, v);
      const rest = {
        file: path.relative(uiSrcDir, file),
        selector: painter.selector,
        colour: painter.colour,
        bg: painter.bg,
        restBg: painters.find((rule) => !isModifierSelector(rule.selector))?.bg ?? null,
        variantEnv: env,
        baseEnv: env,
        isRest: true,
      };
      if (isRestPairRendered(rest)) candidates.push(rest);
    }

    for (const variant of modifiers) {
      for (const chain of complete([variant])) {
        const local = new Map(defaults);
        for (const rule of chain) for (const [k, v] of rule.decls) local.set(k, v);
        for (const painter of painters) {
          const withPainter = new Map(local);
          for (const [k, v] of painter.decls) withPainter.set(k, v);
          const base = new Map(defaults);
          for (const [k, v] of painter.decls) base.set(k, v);
          candidates.push({
            file: path.relative(uiSrcDir, file),
            selector: `${painter.selector} + ${chain.map((rule) => rule.selector).join(' + ')}`,
            colour: painter.colour,
            bg: painter.bg,
            restBg: painters.find((rule) => !isModifierSelector(rule.selector))?.bg ?? null,
            variantEnv: withPainter,
            baseEnv: base,
          });
        }
      }
    }
  }

  return candidates.filter((candidate) => candidate.colour && candidate.bg);
}

/**
 * The boundary sweep — SC 1.4.11's *first* bullet, which nothing here measured until 21.12.0.
 *
 * Every pass above measures ink against a ground: text, icons, washes, variants. None of them
 * ever reads `border-color`, `outline-color` or the shorthand that sets either. That is the whole
 * of "the visual information required to identify user interface components and states" — the
 * boundary that says *this is a text field* rather than a flat rectangle, and the focus ring that
 * says *the keyboard is here*.
 *
 * **Why a proxy was not enough, which is the finding that produced this.** `PAIRS` gates
 * `accentDim` against both grounds, and its comment says why: that is the colour a rest-state
 * field border resolves to. It *was*. `primeng` re-points `--gog-input-field-border`,
 * `--gog-select-field-border`, `--gog-multiselect-field-border` and `--gog-checkbox-border-color`
 * to `--gog-border-color`, so on that theme the token being measured is not the one being
 * painted, and four control boundaries shipped at 1.18:1 with this script green. A theme can
 * always re-point a component token; the only durable check reads the declaration that paints.
 *
 * **What is in scope, and why it is an inclusion list rather than an exclusion one.** A border is
 * only under 1.4.11 when it is how you identify a control. A panel outline, a table rule, a
 * divider, a badge hairline are decoration — every shipped theme runs those at 1.4–1.7:1 *on
 * purpose*, which this file's header has argued since 2026-08-29. Gating all of them would make
 * eleven themes permanently red over something they are doing right. So `CONTROL_BOUNDARIES`
 * names the blocks whose border is the control, and everything else is measured and printed
 * informationally rather than gated.
 *
 * A focus indicator is different: it is under 1.4.11 whatever it decorates, so every
 * `:focus-visible` outline is gated wherever it appears.
 *
 * **Parsing note, paid for once.** The value pattern balances parentheses to three levels.
 * `[^;]` — which every other matcher in this file uses safely, because one declaration has one
 * `var()` and the `;` anchor rescues it — crosses parens, and a shorthand has three: on
 * `border: var(w) var(s) var(colour)` it swallows the entire declaration and the result resolves
 * to nothing. 58 of 82 declarations were lost that way on the first run, and the sweep reported a
 * healthy count over a quarter of the data.
 */
const CONTROL_BOUNDARIES = [
  '.gog-carousel__arrow',
  '.gog-image-viewer__',
  '.gog-pdf-viewer-page__',
  '.gog-video-player__button',
  // Text-entry and dropdown controls: the border is the affordance.
  '.gog-input__field',
  '.gog-select__control',
  '.gog-select__filter-input',
  '.gog-ms',
  '.gog-ms__filter-input',
  '.gog-autocomplete__control',
  '.gog-picklist__box',
  '.gog-datepicker__control',
  '.gog-calendar__time-input',
  '.gog-calendar__meridiem',
  // Choice controls, where the box or track *is* the whole mark.
  '.gog-checkbox__box',
  '.gog-radio__box',
  '.gog-toggle__track',
  '.gog-button-toggle__button',
  '.gog-slider__thumb',
  '.gog-slider__track',
  '.gog-chip__frame',
  // `.gog-btn` was out of this list until 2026-09-11, and the reason was real: what identifies a
  // button depends on its variant, and a sweep that resolves a painting rule once read
  // `--gog-button-primary-border` — `transparent` in the base theme — for every button in the
  // library. It is in now because the sweep resolves each boundary under each variant chain, so
  // `outline`'s border is measured as `outline`'s and `ghost`'s transparent one is skipped by
  // the rule that skips any boundary painting nothing.
  '.gog-btn',
];

/**
 * Controls that do not sit on the page. A filter input lives inside a dropdown panel and a
 * calendar's inputs inside the datepicker's, so measuring either against the page ground answers
 * a question no user is asked. One entry per block whose ground is not `background`/`surface`.
 */
/**
 * Boundaries that read as a boundary in CSS and are not one. Same shape and same discipline as
 * `REST_PAIRS_NOT_RENDERED`: add to it only for a declaration that cannot identify the control,
 * never for one that merely fails.
 *
 * A border resolving to `transparent` needs no entry — it is skipped by rule, because a control
 * with no border is identified by something else and compositing nothing over the ground reports
 * 1.00:1 about a thing that is not painted. `--gog-button-primary-border` and
 * `--gog-slider-track-border-color` are both `transparent` by the same opt-in convention, and
 * `theme.css` says so beside each.
 */
const BOUNDARIES_NOT_IDENTIFYING = [
  {
    selector: '.gog-slider__thumb',
    reason:
      '`--gog-slider-thumb-border` is `--gog-background-color` on purpose: it is a gap ring that ' +
      'separates the thumb from the track it sits on, not an edge against the page. Measuring it ' +
      'against the page asks whether the page contrasts with itself. The pair that does identify ' +
      'the thumb — its accent fill against the track — is measured by the variant sweep.',
  },
];

const BOUNDARY_GROUNDS = new Map([
  // The viewer is dark in every theme.
  ['.gog-image-viewer__', ['--gog-image-viewer-bg']],
  ['.gog-pdf-viewer-page__', ['--gog-pdf-viewer-page-bg']],
  // So is the player's bar, a shade over the video; white on it is 5.7:1 over a white picture.
  ['.gog-video-player__button', ['--gog-video-player-screen-bg']],
  ['.gog-select__filter-input', ['--gog-select-panel-bg']],
  ['.gog-ms__filter-input', ['--gog-multiselect-panel-bg']],
  ['.gog-calendar__time-input', ['--gog-calendar-bg']],
  ['.gog-calendar__meridiem', ['--gog-calendar-bg']],
]);

const PAREN_L3 = '[^()]*';
const PAREN_L2 = `(?:[^()]|\\(${PAREN_L3}\\))*`;
const PAREN_L1 = `(?:[^()]|\\(${PAREN_L2}\\))*`;
const BOUNDARY_VALUE = `((?:var|color-mix)\\(${PAREN_L1}\\)|#[0-9a-fA-F]{3,8})`;
/** `mid` is greedy so the capture lands on the shorthand's colour rather than on its width. */
const boundaryDecl = (prop, mid = '') =>
  new RegExp(`(?:^|;|\\s)${prop}:\\s*${mid}${BOUNDARY_VALUE}\\s*(?:;|$)`);

const BOUNDARY_FILL = boundaryDecl('background(?:-color)?');

const BOUNDARY_PROPS = [
  ['border-color', boundaryDecl('border-color')],
  ['border', boundaryDecl('border', '[^;]*')],
  ['border-block-start-color', boundaryDecl('border-block-start-color')],
  ['border-inline-start-color', boundaryDecl('border-inline-start-color')],
  ['outline-color', boundaryDecl('outline-color')],
  ['outline', boundaryDecl('outline', '[^;]*')],
];

/**
 * These patterns are built with `new RegExp` from a template literal, which is the one thing the
 * note above `COLOUR_DECL` says not to do — every backslash has to be doubled or the escape is
 * eaten by the template and the pattern silently matches nothing. That note exists because it
 * already happened once; it happened again while this function was being written, and the check
 * passed, reporting its usual healthy pair count over **zero** boundaries read.
 *
 * Six near-identical balanced-paren patterns are genuinely worse as hand-written literals, so the
 * builder stays and this asserts instead. A checker that fails open is worse than no checker, and
 * "I doubled the backslashes correctly" is not something to verify by reading.
 */
function assertBoundaryPatternsWork() {
  const cases = [
    ['border-color', 'border-color: var(--gog-a);', 'var(--gog-a)'],
    ['border', 'border: var(--w) var(--s) var(--gog-a);', 'var(--gog-a)'],
    ['border', 'border: 1px solid #abc;', '#abc'],
    [
      'outline',
      'outline: var(--w) solid var(--gog-a, var(--gog-b));',
      'var(--gog-a, var(--gog-b))',
    ],
    ['border-color', 'border-color: var(--a, var(--b, var(--c)));', 'var(--a, var(--b, var(--c)))'],
  ];
  for (const [prop, decl, expected] of cases) {
    const mid = prop === 'border' || prop === 'outline' ? '[^;]*' : '';
    const hit = decl.match(boundaryDecl(prop, mid));
    if (!hit || hit[1] !== expected) {
      throw new Error(
        `boundary pattern for \`${prop}\` is broken: ${JSON.stringify(decl)} produced ` +
          `${hit ? JSON.stringify(hit[1]) : 'no match'}, expected ${JSON.stringify(expected)}. ` +
          `Check the backslash doubling in BOUNDARY_VALUE / boundaryDecl.`,
      );
    }
  }
}

const isFocusIndicator = (selector, prop) =>
  /:focus-visible|:focus\b/.test(selector) && prop.startsWith('outline');

/**
 * The gated block a selector belongs to — the **longest** matching prefix, not the first one in
 * list order.
 *
 * `.gog-ms` is a prefix of `.gog-ms__filter-input`, and both are gated blocks, so a `find` over
 * the list returned whichever came first. It returned `.gog-ms`, which meant
 * `BOUNDARY_GROUNDS.get('.gog-ms__filter-input')` never fired and the multiselect's filter input
 * was measured against the *page* instead of the panel it lives inside. The ground was wrong, so
 * the answer was about a pair nobody sees. Found 2026-09-11 by `assertEveryGatedBlockWasRead`,
 * which noticed the entry matched nothing — the order dependency was invisible before that.
 */
function boundaryBlock(selector) {
  const parts = selector.split(/[,\s]+/).filter(Boolean);
  let best = null;
  for (const block of CONTROL_BOUNDARIES) {
    if (!parts.some((part) => part.startsWith(block))) continue;
    if (best === null || block.length > best.length) best = block;
  }
  return best;
}

function collectBoundaryPairs(uiSrcDir, files) {
  assertBoundaryPatternsWork();
  const out = [];
  for (const file of files) {
    const { rules, modifiers, defaults, complete } = variantEnvironments(uiSrcDir, file);

    /**
     * The modifier chains that can change what this declaration paints, and only those.
     *
     * A boundary reached through an indirection layer is invisible to a sweep that resolves it
     * once — `.gog-btn`'s border reads `--gog-button-variant-border`, and every variant class
     * re-points it. Seeding from the tokens the declaration actually references keeps this from
     * becoming a cross product: a size class declares none of them and contributes no chain.
     */
    const chainsFor = (value, fill) => {
      const refs = new Set([...referencedTokens(value), ...(fill ? referencedTokens(fill) : [])]);
      if (refs.size === 0) return [];
      const seeds = modifiers.filter((rule) => [...refs].some((token) => rule.decls.has(token)));
      return seeds.flatMap((seed) => complete([seed]));
    };

    for (const rule of rules) {
      const selector = rule.selector;
      if (!selector || selector.startsWith('@')) continue;
      for (const [prop, pattern] of BOUNDARY_PROPS) {
        const hit = rule.body.match(pattern);
        if (!hit) continue;
        const block = boundaryBlock(selector);
        const focus = isFocusIndicator(selector, prop);
        const excused = BOUNDARIES_NOT_IDENTIFYING.some((e) => selector.startsWith(e.selector));
        const value = hit[1].trim();
        // The control's own fill, when the same rule states one. A control is identified by its
        // boundary *or* by its fill — SC 1.4.11 asks for "the visual information required to
        // identify", not for a border specifically — so a filled control whose fill carries the
        // job needs nothing from its hairline.
        const fill = focus ? null : ((rule.body.match(BOUNDARY_FILL) ?? [])[1] ?? null);
        const base = {
          file: path.relative(uiSrcDir, file).split(path.sep).join('/'),
          selector,
          prop,
          value,
          fill,
          // A focus ring is gated wherever it is; a border only where it identifies a control.
          gated: (focus || block !== null) && !excused && !appliesWhenDisabled(selector),
          kind: focus ? 'focus ring' : block ? 'control boundary' : 'decoration',
          grounds: (block && BOUNDARY_GROUNDS.get(block)) ?? [
            '--gog-background-color',
            '--gog-surface-color',
          ],
          env: new Map([...defaults, ...rule.decls]),
        };
        out.push(base);
        for (const chain of chainsFor(value, fill)) {
          const env = new Map(defaults);
          for (const link of chain) for (const [k, v] of link.decls) env.set(k, v);
          for (const [k, v] of rule.decls) env.set(k, v);
          out.push({
            ...base,
            selector: `${selector} + ${chain.map((link) => link.selector).join(' + ')}`,
            env,
            baseEnv: base.env,
          });
        }
      }
    }
  }
  assertEveryGatedBlockWasRead(out);
  return out;
}

/**
 * Every block named in `CONTROL_BOUNDARIES` matched at least one declaration.
 *
 * This file has now shipped twice while reading nothing: once when a template-literal pattern ate
 * its own backslashes and the sweep matched zero boundaries, and once when it gated a proxy token
 * two presets no longer painted with. Both times the run was green and reported a healthy count.
 * `assertBoundaryPatternsWork` covers the first; this covers the other half, which is a block name
 * that no longer matches anything — a renamed class, a component that stopped declaring its own
 * border, a selector that only ever appears with a prefix this matcher does not strip.
 *
 * It is the same argument as the patterns' self-test: a gated list whose entries match nothing is
 * indistinguishable, from the outside, from a library with no defects.
 */
function assertEveryGatedBlockWasRead(pairs) {
  const seen = new Set(pairs.map((pair) => boundaryBlock(pair.selector)).filter(Boolean));
  const missing = CONTROL_BOUNDARIES.filter((block) => !seen.has(block));
  if (missing.length === 0) return;
  throw new Error(
    [
      `check-contrast: ${missing.length} gated control boundary block(s) matched no declaration:`,
      ...missing.map((block) => `  ${block}`),
      'Either the class was renamed -- update CONTROL_BOUNDARIES -- or the component stopped',
      'declaring its own border, in which case say where its boundary comes from now. Do not',
      'delete the entry to make this pass: a block that is not read is a block that is not checked.',
    ].join(String.fromCharCode(10)),
  );
}

/**
 * The element a selector paints, without its states: `.gog-chip__frame` for
 * `:host(.x) .gog-chip__frame:hover`, and `:host` for `:host(.x):hover`. A state rule takes the
 * colour it does not set from the rest rule of the same element.
 */
function paintedElement(selector) {
  let bare = selector.split(/,(?![^(]*\))/)[0];
  for (let before = ''; before !== bare;) {
    before = bare;
    bare = bare.replace(/\([^()]*\)/g, '');
  }
  const last = bare
    .trim()
    .split(/[\s>+~]+/)
    .at(-1);
  return last.startsWith(':host') ? ':host' : last.split(':')[0];
}

function collectStatePairs(uiSrcDir, files) {
  const rest = new Map();
  const states = [];

  const readRules = (css) => {
    const rules = [];
    const re = /([^{}]+)\{([^{}]*)\}/g;
    let m;
    while ((m = re.exec(css))) {
      const selector = m[1].trim();
      if (selector.startsWith('@')) continue;
      const value = (prop) => {
        const hit = m[2].match(new RegExp(`(?:^|;|\\s)${prop}:\\s*(var\\([^;]*?\\))\\s*(?:;|$)`));
        return hit ? hit[1].trim() : null;
      };
      const colour = value('color');
      const bg = value('background-color') ?? value('background');
      if (colour || bg) rules.push({ selector, colour, bg });
    }
    return rules;
  };

  for (const file of files) {
    const css = file.endsWith('.scss')
      ? sass.compile(file, { style: 'expanded', sourceMap: false }).css
      : readFileSync(file, 'utf8');
    for (const rule of readRules(css)) {
      const selector = rule.selector.replace(/\[_ng(?:content|host)[^\]]*\]/g, '');
      const isState = /:hover|:active|:focus|--selected|--active|--current|:checked/.test(selector);
      // Keyed by the file too: every component has a `:host`, and one's colours say nothing about
      // another's. Until 2026-12-16 they shared a key, and the first file read supplied them all.
      const base = `${file} ${paintedElement(selector)}`;
      // A modifier's rule is not the rest one: a completed step's fill is not under the current step.
      if (!isState && isModifierSelector(selector)) continue;
      if (!isState) {
        const seen = rest.get(base) ?? {};
        rest.set(base, { colour: seen.colour ?? rule.colour, bg: seen.bg ?? rule.bg });
      } else {
        states.push({ file: path.relative(uiSrcDir, file), selector, base, ...rule });
      }
    }
  }

  return states
    .map((state) => ({
      ...state,
      colour: state.colour ?? rest.get(state.base)?.colour ?? null,
      bg: state.bg ?? rest.get(state.base)?.bg ?? null,
      restBg: rest.get(state.base)?.bg ?? null,
    }))
    .filter((state) => state.colour && state.bg);
}

function hexToRgb(hex) {
  const h = hex.replace('#', '');
  const full =
    h.length === 3
      ? h
          .split('')
          .map((c) => c + c)
          .join('')
      : h;
  const num = parseInt(full, 16);
  return { r: (num >> 16) & 255, g: (num >> 8) & 255, b: num & 255 };
}

function srgbToLinear(channel) {
  const c = channel / 255;
  return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
}

function relativeLuminance({ r, g, b }) {
  return 0.2126 * srgbToLinear(r) + 0.7152 * srgbToLinear(g) + 0.0722 * srgbToLinear(b);
}

/** WCAG contrast ratio, 1:1 (no contrast) to 21:1 (black on white). */
function contrastRatio(hexA, hexB) {
  const lA = relativeLuminance(hexToRgb(hexA));
  const lB = relativeLuminance(hexToRgb(hexB));
  const lighter = Math.max(lA, lB);
  const darker = Math.min(lA, lB);
  return (lighter + 0.05) / (darker + 0.05);
}

/** Blanks `/* ... *\/` comments to spaces, preserving line breaks and offsets — so a theme.css
 * header comment's own `[data-theme='mine']` example (its "Adding a theme" walkthrough) isn't
 * read as a real theme block. */
function stripComments(css) {
  return css.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
}

/**
 * Every `[data-theme='name'] { ... }` block in `content`, palette tokens resolved to hex.
 * Bare-literal blocks only — no `var()`/`color-mix()` resolution, since no shipped palette
 * block uses either today. A theme missing a required token is a problem this reports, not a
 * crash.
 */
function extractThemes(rawContent, source) {
  const content = stripComments(rawContent);
  const themes = [];
  const blockRe = /\[data-theme=(['"])([a-z0-9-]+)\1\]\s*\{([^}]*)\}/g;
  const seen = new Set();
  let m;
  while ((m = blockRe.exec(content))) {
    const name = m[2];
    if (seen.has(name)) continue; // theme.css lists `:root[data-theme='x'], [data-theme='x']` twice
    seen.add(name);
    const body = m[3];
    const palette = {};
    for (const [short, tokenName] of Object.entries(PALETTE_TOKENS)) {
      const declRe = new RegExp(`${tokenName}\\s*:\\s*(#[0-9a-fA-F]{3,8})\\s*;`);
      const found = body.match(declRe);
      if (found) palette[short] = found[1];
    }
    themes.push({ name, palette, source, decls: parseDecls(body) });
  }
  return themes;
}

async function main() {
  const themeCss = readFileSync(path.join(uiSrc, 'styles/theme.css'), 'utf8');
  const layers = buildLayers(themeCss);
  let themes = extractThemes(themeCss, 'styles/theme.css');

  for await (const entry of glob('*.css', {
    cwd: path.join(uiSrc, 'styles/presets'),
    withFileTypes: true,
  })) {
    if (!entry.isFile()) continue;
    const presetPath = path.join(entry.parentPath ?? entry.path, entry.name);
    const content = readFileSync(presetPath, 'utf8');
    themes.push(...extractThemes(content, `styles/presets/${entry.name}`));
  }

  themes.sort((a, b) => a.name.localeCompare(b.name));

  // A `[data-theme]` block that declares no palette token at all is not a theme — it is a
  // companion file layering something else onto one, like `presets/<name>.fonts.css`, whose whole
  // job is to re-point two font tokens for a theme defined elsewhere. Demanding a full palette
  // from it would be demanding it duplicate the preset it extends.
  //
  // A block declaring *some* palette still fails the missing-token check below: a half-stated
  // palette is a real defect, and the line between "extends a theme" and "is a broken theme" is
  // exactly none-vs-some. Dropped here rather than skipped inside the loop so the summary counts
  // themes actually checked, not files read.
  themes = themes.filter((t) => Object.keys(t.palette).length > 0);

  const styleFiles = [];
  // `src/` for the global stylesheets and the root's components, then each split entry point's
  // own directory — `gog-table`, `gog-datepicker` and `gog-dialog` left `src/` in 21.14.0.
  const styleEntries = [];
  for (const cwd of [uiSrc, ...SPLIT_DIRS]) {
    for await (const entry of glob('**/*.{css,scss}', { cwd, withFileTypes: true })) {
      styleEntries.push(entry);
    }
  }
  for (const entry of styleEntries) {
    if (!entry.isFile()) continue;
    const file = path.join(entry.parentPath ?? entry.path, entry.name);
    // theme.css and the presets *are* the palette; theme-starter is a generated copy of it.
    const name = path.basename(file);
    if (name === 'theme.css' || name.startsWith('theme-starter') || file.includes('presets'))
      continue;
    styleFiles.push(file);
  }
  const statePairs = collectStatePairs(uiSrc, styleFiles);
  const variantPairs = collectVariantPairs(uiSrc, styleFiles);
  const boundaryPairs = collectBoundaryPairs(uiSrc, styleFiles);

  const failures = [];
  const findings = []; // informational, never fails
  let pairsChecked = 0;

  for (const { name, palette, source } of themes) {
    const missing = Object.entries(PALETTE_TOKENS)
      .filter(([short]) => !palette[short])
      .map(([, tokenName]) => tokenName);
    if (missing.length > 0) {
      failures.push(
        `[missing-token] ${source} theme '${name}' does not declare: ${missing.join(', ')}`,
      );
      continue;
    }

    for (const [label, aKey, bKey, threshold, gate] of PAIRS) {
      pairsChecked++;
      const ratio = contrastRatio(palette[aKey], palette[bKey]);
      const pass = ratio >= threshold;
      const line =
        `${name} — ${label}: ${ratio.toFixed(2)}:1 (need ${threshold}:1) ` +
        `[${palette[aKey]} vs ${palette[bKey]}]`;
      if (!pass) {
        (gate ? failures : findings).push(`${gate ? '[contrast]' : '[informational]'} ${line}`);
      }
    }
  }

  // The composited half. A theme's own block can override any of these, so the resolver is built
  // per theme rather than once.
  for (const { name, decls } of themes) {
    const resolve = makeResolver(layers, decls);
    for (const [label, labelToken, bgToken, groundTokens, threshold] of WASH_PAIRS) {
      const labelColour = resolve(labelToken);
      const wash = resolve(bgToken);
      if (labelColour === null || wash === null) {
        failures.push(
          `[unresolvable] ${name} — ${label}: ` +
            `${labelColour === null ? labelToken : bgToken} does not resolve to a colour
` +
            `      the token is misspelled, or its value is a syntax token-color.mjs does not read —
` +
            `      teach it that syntax rather than dropping the pair, or the state goes unchecked`,
        );
        continue;
      }

      for (const groundToken of groundTokens) {
        const ground = resolve(groundToken);
        if (ground === null) {
          failures.push(`[unresolvable] ${name} — ${label}: ground ${groundToken} has no colour`);
          continue;
        }
        pairsChecked++;
        const painted = over(wash, ground);
        const text = labelColour.a === 1 ? labelColour : over(labelColour, painted);
        const ratio = contrast(text, painted);
        if (ratio < threshold) {
          failures.push(
            `[contrast] ${name} — ${label} on ${groundToken.replace('--gog-', '')}: ` +
              `${ratio.toFixed(2)}:1 (need ${threshold}:1) ` +
              `[${toHex(text)} vs ${toHex(painted)}]`,
          );
        }
      }
    }
  }

  // The two-tone boundary markers.
  for (const { name, decls } of themes) {
    const resolve = makeResolver(layers, decls);
    const surface = resolve('--gog-surface-color');
    for (const [label, toneAToken, toneBToken, neighbourTokens, threshold] of EDGE_PAIRS) {
      const a = resolve(toneAToken);
      const b = resolve(toneBToken);
      if (a === null || b === null) {
        failures.push(`[unresolvable] ${name} — ${label}: ${a === null ? toneAToken : toneBToken}`);
        continue;
      }
      for (const neighbourToken of neighbourTokens) {
        const raw = resolve(neighbourToken);
        if (raw === null) {
          failures.push(`[unresolvable] ${name} — ${label}: neighbour ${neighbourToken}`);
          continue;
        }
        const neighbour = raw.a === 1 ? raw : over(raw, surface);
        pairsChecked++;
        const best = Math.max(contrast(a, neighbour), contrast(b, neighbour));
        if (best < threshold) {
          failures.push(
            `[contrast] ${name} — ${label} against ${neighbourToken.replace('--gog-', '')}: ` +
              `${best.toFixed(2)}:1 (need ${threshold}:1, best of the two tones) ` +
              `[${toHex(a)} / ${toHex(b)} vs ${toHex(neighbour)}]`,
          );
        }
      }
    }
  }

  // The broad sweep: every state pair the stylesheets themselves state. Reported per rule with
  // the worst theme, since one line per theme for 11 themes would bury the finding.
  const sweepWorst = new Map();
  for (const { name, decls } of themes) {
    const resolve = makeResolver(layers, decls);
    const surface = resolve('--gog-surface-color');
    for (const state of statePairs) {
      const label = resolve(state.colour);
      const wash = resolve(state.bg);
      if (label === null || wash === null) continue; // reported once, below
      const restBg = state.restBg ? resolve(state.restBg) : null;
      const under = restBg && restBg.a === 1 ? restBg : surface;
      const ground = wash.a === 1 ? wash : over(wash, under);
      const text = label.a === 1 ? label : over(label, ground);
      const ratio = contrast(text, ground);
      pairsChecked++;
      const threshold = thresholdFor(state.selector);
      if (ratio >= threshold) continue;
      const key = `${state.file} ${state.selector}`;
      const worst = sweepWorst.get(key);
      if (!worst || ratio < worst.ratio)
        sweepWorst.set(key, {
          ratio,
          threshold,
          theme: name,
          text: toHex(text),
          ground: toHex(ground),
          state,
        });
    }
  }
  for (const [key, w] of [...sweepWorst].sort((a, b) => a[1].ratio - b[1].ratio)) {
    const line =
      `${w.theme} — ${key}: ${w.ratio.toFixed(2)}:1 (need ${w.threshold}:1) ` +
      `[${w.text} vs ${w.ground}]
      ${w.state.colour} on ${w.state.bg}`;
    if (appliesWhenDisabled(w.state.selector)) findings.push(`${line}  (disabled, not gated)`);
    else failures.push(`[contrast] ${line}`);
  }

  // The boundary sweep. SC 1.4.11's first bullet: a control's own edge, and every focus ring.
  // Reported worst-theme-per-rule like the two sweeps above, for the same reason.
  const boundaryWorst = new Map();
  const decorationWorst = new Map();
  for (const { name, decls } of themes) {
    const resolve = makeResolver(layers, decls);
    const surface = resolve('--gog-surface-color');
    for (const edge of boundaryPairs) {
      // Resolved under the variant chain's own declarations, layered above the theme block the
      // way a class on the element outranks `[data-theme]` on the root. `edge.env` is the
      // component's defaults for a base pair, and defaults + the chain for a variant one.
      const resolveEdge = makeResolver(layers, new Map([...decls, ...edge.env]));
      let ink;
      try {
        ink = resolveEdge(edge.value);
      } catch {
        ink = null;
      }
      // A variant that resolves to exactly what the base pair already resolves to is a size class
      // or a state that moves something other than this boundary. Measuring it again would report
      // one finding per variant for a single defect.
      if (edge.baseEnv && ink !== null) {
        const plain = makeResolver(layers, new Map([...decls, ...edge.baseEnv]));
        let plainInk = null;
        try {
          plainInk = plain(edge.value);
        } catch {
          plainInk = null;
        }
        let sameFill = true;
        if (edge.fill) {
          try {
            const a = resolveEdge(edge.fill);
            const b = plain(edge.fill);
            sameFill = a !== null && b !== null && toHex(a) === toHex(b);
          } catch {
            sameFill = true;
          }
        }
        if (plainInk !== null && toHex(plainInk) === toHex(ink) && sameFill) continue;
      }
      if (ink === null) {
        // Deliberately not silent. A boundary this script cannot resolve is a boundary it is not
        // checking, and failing open is the bug `gog-tag`'s mix ratio already taught this file.
        // It fails the run only for an edge we gate, though: `gog-tag`'s own border reaches the
        // instance layer through a fallback the resolver does not follow, and a tag renders
        // nothing interactive, so that one is decoration and belongs in the printed half.
        (edge.gated ? failures : findings).push(
          `[unresolvable] ${name} — ${edge.file} ${edge.selector} ${edge.prop}: ` +
            `${edge.value}
      teach the resolver this syntax rather than skipping the edge`,
        );
        continue;
      }
      for (const groundToken of edge.grounds) {
        const raw = resolveEdge(groundToken);
        if (raw === null) continue;
        const ground = raw.a === 1 ? raw : over(raw, surface);
        // A boundary is adjacent to what is OUTSIDE it. Measuring it against the fill it encloses
        // asks whether a border contrasts with its own control, which 1.4.11 does not require and
        // which reports 1.00:1 for every checked box whose border deliberately matches its fill.
        // A border that resolves to nothing is not a boundary: the control is identified by
        // something else, and compositing nothing over the ground reports 1.00:1 about a
        // thing that is not painted.
        if (ink.a === 0) continue;
        const edgeColour = ink.a === 1 ? ink : over(ink, ground);
        let ratio = contrast(edgeColour, ground);
        // A fill that carries the identification on its own excuses the hairline around it. Same
        // shape as EDGE_PAIRS' "best of the two tones": the requirement is that *something* marks
        // the control, not that a particular property does.
        let carriedBy = 'border';
        if (ratio < 3.0 && edge.fill) {
          let fill = null;
          try {
            fill = resolveEdge(edge.fill);
          } catch {
            fill = null;
          }
          if (fill && fill.a > 0) {
            const fillColour = fill.a === 1 ? fill : over(fill, ground);
            const fillRatio = contrast(fillColour, ground);
            if (fillRatio > ratio) {
              ratio = fillRatio;
              carriedBy = 'fill';
            }
          }
        }
        pairsChecked++;
        if (ratio >= 3.0) continue;
        const bucket = edge.gated ? boundaryWorst : decorationWorst;
        const key = `${edge.file} ${edge.selector} ${edge.prop}`;
        const worst = bucket.get(key);
        if (!worst || ratio < worst.ratio)
          bucket.set(key, {
            ratio,
            theme: name,
            edge,
            groundToken,
            ink: toHex(edgeColour),
            ground: toHex(ground),
            themes: new Set([...(worst?.themes ?? []), name]),
          });
        else worst.themes.add(name);
      }
    }
  }
  for (const [key, w] of [...boundaryWorst].sort((a, b) => a[1].ratio - b[1].ratio)) {
    failures.push(
      `[contrast] ${w.theme} — ${key} (${w.edge.kind}): ` +
        `${w.ratio.toFixed(2)}:1 (need 3:1) [${w.ink} vs ${w.ground}]
` +
        `      ${w.edge.value} on ${w.groundToken}` +
        `\n      fails in ${w.themes.size} theme(s): ${[...w.themes].sort().join(', ')}`,
    );
  }
  // Decorative edges are printed, never gated — see the note on CONTROL_BOUNDARIES. Kept visible
  // so the numbers stay in the audit rather than being silently dropped from it.
  for (const [key, w] of [...decorationWorst].sort((a, b) => a[1].ratio - b[1].ratio).slice(0, 8)) {
    findings.push(
      `${w.theme} — ${key}: ${w.ratio.toFixed(2)}:1 (decoration, not gated) ` +
        `[${w.ink} vs ${w.ground}]`,
    );
  }

  // The variant half of the sweep. Same reporting shape — worst theme per rule — because a
  // variant that fails usually fails in several themes and one line each buries the finding.
  const variantWorst = new Map();
  for (const { name, decls } of themes) {
    const surface = makeResolver(layers, decls)('--gog-surface-color');
    for (const candidate of variantPairs) {
      const resolve = makeResolver(layers, new Map([...decls, ...candidate.variantEnv]));
      const plain = makeResolver(layers, new Map([...decls, ...candidate.baseEnv]));
      const label = resolve(candidate.colour);
      const wash = resolve(candidate.bg);
      if (label === null || wash === null) continue;
      // A modifier that changes nothing this rule paints is a size class, or a state that only
      // moves a shadow. The unmodified pair is already measured by the sweep above.
      const plainLabel = plain(candidate.colour);
      const plainWash = plain(candidate.bg);
      if (
        !candidate.isRest &&
        plainLabel &&
        plainWash &&
        toHex(plainLabel) === toHex(label) &&
        toHex(plainWash) === toHex(wash)
      )
        continue;
      const restBg = candidate.restBg ? resolve(candidate.restBg) : null;
      const under = restBg && restBg.a === 1 ? restBg : surface;
      const ground = wash.a === 1 ? wash : over(wash, under);
      const text = label.a === 1 ? label : over(label, ground);
      const ratio = contrast(text, ground);
      pairsChecked++;
      const threshold = thresholdFor(candidate.selector);
      if (ratio >= threshold) continue;
      const key = `${candidate.file} ${candidate.selector}`;
      const worst = variantWorst.get(key);
      if (!worst || ratio < worst.ratio)
        variantWorst.set(key, {
          ratio,
          threshold,
          theme: name,
          text: toHex(text),
          ground: toHex(ground),
          candidate,
        });
    }
  }
  for (const [key, w] of [...variantWorst].sort((a, b) => a[1].ratio - b[1].ratio)) {
    const line =
      `${w.theme} — ${key}: ${w.ratio.toFixed(2)}:1 (need ${w.threshold}:1) ` +
      `[${w.text} vs ${w.ground}]
      ${w.candidate.colour} on ${w.candidate.bg}`;
    if (appliesWhenDisabled(w.candidate.selector)) findings.push(`${line}  (disabled, not gated)`);
    else failures.push(`[contrast] ${line}`);
  }

  if (findings.length > 0) {
    console.log(`${findings.length} informational finding(s), not gated (see script header):\n`);
    for (const f of findings) console.log(`  ${f}`);
    console.log();
  }

  if (failures.length > 0) {
    console.error('Contrast check FAILED\n');
    for (const f of failures) console.error(`  ${f}`);
    console.error(
      `\n${failures.length} problem(s) across ${themes.length} theme(s), ${pairsChecked} pair(s) checked. ` +
        "See docs/themes.md, iteration 2, and this script's header for what each pair means.",
    );
    process.exit(1);
  }

  console.log(
    `Contrast check passed — ${themes.length} theme(s), ${pairsChecked} pair(s) checked, all at or above their WCAG threshold.`,
  );
}

main();
