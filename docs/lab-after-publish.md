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

## 21.21.0

- **`gog-scheduler`'s resources, closed time, timeline and year** (CHANGELOG 21.21.0, _Added_): the Scheduler page's API
  table gains `resources`, `resourceValue`, `resourceLabel`, `eventResource`, `workingHours`, `blocked`, `canPlace`,
  `timelineDays` and `hiddenDays`, and live examples of resources, closed time and the two views; its text no longer says
  there are no resource columns. The Global Config page gets five labels (`timelineView`, `yearView`, `eventCount`,
  `noResource`, `placeUnavailable`), and the token reference the new `--gog-scheduler-*` ones. **The page's own
  `Record<GogSchedulerView, …>`, if it has one, will not compile until it names both views.**
- **`gog-autocomplete` as a combo box** (CHANGELOG 21.21.0, _Added_): the Autocomplete page gets
  `showDropdownButton`, `gogAutocompleteFooter` and `dataKey`; the Select, Multiselect and Tree select pages
  `gogOpened` and `gogClosed`, the first two `dataKey` as well; the Global Config page
  `autocomplete.showDropdownButton` and `labels.showOptions`.
- **Five more icons, 141 in all**: the count on the Icon page.
- **Several days, `highlightedDates`, two labels** (CHANGELOG 21.21.0, _Added_): the Datepicker page gets
  `selectionMode="multiple"` with `[(dates)]` and `highlightedDates`; the Global Config page
  `labels.filterPlaceholder` and `labels.filterEmpty`.
- **`primeng-compat` and what came with it** (CHANGELOG 21.21.0, _Added_; `docs/primeng-compat.md`): the
  migration page gets the services; the Toast page `title`; the Dialog page `closeOnBackdrop`,
  `closeOnEscape`, `height` and `inputs`; the Confirmation page `dismiss()`. The lab installs `rxjs` already.
- **The PrimeNG migration** (CHANGELOG 21.21.0, _Added_; `docs/migrate-primeng.md`): a page for
  `ng g @guildofgleks/ui:migrate-primeng` — its options, the report, what stays by hand — linked from the
  comparison page and the getting-started page.
- **Five inputs the API tables may not list** (CHANGELOG 21.21.0, _Fixed_ — `AGENTS.md` lacked
  them, and the lab's tables were written from it): `name` and `autocomplete` on the Inputfield
  page, `name` on the Textarea page, `openCalendarLabel` on the Datepicker page,
  `gogSchedulerEventTypeOf` on the Scheduler page. Check each table against the installed `.d.ts`.
- **The Theming page's own `<gog-button routerLink>`** (`theming-page.html:12`, "theme generator"
  link) trips 21.21.0's new dev-mode warning and is the bug it describes — a second tab stop with no
  link semantics. Make it `<a gogButton variant="primary" routerLink="/general/theme-generator">`.
  The Button page should mention the warning beside its `[gogButton]` section (CHANGELOG 21.21.0,
  _Added_).
- **Icons load lazily** (CHANGELOG 21.21.0, _Changed_; `docs/icon-entry-point.md`): the Icon page
  says the 27/109 split, the `@guildofgleks/ui/icons` subpath, `provideGogIcons(ICON_DEFS)` for an
  eager set, and `whenStable()` in tests. The gallery example imports `ICON_DEFS` from the root,
  which keeps the lab's own Icon page eager — fine there, but say so in the example's comment.
  The FAQ and the comparison page's entry-point count gain `/icons`; re-measure this library's
  column, since the whole-library figure is unchanged but an icon-using app's initial one drops.
- **`GOG_CONFIG.theme.attribute`** (CHANGELOG 21.21.0, _Added_): the Theming page and the Global
  Config table gain the key and the "your app already uses `data-theme`" case;
  `theme-starter.css` must be regenerated (its selector groups now carry `data-gog-theme` too), and
  the theme generator's exported CSS should offer both selectors.
  Say on the same page that a subtree scoped with `data-gog-theme` reaches the overlays opened in
  it (CHANGELOG 21.21.0, _Fixed_). Wherever the lab explains where overlays render (FAQ, the
  Select/Menu/Popover pages), match README's rewritten _Overlays and the viewport_: always-`<body>`
  for menu, context menu, popover and tooltip; in place with `appendToBody` for the four dropdowns.
- **Dialogs and toasts follow `--gog-z-base`; new `--gog-dialog-z`** (CHANGELOG 21.21.0, _Changed_):
  the token reference gains the row, and wherever the lab lists the stacking ladder (Theming,
  the token reference's comments) it adds dialogs at `+1000` and toasts at `+9999`, plus the
  PrimeNG recipe (`--gog-z-base: 2000`) on the Theming page. Regenerate `theme-starter.css`.
- **`GOG_CONFIG.table.size`, `accordion.size`, `paginator.size`** (CHANGELOG 21.21.0, _Added_): rows
  in the Global Config table, the `size` rows on the Table, Accordion and Paginator pages ("via
  `GOG_CONFIG.…`"), and wherever the lab says `control.size` does not reach these three, say what
  does.
- **`primeng-dark`, a new preset** (CHANGELOG 21.21.0, _Added_): the Theming page's preset list
  and its theme switcher, the comparison page's preset count, the theme generator if it lists
  presets, `angular.json`'s lab styles (`node_modules/@guildofgleks/ui/styles/presets/`), and the
  binding recipe (`followSystem` + `lightTheme`/`darkTheme`, or `setTheme()` beside an app's
  own dark-class toggle) where the Theming page talks about PrimeNG.
- **`gog-checkbox` group mode** (CHANGELOG 21.21.0, _Added_; `docs/checkbox-group.md`): the
  Checkbox page's API table gains `value`, and a live example of several checkboxes on one
  array control (the showcase's Behaviour section has the shape).
- **`gog-drawer`** (CHANGELOG 21.21.0, _Added_; `docs/drawer.md`): a new page, with the sides, the footer and
  `[modal]="false"`. The Dialog page gains `gogDialogFooter` and `DialogConfig.side`. The site's own phone
  navigation is hand-written and could become one.
- **Plain strings and numbers as options** (CHANGELOG 21.21.0, _Added_): a short example on the Select page, and a line
  on the Multiselect, Autocomplete, Picklist, Button toggle and Radio group pages.
- **A "Coming from PrimeNG" page** (CHANGELOG 21.21.0, _Added_): render `PRIMENG.md` out of the installed package, as
  the releases page does with `CHANGELOG.md`, and link it from the comparison page and the FAQ.
- **`gog-accordion-panel` and `[(openId)]`** (CHANGELOG 21.21.0, _Added_; `docs/accordion-panels.md`):
  the Accordion page gains the panel's API table, the `openId` row and two live examples — sections
  with their own markup, and a stepwise form driven by `openId` (the showcase's Content and Behaviour
  sections have both). Any lab CSS or test selecting a row as `div.gog-accordion__item` must drop the
  tag (CHANGELOG 21.21.0, _Changed_).
- **`gog-table` takes `null` and `undefined`** in `value` and `filterFields` (CHANGELOG 21.21.0, _Fixed_): the
  two types in the Table page's API table.
- **`gog-table` column and row inputs** (CHANGELOG 21.21.0, _Added_; `docs/table-columns.md`): the
  Table page's API tables gain `striped`, `showHeader`, `rowClass`, `rowStyle`, the column's `align`
  and `cellClass`, with live examples (the showcase's Content section has all
  of them) and the global-class rule beside `rowClass`. Token reference: three new table tokens.
- **Resizable columns** (CHANGELOG 21.21.0, _Added_): `resizable`, `resizeMode`, `[(columnWidths)]`
  on the Table page with a live example that saves the widths; `labels.resizeColumn` on the Global
  Config page; two tokens. The page and the FAQ must stop saying columns cannot be resized.
- **Reorderable columns** (CHANGELOG 21.21.0, _Added_): `reorderable` and `[(columnOrder)]` on the
  Table page with a live example; one token. The page and the FAQ must stop saying the reader cannot
  reorder columns.
- **Expandable rows** (CHANGELOG 21.21.0, _Added_): `gogRowDetail`, `[(expandedRows)]`, `expandMode`
  and `rowExpandable` on the Table page with a live example; `labels.rowDetails` on the Global Config
  page; six tokens. The page and the FAQ must stop saying rows do not expand.
- **Nested rows** (CHANGELOG 21.21.0, _Added_; `docs/table-tree.md`): `rowChildren`, `treeColumn`,
  `[(expandedKeys)]`, `loadChildren`, `rowLeaf`, `selectionCascade`, `gogLoadError` and three methods on the
  Table page, with both showcase examples; two labels and two tokens. The page and the FAQ must stop saying
  there is no tree table.
- **Searching the rows** (CHANGELOG 21.21.0, _Added_): `filter`, `filterFields` and the column's
  `filterable` on the Table page with a live example.
- **Column filters** (CHANGELOG 21.21.0, _Added_): `showColumnFilters`, `[(columnFilters)]`, `filterMatch`,
  `setColumnFilter()` and `gogColumnFilter` on the Table page with the showcase's example;
  `labels.filterColumn` on the Global Config page.
- **`rowOf`** (CHANGELOG 21.21.0, _Added_): on the Table page, with a context menu as the example, and
  a link to it from the Context Menu page.
- **`gog-tree-select`** (CHANGELOG 21.21.0, _Added_): a new page beside the multiselect's, and its two tokens.
- **`gog-tree`** (CHANGELOG 21.21.0, _Added_): a new page, its tokens and `labels.treeSearch`. The comparison
  page's count grows.
- **Submenus, `gog-menubar`, `gog-split-button`** (CHANGELOG 21.21.0, _Added_): submenus on the Menu page,
  a page each for the other two, their tokens and two `GOG_CONFIG.labels` keys. The comparison page's count
  grows by two.
- **`gog-rating` `allowHalf`** and **`gog-file-upload`'s prompt** (CHANGELOG 21.21.0): the Rating page's API
  table and a demo; `labels.fileDropOne` in the Global Config table.
- **`size="slg"` is deprecated** (CHANGELOG 21.21.0): drop it from the demos' size rows and say so where the
  sizes are listed. `GOG_DEPRECATIONS` has a third kind, `'value'`.
- **`gog-carousel`, `gog-image-viewer`, `gog-video-player`** (CHANGELOG 21.21.0, _Added_): a page each, their
  tokens and the new `GOG_CONFIG.labels` keys. The comparison page's count grows by three. The lab needs photos
  and a short clip of its own; the showcase draws its photos and has `public/media/demo.webm`.
- **`gog-splitter`** (CHANGELOG 21.21.0, _Added_): a new page, its tokens and `labels.resizePane`. The
  comparison page's count grows.
- **`gog-nav-menu`** (CHANGELOG 21.21.0, _Added_): a new page and its tokens. The comparison page's count
  grows.
- **`gog-picklist`** (CHANGELOG 21.21.0, _Added_): a new page, its tokens and eleven `GOG_CONFIG.labels`
  keys. The comparison page's count grows.
- **`gog-otp`** (CHANGELOG 21.21.0, _Added_): a new page and three tokens. The comparison page's count
  grows.
- **`gog-numberfield`** (CHANGELOG 21.21.0, _Added_): a new page, a link to it from `type="number"` on
  the Inputfield page, and `GOG_CONFIG.number` in the Global Config table. The comparison page's count
  grows.
- **`gog-badge`** (CHANGELOG 21.21.0, _Added_): on the Badge page ahead of the directive, with when to
  use which and when a `gog-tag`; the `neutral` variant; 17 tokens. The comparison page's count grows.
- **`ConfirmService`** (CHANGELOG 21.21.0, _Added_): on the Dialog page as the first way to ask a
  question, ahead of `GogConfirmationDialogComponent`; `anchor`, for a question beside its button; the
  `confirm` label and eight tokens.
- **`gog-input-group`** (CHANGELOG 21.21.0, _Added_): a new page, its tokens, and a link from the
  Inputfield page, whose addons are for one field. The comparison page's component count grows by one.
- **Months and years** (CHANGELOG 21.21.0, _Added_): `precision` on the Datepicker page with a month
  and a year example, the title that opens the months, and five labels in the Global Config table.
- **Row groups** (CHANGELOG 21.21.0, _Added_): `groupBy`, `groupDisplay` and `gogRowGroup` on the
  Table page with both examples; one token. The page and the FAQ must stop saying rows do not group.
- **`table[gogTable]`** (CHANGELOG 21.21.0, _Added_): a section on the Table page with the directive's
  API table and the showcase's two examples, a list of names and values and a table with spans.
- **`ariaLabel` on `gog-inputfield` and `gog-textarea`** (CHANGELOG 21.21.0, _Added_): a row in both
  API tables. Any lab search field named only by its placeholder should take it.
- **`ToastConfig.group` / `dismissAll(group?)`** (CHANGELOG 21.21.0, _Added_): the Toast page's
  service table and a live example (the showcase's Behaviour section has one).
- **Breaking: the outlet is `<gog-dynamic-dialog />`** (CHANGELOG 21.21.0, _Changed_). **Do this
  first, in the same commit as the package bump** — the lab's own `app.html` and the theme
  generator's page both write `<gog-dialog />`, which from 21.21.0 is a closed declarative dialog,
  so every dialog in the site would stop appearing. Rename the tag and the import
  (`GogDynamicDialogComponent`), then the Dialog page's setup snippet (`dialog-doc-page.ts`, which
  still imports `DialogComponent` and says "Mount <gog-dialog />") and every prose mention of the
  outlet. Grep `gog-dialog\b` across the lab — the `.gog-dialog__*` classes and
  `--gog-dialog-*` tokens did not change.
- **`gog-dialog`, the declarative dialog** (CHANGELOG 21.21.0, _Added_;
  `docs/dialog-service-migration.md`): the Dialog page gains its API table and a live `[(open)]`
  example (the showcase's Behaviour section has one), and the page's opening paragraph — which says
  every dialog comes from `DialogService` — needs the second path.
- **`DialogConfig.injector` and `providers`** (CHANGELOG 21.21.0, _Added_;
  `docs/dialog-service-migration.md`): the Dialog page's config table gains both rows (and its
  `zIndex` row reads `--gog-dialog-z`), plus the lazy-route case — the showcase's Behaviour section
  has a live version. If the lab has a lazily-routed page that opens a dialog, check whether it
  worked around this.
- **Paginator, Popover, Menu, Select, Table, Inputfield and Textarea pages** (CHANGELOG 21.21.0, _Added_):
  `gogPaginate` and `goTo()`; `open($event)`; `gogDropdownValue`, also on the dropdown-templates page;
  the methods `focus`, `openPanel`, `closePanel`, `resetFilter`, `reset`, `scrollToTop`; `filter` as a model.
- **Component classes are `Gog*`** (CHANGELOG 21.21.0, _Changed_ and _Deprecated_): every
  `*Component` the lab imports or quotes moves to its `Gog` name — about 2270 occurrences in 476
  files, nearly all in the examples' TS tabs and the lab's own imports, so a word-bounded rename of
  the 46 names is the whole job (`ui-showcase` was done that way; the script's name list is in
  `docs/primeng-migration.md`, 1.1). The old names keep compiling until 22.0.0, so nothing breaks
  before it is done. Then: the API pages' "Import" lines, the FAQ and the getting-started snippets,
  and the deprecations surface (`GOG_DEPRECATIONS` is no longer empty — any page that says
  "nothing is deprecated" is now wrong).

---

## Checking your work

`npm run check:app-contrast` — WCAG AA for both apps' **own** chrome, in all 11 themes. The lab
half resolves against the palettes of the _installed_ package, which is what the site renders
with; the showcase half against the workspace, which is why it catches a palette problem one
release earlier. `check:contrast` covers neither: it measures the library. Added 2026-09-03, when
it found the lab's sidebar hover label and two `code` chips under AA.

`npm run build:lab` (the wrapper — the raw `ng build gleks-ui-lab` never exits; see
`running-commands.instructions.md`). After a publish, `npm install` at the repo root first, so
`node_modules/@guildofgleks/ui` is the new version rather than a stale one or a leftover local
build.
