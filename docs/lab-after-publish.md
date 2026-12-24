# `gleks-ui-lab` — what to update after each publish

`gleks-ui-lab` resolves `@guildofgleks/ui` from the **published npm package**, on purpose: its
examples have to reflect what a consumer can install today, not an unreleased local build. That
rule (see `gleks-ui-library.instructions.md` step 7) means lab edits are always _deferred_ —
work lands in the library first, and the lab catches up only once the version carrying it is
actually on npm.

This file is that backlog, and the rule that feeds it is in
`.github/instructions/agent-workflow.instructions.md`: a library change touches the library and
`ui-showcase`, and everything the lab will need lands here instead.

**It is a live checklist, not an archive. Delete each entry the moment it is actually done in
the lab** — do not tick it, strike it through, or move it to a "done" section. An entry that
outlives the work sends the next reader to re-verify something already correct, and a file that
does that twice stops being trusted. What is left in here is exactly the lab's outstanding
debt, and it should reach zero after each release is documented; when a whole section empties,
delete the section too.

---

## 21.23.2

- **The icon gallery example stops importing `ICON_DEFS`** (`examples/icon/icon-gallery/example.ts`), or the catalogue stays in the site's
  first load: take the names from a list typed as `GogBuiltinIconName[]`. Then measure the initial bundle again; it was 763 kB, 39 of
  them the catalogue.
- **`icon-doc-page`**: `gog-icon` loads its own copy of the glyphs, not `@guildofgleks/ui/icons`. That entry point is only for `ICON_DEFS`.
- **`public/docs/theming.md`, _No preset downloads a font_**: `slate`, `one-dark`, `one-light` and `ledger` have a face of their own, and the
  way to set another. Look at the site's own headings and code in those four.
- `npm run generate:theme-starter`: the letter spacing of four components is derived now.

## 21.24.0

- **A PDF viewer page**: the command, the three `assets` lines, a live demo with a file of the site's own. The site needs `pdfjs-dist` and the assets too, and its
  server has to send `.mjs` as `text/javascript`: look at the deployed worker, not only at the local one.
- On it: `src` from an `HttpClient` `Blob`, the password, `gogError`, `find()`, Ctrl+F, the CSP line for JPEG 2000, and what it does not do (printing, thumbnails).
- The lists of entry points outside the root (Installation, the FAQ, the comparison page's counts), the token reference, the labels in Global Config, the sitemap.

---

## Checking your work

`npm run check:app-contrast` — WCAG AA for both apps' **own** chrome, in all 12 themes. The lab
half resolves against the palettes of the _installed_ package, which is what the site renders
with; the showcase half against the workspace, which is why it catches a palette problem one
release earlier. `check:contrast` covers neither: it measures the library. Added 2026-09-03, when
it found the lab's sidebar hover label and two `code` chips under AA.

`npm run build:lab` (the wrapper — the raw `ng build gleks-ui-lab` never exits; see
`running-commands.instructions.md`). After a publish, `npm install` at the repo root first, so
`node_modules/@guildofgleks/ui` is the new version rather than a stale one or a leftover local
build.
