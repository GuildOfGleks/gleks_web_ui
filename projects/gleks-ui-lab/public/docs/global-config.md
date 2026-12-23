# Global Configuration

Some inputs are things a whole app decides once — a house style for how long a scrollbar stays
visible, whether every form field shows its clear button, which locale date pickers use — rather
than something to repeat on every instance.

`provideGogConfig(...)` is the one place to set them. There is no separate injection token per
component per setting.

```ts
import { bootstrapApplication } from '@angular/platform-browser';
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

## Precedence

For every configurable input the rule is the same, in this order:

1. the **instance's own input**, when it is set;
2. the value from **`GOG_CONFIG`**;
3. the **component's built-in default**.

So a global `control.size: 'sm'` makes every form control small, and a single
`<gog-select size="lg">` is still large. Nothing you set here takes a choice away from a call
site.

`control.size` does not reach `gog-table`, `gog-accordion` or `gog-paginator`: their defaults are not a
form control's. Each has a `size` of its own here <span class="since" title="Added in 21.21.0">21.21.0</span>.
`'slg'` is deprecated everywhere; use `'lg'`.

## It merges down the injector tree

A nested `provideGogConfig(...)` — in a route's or a component's `providers` — **layers onto the
parent's config** rather than replacing it. Merging is one level deep, per component key, with the
nearest provider winning field by field.

```ts
// app.config.ts
provideGogConfig({
  button: { debounce: 500 },
  tooltip: { position: 'top', showDelay: 300 },
});

// a route's providers — button.debounce still applies inside this route,
// and tooltip.position stays 'top'. Only showDelay changes.
provideGogConfig({ tooltip: { showDelay: 0 } });
```

> **Changed in 21.3.0.** Before this, a nested call silently dropped every key it did not restate —
> a route setting only `{ tooltip: … }` lost the app-wide `button.debounce` with no error anywhere.
> If you were working around that by repeating the whole config at each level, those repeats are
> now redundant but harmless.

To drop an inherited value rather than change it, set it back to the component's own default
explicitly.

## What you can configure

| Key                                                                     | Fields                                                                                                                                                                                                    | Applies to                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `control`                                                               | `size`, `errorDisplay`, `clearable`                                                                                                                                                                       | Not every field applies to every control. `size`: button, input field, textarea, select, multiselect, checkbox, radio group, button toggle group, datepicker. `errorDisplay`: input field, textarea, select, multiselect, autocomplete, radio group, slider, datepicker (not button or checkbox). `clearable`: input field, textarea, select, multiselect, autocomplete, datepicker. Deliberately **not** table, accordion or paginator, whose `size` means row density and whose defaults differ, nor spinner, skeleton, tag, chip or toggle. |
| `dropdown`                                                              | `appendToBody`, `direction`, `filter`, `filterPosition`, `virtualize` <span class="since" title="Added in 21.13.0">21.13.0</span>                                                                         | `gog-select` and `gog-multiselect`. `gog-datepicker` and `gog-autocomplete` also honour `appendToBody` and `direction` for their panels, but not `filter`/`filterPosition` (neither has a separate search box). `virtualize` reaches the three dropdowns — select, multiselect and autocomplete — and not `gog-table`, whose own `virtualize` has no app-wide key.                                                                                                                                                                             |
| `floatLabel`                                                            | `variant`, `showPlaceholder`                                                                                                                                                                              | The field controls: input field, textarea, select, multiselect, autocomplete and datepicker.                                                                                                                                                                                                                                                                                                                                                                                                                                                   |
| `datepicker`                                                            | `locale`, `firstDayOfWeek`, `format`, `timeZone` <span class="since" title="Added in 21.20.0">21.20.0</span>                                                                                              | `gog-datepicker` and `gog-calendar`. The calendar resolves these itself — it does not need them passed down from a datepicker. `gog-scheduler` and `gog-gantt` read all but `format`, and `gog-timeline` reads `locale` and `timeZone`.                                                                                                                                                                                                                                                                                                        |
| `scheduler` <span class="since" title="Added in 21.20.0">21.20.0</span> | `monthEventLimit`, `moreEventsAction`, `readonly`                                                                                                                                                         | `gog-scheduler`. It is read-only by default; `readonly: false` makes every scheduler editable.                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `autocomplete`                                                          | `searchDebounce`, `minLength`, `openOnFocus` <span class="since" title="Added in 21.3.1">21.3.1</span>, `showDropdownButton` <span class="since" title="Added in 21.21.0">21.21.0</span>                  | `gog-autocomplete`. `openOnFocus` is on by default, `showDropdownButton` is off.                                                                                                                                                                                                                                                                                                                                                                                                                                                               |
| `tooltip`                                                               | `position`, `showDelay`, `hideDelay`                                                                                                                                                                      | The `gogTooltip` directive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `scroll`                                                                | `autoHide`, `hideDelay`, `size`, `overscrollBehavior`, `showTrack` <span class="since" title="Added in 21.3.1">21.3.1</span>, `horizontalWheel` <span class="since" title="Added in 21.9.0">21.9.0</span> | `gog-scroll`, and every component that uses one internally.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                    |
| `spinner` <span class="since" title="Added in 21.9.0">21.9.0</span>     | `component`, `variant`                                                                                                                                                                                    | Every spinner the library draws: `gog-spinner`, `gog-spinner-overlay`, the one `gog-button` shows while `loading`, `gog-autocomplete`'s while it searches, and the one `gog-table` puts in place of its rows. The last three have **no spinner input of their own**, which is the reason the key exists. `component` takes your own component and renders it inside the library's size wrapper — see below. The overlay honoured neither key until 21.10.0.                                                                                    |
| `button`                                                                | `debounce`                                                                                                                                                                                                | `gog-button`, and the `[gogButton]` directive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                 |
| `ripple` <span class="since" title="Added in 21.6.1">21.6.1</span>      | `enabled`                                                                                                                                                                                                 | The press ripple on `gog-button`, `[gogButton]`, `gog-button-toggle-group`, `gog-chip`, `gog-tabs`, `gog-accordion`, `gogCollapsibleTrigger`, `gogMenuItem` and the `gog-select`/`gog-multiselect`/`gog-autocomplete` options — nine surfaces at once. **Off by default**, so 21.6.1 changed the look of nothing. Each of those takes a `ripple` input that wins over this in both directions. Not the `gogRipple` directive: writing that attribute is already the per-element decision.                                                      |
| `inputfield` <span class="since" title="Added in 21.3.1">21.3.1</span>  | `showSpinButtons`                                                                                                                                                                                         | `gog-inputfield`. Whether a `type="number"` field shows the library's own spin buttons instead of the browser's. On by default.                                                                                                                                                                                                                                                                                                                                                                                                                |
| `textarea` <span class="since" title="Added in 21.3.1">21.3.1</span>    | `resize`                                                                                                                                                                                                  | `gog-textarea`. Which direction(s) the drag handle resizes in — the native CSS `resize` value space. `'vertical'` by default.                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `paginator` <span class="since" title="Added in 21.4.0">21.4.0</span>   | `size` <span class="since" title="Added in 21.21.0">21.21.0</span>, `showPageSizeSelect`, `pageSizeOptions`                                                                                               | `gog-paginator`, and through it `gog-table`'s built-in pagination. The rows-per-page select is **off** by default; the options default to `[10, 20, 30, 40, 50]`.                                                                                                                                                                                                                                                                                                                                                                              |
| `table` <span class="since" title="Added in 21.21.0">21.21.0</span>     | `size`                                                                                                                                                                                                    | `gog-table`'s row density. `'lg'` by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| `accordion` <span class="since" title="Added in 21.21.0">21.21.0</span> | `size`                                                                                                                                                                                                    | `gog-accordion`. `'lg'` by default.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                            |
| `number` <span class="since" title="Added in 21.21.0">21.21.0</span>    | `locale`                                                                                                                                                                                                  | `gog-numberfield`: which separators and currency format it writes, and `gog-chart`'s numbers <span class="since" title="Added in 21.23.0">21.23.0</span>. The page's own language by default.                                                                                                                                                                                                                                                                                                                                                  |
| `toast`                                                                 | `position`, `duration`                                                                                                                                                                                    | `ToastService`.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                |
| `labels` <span class="since" title="Added in 21.3.2">21.3.2</span>      | every fixed string the library renders — see below                                                                                                                                                        | Input field, textarea, select, multiselect, autocomplete, datepicker, calendar, scheduler, Gantt, chart, descriptions, paginator, table, `DialogService`, `ToastService`.                                                                                                                                                                                                                                                                                                                                                                      |
| `theme` <span class="since" title="Added in 21.3.2">21.3.2</span>       | `storageKey`, `defaultTheme`, `followSystem`, `lightTheme`, `darkTheme`, `attribute` <span class="since" title="Added in 21.21.0">21.21.0</span>                                                          | `ThemeService` — see below. Every field is off or neutral by default, so an app that configures nothing keeps the pre-21.3.2 behaviour.                                                                                                                                                                                                                                                                                                                                                                                                        |

## `labels` — translating the library

Every string a component renders that you never write markup for: a clear button's accessible
name, the paginator's page buttons, the calendar's "Today". They live here rather than as one
input per string for the reason this file exists at all — a Russian-language app relabels "Clear"
once, not on all 340 fields. Set only the ones your app shows: the rest stay in English.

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
    // A value goes into these words, so each is a function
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
    allDay: 'Ganztägig',
    moreEvents: (count) => `+${count} weitere`,
    eventCount: (count) => (count === 1 ? '1 Termin' : `${count} Termine`), // a day of the year
    noEvents: 'Keine Termine',
    loadingEvents: 'Termine werden geladen',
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
    notSpecified: 'Keine Angabe', // gog-descriptions' dash, and a missing value in gog-chart
    chartEmpty: 'Keine Daten', // gog-chart with nothing to draw
    // gog-gantt; `today`, `dayView`, `weekView` and `monthView` above are in its toolbar too
    ganttTask: 'Aufgabe',
    ganttZooms: 'Maßstab',
    quarterView: 'Quartal',
    fitView: 'Alles',
    quarter: (quarter) => `Q${quarter}`,
    expandAll: 'Alle öffnen',
    collapseAll: 'Alle schließen',
    ganttDays: 'Zeitplan',
    ganttList: 'Breite der Aufgabenliste',
    ganttProgress: (percent) => `${percent} % erledigt`,
    ganttNoDates: 'Ohne Termin',
    ganttWaitsFor: (tasks, type) =>
      ({
        FS: `wartet auf ${tasks}`,
        SS: `beginnt mit ${tasks}`,
        FF: `endet mit ${tasks}`,
        SF: `endet, wenn ${tasks} beginnt`,
      })[type],
    ganttFollowedBy: (tasks) => `danach ${tasks}`,
    loadingTasks: 'Aufgaben werden geladen',
    ganttActions: 'Aufgabe', // the rest only when it can be changed, with `moveEvent` and `resizeEvent`
    ganttChangeStart: 'Beginn ändern',
    ganttChangeProgress: 'Fortschritt ändern',
    ganttLink: 'Verknüpfen mit…',
    ganttUnlink: (task) => `Verknüpfung mit „${task}“ entfernen`,
    ganttLinkType: (type) =>
      ({
        FS: 'Ende zu Beginn',
        SS: 'Beginn zu Beginn',
        FF: 'Ende zu Ende',
        SF: 'Beginn zu Ende',
      })[type],
    ganttEditing: (task, change, value) => `„${task}“: ${value}`, // `change` says what is changing
    ganttEditHint: 'Pfeiltasten, mit Umschalt für mehr. Enter speichert, Escape bricht ab.',
    ganttStep: (change, more) =>
      change === 'progress' ? (more ? 'Mehr' : 'Weniger') : more ? 'Später' : 'Früher',
    ganttSave: 'Speichern',
    ganttSaving: 'Wird gespeichert',
    ganttSaved: (task) => `${task}: gespeichert`,
    ganttNotSaved: (task) => `${task}: nicht gespeichert`,
  },
});
```

Five of those — `rowsPerPage`, `total`, `tablePagination`, `selectRow`, `selectAllRows` — arrived
with the table's selection and the paginator's size select
<span class="since" title="Added in 21.4.0">21.4.0</span>. Two more are table strings
<span class="since" title="Added in 21.15.0">21.15.0</span>: `tableEmpty`, the one row an empty
table renders (`'No data'`; a table's own `emptyMessage` wins), and `tableRowSelected`, the visually
hidden text that starts a selected row when the checkbox column is off, so the selection reaches a
screen reader (`'Selected'`).

### `labels.page` takes a function, not a string

The paginator's per-page button names ("Go to page 4", "Page 4") interpolate the page number, so
this one field is a formatter:

```ts
provideGogConfig({
  labels: {
    page: (page, isCurrent) => (isCurrent ? `Seite ${page}` : `Zu Seite ${page} wechseln`),
  },
});
```

**Leave "current" out of the current page's name.** <span class="since" title="Added in 21.15.0">21.15.0</span>
The paginator marks that button with `aria-current="page"`, and a screen reader announces it on
its own — a name that also says "current" says it twice. Before 21.15.0 the default name was
"Page 4, current page", and the state existed only in that wording, so a translation that dropped
it dropped the state too. `isCurrent` is still passed, for a language that words the two cases
differently.

A field like this one is a function wherever a value goes into the words — `moreAvatars`, `moreEvents`,
`movingEvent` — and deliberately so: a template string with a `{0}`
placeholder would be a second, weaker formatting language to learn — one that also cannot express
languages where the number's position or the grammar around it depends on its value.

### What is _not_ in `labels`

Strings that describe **one** control rather than library chrome: `gog-checkbox`'s `ariaLabel`,
`gog-button`'s `ariaLabel`, any field's `label` or `placeholder`. Those differ per instance by
definition and have no meaningful app-wide value.

Where a per-instance label input exists (`clearAriaLabel`, `todayLabel`, `selectAllLabel`, …) it
still wins for that one control — the usual instance → config → default order.

## `theme` — persistence and the OS setting

`ThemeService` reads its own key here. Everything is off or neutral by default: with nothing
configured it adopts whatever `data-theme` is already on `<html>`, else `'light'`, and persists
nothing.

```ts
provideGogConfig({
  theme: {
    storageKey: 'my-app-theme', // unset ⇒ nothing is persisted, the theme resets on reload
    defaultTheme: 'light', // applied when nothing else decides
    followSystem: true, // fall back to prefers-color-scheme, and keep following it
    lightTheme: 'one-light', // what toggleTheme() alternates between, and what
    darkTheme: 'one-dark', // followSystem maps the OS setting to
  },
});
```

`followSystem` keeps tracking the OS setting until the app calls `setTheme` or `toggleTheme` —
an explicit choice ends the following. It is off by default because switching it on changes which
theme an existing app opens in.

**If your app already uses `data-theme` for themes of its own**, set `attribute: 'data-gog-theme'`
<span class="since" title="Added in 21.21.0">21.21.0</span>. The service then reads and writes
that attribute and never touches `data-theme`. See
[Theming](/general/theming#when-data-theme-is-already-taken).

## Icons are configured separately

The icon registry is **not** part of `GOG_CONFIG`. `provideGogIcons(...)` is its own app-wide
provider, so don't look for an `icons` key here:

```ts
providers: [provideGogConfig({ control: { size: 'sm' } }), provideGogIcons({ logo: '<svg …>' })];
```

See the [Icon](/components/icon) page for the registry, how a registered name overrides a built-in
one, and the security rule for the SVG you pass in.

## What does _not_ belong here

Anything visual. Colors, radii, spacing and durations are **CSS custom properties** — see
[Theming](/general/theming). A consumer overriding `--gog-scroll-thumb-bg` at `:root` already
gets it everywhere, with no TypeScript involved.

`GogGlobalConfig` exists only for inputs a component reads in TypeScript, where a CSS token cannot
reach: a `setTimeout` duration, an RxJS throttle window, a locale string. If a value only ever ends
up as a bound style, it belongs in `theme.css`.

### The first exception — `ripple.enabled` <span class="since" title="Added in 21.6.1">21.6.1</span>

`ripple.enabled` is the first _visual_ default that lives here rather than in `theme.css`, and it
breaks the rule above on purpose. A token could hide the wash — `--gog-ripple-opacity: 0` — but the
element would still be created on every press, the pointer listeners would still be attached, and
the browser would still be handed an animation to run. That is a switch that looks off and costs
what being on costs.

A real "off" has to reach the TypeScript, so that a component with the ripple disabled attaches no
listeners and adds no class at all. Everything about how the ripple _looks_ is still a token: the
five `--gog-ripple-*` properties on the [Ripple](/components/ripple) page.

### The second — `spinner.component` <span class="since" title="Added in 21.9.0">21.9.0</span>

Every other key here is a value: a number, a string, an enum member. `spinner.component` is a
**component**, and it is the one place `GOG_CONFIG` carries markup.

It is here because of what it removes. A house loading indicator otherwise has to be passed into
every control that can show one — and cannot be passed into the ones that draw their own, which is
most of them. `gog-button` while `loading`, `gog-autocomplete` while it searches and `gog-table` in
place of its rows all render a spinner that no input of yours reaches. Set this once and all of
them are yours:

```ts
provideGogConfig({ spinner: { component: HouseLoaderComponent } });
```

Your component is rendered through `NgComponentOutlet` **inside the library's own size wrapper**,
so it keeps the sizing, the overlay behaviour, `role="status"` and the accessible name. Only the
visual is yours — which is also why this is not the same thing as `variant="custom"`, the
per-instance version that projects content into one spinner.

Precedence runs the library's usual way, with one wrinkle worth stating out loud: an instance's own
`variant` wins over both keys here, `component` wins over `variant`, and the built-in `runic` is the
fallback. So `<gog-spinner variant="ring">` is still a ring in an app that has set a component — a
default does not overrule something asked for explicitly.

That last rule used to have a catch, and it is worth knowing which version fixed it.
`gog-spinner-overlay` binds a `variant` of its own to the spinner it wraps, and until **21.10.0**
that input defaulted to `'runic'` rather than to nothing — so the spinner inside read it as an
instance asking for the built-in look, and correctly let it win. An app that set a house spinner
got it everywhere except on the one component reached for to cover a whole loading region. From
21.10.0 the overlay's `variant` is unset by default: ask for nothing and nothing is forwarded, so
this key reaches the overlay like any other spinner.
