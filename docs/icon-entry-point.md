# Built-in icons from a lazy entry point

**Target: the open minor after 21.20.0, on the `primeng-migration` branch** (`docs/primeng-migration.md`,
item 0.3 and decision D2). The owner chose the shape on 2026-12-10: a lazily-loaded entry point.

## The problem, measured

`gog-icon` resolves a name against `ICON_DEFS`, which lived in `@guildofgleks/ui/shared` and held
all 136 glyphs. `shared` is imported by every component, so any app that renders one icon — or
any component that renders one internally — carried all of them in its initial bundle:

| Measured on the 21.21.0 working tree, `dist/gleks/ui/fesm2022` | raw    | gzip   |
| -------------------------------------------------------------- | ------ | ------ |
| `guildofgleks-ui-shared.mjs`, whole                            | 204 KB | 40 KB  |
| `ICON_DEFS` inside it (136 glyphs)                             | 51 KB  | 7.2 KB |

A consumer's seven-page app needed about 15 of them and raised its initial budget from 500 to
650 KB to make room (review of 2026-12-08).

## The shape

Two sets, split by who asks for the glyph:

- **The core set stays eager**, in `shared` as `CORE_ICON_DEFS`: every glyph a library component
  renders by itself — chevrons, close, check, the four statuses, sort arrows, the password eye,
  and so on. These must draw on the first render with no request, or every select would open with
  a missing chevron. `npm run check:icon-core` keeps the set honest: any built-in name written as a
  string literal in the library's source must be in it. It reads literals, so it over-includes a
  name that only looks like an icon (`'users'`), which costs a glyph and never a missing one.
- **Every other glyph moves to `@guildofgleks/ui/icons`**, a new public entry point whose
  `ICON_DEFS` is the full, ordered 136. `gog-icon` imports it with a dynamic `import()` the first
  time it is asked for a built-in that is neither registered nor core, once per page, so an app's
  bundler gives it a chunk of its own. An app that never names a catalogue glyph never downloads it.

What stays the same, because the 21 line is semver: `ICON_DEFS` is still exported from
`@guildofgleks/ui/icon` and the root (re-exported from `/icons`, so it costs nothing unless
imported); `name="cart"` strings still work; `provideGogIcons` still overrides any built-in.

### Server rendering and hydration

- **The server waits for the chunk** through `PendingTasks`, so a prerendered or server-rendered
  page carries the `<svg>` in its HTML.
- **Hydration keeps the server's glyph.** On the client the chunk has not arrived when the
  component hydrates; rendering nothing would both mismatch the server's DOM and blink the icon.
  So a `gog-icon` that finds a server-rendered `<svg>` in its own host at construction uses that
  markup until the chunk lands, and the DOM never changes. The markup came from this component on
  the server; it is trusted exactly as far as the page itself is.
- **Without SSR**, a catalogue glyph appears one chunk request after the first render. That is the
  trade the decision accepted; an app that wants it immediately imports `ICON_DEFS` from
  `@guildofgleks/ui/icons` eagerly and passes it to `provideGogIcons(ICON_DEFS)`.

### Unknown names

The dev-mode "No icon named …" warning waits for the chunk: a name is unknown only once the whole
catalogue has been looked through.

## Checks touched

- `check:icon-core` (new, CI step) — above.
- `check:geometry`'s icon half (`check-icon-geometry.mjs`) reads the glyphs from both files.
- `check:install` — a new entry point needs a `SMOKE` page; it must show a catalogue glyph in the
  prerendered HTML, a lazy chunk for `/icons`, and no hydration error.

## Status

| Step                                                        | State |
| ----------------------------------------------------------- | ----- |
| Split the glyphs; `/icons` entry point; `gog-icon` loads it | done  |
| Specs: core sync, catalogue async, `whenStable` waits       | done  |
| `check:icon-core`, geometry script, `check:install` page    | done  |
| AGENTS/README/CHANGELOG; lab list                           | done  |

## As it went (2026-12-10)

- **The core set came out at 27, not the 39 a plain literal scan found.** Twelve were words that
  only looked like glyph names — `role="grid"`, `role="menu"`, `aria-autocomplete="list"`,
  `type="file"`, `dataset['key']`, `viewChild('image')`, a JSDoc example's `more-vertical`.
  `check:icon-core` skips comments and those contexts, and fails both ways (a glyph a component
  writes outside the set, a glyph in the set nobody writes).
- **Measured**: `guildofgleks-ui-shared.mjs` 204 → 163 KB raw, 40.4 → 34.0 KB gzip; the catalogue
  chunk 41 KB raw, 5.5 KB transfer. `check:install`'s app: initial transfer 107.68 kB, against
  111.56 kB on the run recorded in `docs/input-mask.md`.
- **Hydration could not be unit-tested**: `createComponent` with a pre-filled host clears it (the
  flag that preserves it is internal), so the reuse of the server's `<svg>` is proven by
  `check:install` instead — the `/icons` page prerenders the glyph and hydrates with no console
  error in Chrome.
- **`check:install` had a latent blind spot**, found because this was its eighth page: without
  `--verbose` the CLI lists only the 15 largest lazy chunks, so a small page past the fifteenth
  read as "no lazy chunk". It builds with `--verbose` now, and gained `notInitial` for code a page
  reaches through a dynamic import from initial code, which no chunk weight can see. **It passed
  on 2026-12-10**; it must run again at the end of the release if anything else changes the
  package's shape.
