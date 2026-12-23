# Backlog

**Everything known to be worth doing and not yet done.** One file, so there is one place to look.

The project's rule for what comes off the list first: **fixes and polish of what already ships, before anything new.** A defect is
something a consumer is hitting today; an unbuilt component is only an absence. Nothing here is scheduled: the order is decided per
session.

**Delete an entry when it is done**; do not strike it through. This file had grown to 1187 lines, most of them closed, until
2026-12-23. The closed entries, which older documents and code comments cite, are in git: `git show 5b5eb50c:docs/backlog.md`. What they
taught is in `docs/lessons.md`.

---

## Defects

- **`gog-chart` with `loading` and no data yet has no height** (found in the lab, 2026-12-23, in 21.23.0). Its placeholder is a
  `gog-skeleton` with `height="100%"`, an inline style that wins over the `height: var(--gog-chart-height)` of
  `.gog-chart__placeholder`, so it measures 0px and the page jumps when the values come. Probably `height="var(--gog-chart-height)"`
  in `chart.component.html`, and a check in a browser, since jsdom has no layout. **The lab's Chart page leaves the placeholder out**: when
  this is released, put it back in the _Loading_ example and in the `loading` row.

The other two wait for the same thing: NVDA, JAWS and VoiceOver, each on its own platform. Orca hears neither problem (the owner, 2026-10-04).

- **With no checkbox column, toggling a focused row of `gog-table` may be silent to a screen reader.** The state is readable: a selected
  row starts with a visually hidden "Selected", and has `aria-selected`. The change is spoken only if the screen reader honours
  `aria-selected` on a row. If one does not, the answer is a polite live region.
- **`gog-alert` may be read twice, going down the page**: the message, then the hidden copy that announced it. Emptying the copy after a few
  seconds is the obvious fix, and it could silence an error where a screen reader takes the text late; VoiceOver's timing is the one to
  check. Hearing a message twice is the lesser harm, so it stays until it is measured.

## Gaps — capability the library does not have

- **Row groups of `gog-table` cannot be collapsed.** `README.md` says so. Nobody has asked.
- **A PDF viewer, a spreadsheet viewer and a text editor** (the owner's wish of 2026-12-23, planned for 21.24.0, in this order). The
  engines are other people's and the rest is ours: toolbar, themes, keyboard, labels. Each in an entry point of its own, with its engine
  as an optional peer dependency, so only an app that uses one installs it. Each needs a written plan first.
  1. **PDF** on `pdfjs-dist` (Apache 2.0): pages, zoom, search, text that can be selected.
  2. **Spreadsheets, to read and not to edit**: sheets and cells. The parser is still to be chosen; SheetJS left npm, and the
     version there is an old one.
  3. **A text editor** on ProseMirror or Tiptap (MIT); CKEditor is GPL or paid, so it cannot be ours. The largest of the three.
- **Ideas for components** are in `docs/component-proposals.md`.

## Rough edges

- **`ui-showcase` scrolls with the browser's own scrollbars** in 32 of its files. The library's components use `gog-scroll`, and
  `check:native-scroll` holds them to it; the showcase is not checked.
- **The lab's theme generator opens two dialogs for one press.** Its page has a `<gog-dynamic-dialog />` of its own beside the one in the
  app's root, and both draw what `DialogService` opens. Removing the page's own is probably the whole fix.
- **The lab's initial bundle is mostly the library**: about 1000 kB on 2026-10-05, 474 kB of it `@guildofgleks/ui`, against a warning at
  1.1 MB and an error at 1.3 MB. Not measured since every component got an entry point of its own; the lab may now have a cheap saving.
- **`check:contrast` has no general rule for two colours that touch.** The progress bar's pair is entered by hand. Telling a boundary
  that carries information from a deliberately faint wash is a judgement; write the rule when a second component needs it.

## Never checked

Neither jsdom nor a desktop browser can stand in for these:

- a real phone: the long press that opens `gog-context-menu` (500 ms; the order Android raises its own `contextmenu` in, and iOS's
  callout), the touch gestures of `gog-gantt`, `gog-scheduler`, `gog-carousel` and `gog-image-viewer`;
- NVDA, JAWS and VoiceOver, for anything;
- Safari itself (WebKit through Playwright was run for 21.21.0), and Firefox below 121.

## For 22.0.0

- Remove what is deprecated: 93 `@deprecated` tags on 2026-12-23, the class names without `Gog` and the size `slg` among them.
- `gog-radio-group` as a generic component, as the other collection controls are. It changes types, which a minor may not.

## What is not here

- **The lab's deferred work** is in `docs/lab-after-publish.md`, by the release that unblocks it.
- **Planned work that has a design** has its own document. A plan is a decision already taken.
- **Deferred by the owner**: five theme slots of `docs/themes.md` iteration 4 (2026-09-13), and `gog-listbox` (2026-12-17). Do not start
  them without asking.
