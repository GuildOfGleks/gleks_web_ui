import { InjectionToken, Provider, Type, booleanAttribute, inject } from '@angular/core';

import {
  GogFloatLabelVariant,
  GogScrollOverscrollBehavior,
  GogScrollSize,
  GogSize,
  GogSpinnerVariant,
  GogTextareaResize,
  GogTooltipPosition,
} from './types';
// Type-only, so none of these pull a runtime dependency into this module — `config.ts` is
// imported by nearly every component and must stay free of import cycles.
import type { GogErrorDisplay } from './error-state';
import type { GogDropdownDirection } from './dropdown-position';
import type { GogDropdownFilterPosition } from './types';
import type { GogSchedulerMoreAction, GogSchedulerView, ToastPosition } from './types';

/**
 * App-wide defaults for the handful of component inputs where that actually makes sense —
 * timing/behavior knobs a whole app typically wants to set once (a house style for how long
 * scrollbars stay visible, how aggressively buttons debounce clicks), not visual ones.
 * Visual defaults (colors, radii, animation *durations expressed in CSS*) already have a
 * global mechanism: the `--gog-*` custom properties in `styles/theme.css`. This is only for
 * inputs that can't be a CSS token because a component reads them in TypeScript (a
 * `setTimeout` delay, an RxJS `timer` duration) — see `styling.instructions.md` and
 * `gleks-ui-library.instructions.md`'s "Global configuration" section for the line between
 * the two and for how to add a new field here when a component needs one.
 *
 * Every field is optional at every level: set only the ones you want to change from the
 * component's own built-in default. An instance's own input, when set, always wins over
 * this — this only fills in what the instance didn't specify itself.
 */
export interface GogGlobalConfig {
  /**
   * The loading indicator, app-wide.
   *
   * `component` is the one config key that carries markup rather than a value, and it is here
   * because of what it removes: a house spinner otherwise has to be passed into every control
   * that can show one, and cannot be passed into the ones that render their own. Set it once and
   * **every** spinner the library draws is yours — `gog-spinner`, `gog-spinner-overlay`, and the
   * ones inside `gog-button`, `gog-autocomplete` and `gog-table`'s loading states, which have no
   * input to reach. It is rendered through `NgComponentOutlet` inside the size wrapper, so it
   * keeps the sizing, the overlay behaviour, the `role="status"` and the accessible name; only
   * the visual is yours.
   *
   * Precedence is the library's usual one, with a wrinkle worth stating: an instance's own
   * `variant` wins over both keys here, `component` wins over `variant`, and the built-in
   * `runic` is the fallback. So `<gog-spinner variant="ring">` still gets a ring in an app that
   * has set a component — an instance asking for something specific is not overridden by a
   * default.
   *
   * Applies to: `gog-spinner`, `gog-spinner-overlay`, and the spinners inside `gog-button`,
   * `gog-autocomplete` and `gog-table`. Two of those were wrong until 21.10.0 and are worth the
   * warning: `gog-table` was never listed although it always honoured the key, and
   * `gog-spinner-overlay` was listed although it did not — it forwards its own `variant` down,
   * and that input defaulted to `'runic'`, which the spinner inside correctly read as an
   * instance overruling a default. Neither shows up in a grep for `globalConfig.spinner`,
   * because neither reads the config: they render a `gog-spinner` that does.
   */
  spinner?: {
    component?: Type<unknown>;
    variant?: GogSpinnerVariant;
  };

  scroll?: {
    autoHide?: boolean;
    hideDelay?: number;
    size?: GogScrollSize;
    overscrollBehavior?: GogScrollOverscrollBehavior;
    /**
     * Whether the overlay thumb/track ever renders. Scrolling itself is unaffected either way
     * — this is purely the visual affordance. Defaults to `true`.
     */
    showTrack?: boolean;
    /**
     * Turns a vertical wheel into horizontal scrolling on a `gog-scroll` that has nothing to
     * scroll vertically. Defaults to `false`; see the component's `horizontalWheel` input for
     * the conditions it applies under and why it never swallows a gesture at the content's end.
     */
    horizontalWheel?: boolean;
  };
  button?: {
    debounce?: number;
  };
  /**
   * Whether the library's own interactive surfaces show a press ripple: `gog-button`,
   * `[gogButton]`, `gog-button-toggle`, `gog-chip`, `gog-tabs`, `gog-accordion`,
   * `gog-collapsible`, `gog-menu` and the three dropdowns' options. **Off by default**, so the
   * effect is additive and nothing changes appearance until an app asks for it.
   *
   * This is the one visual default that is *not* expressible as a CSS token, which is why it is
   * here at all: `--gog-ripple-opacity: 0` would hide the wash but still pay for the DOM node,
   * the pointer listeners and the animation frames on every press. A real off has to reach the
   * TypeScript.
   *
   * Per-instance: every component listed above takes a `ripple` input that wins over this, so
   * `[ripple]="false"` opts one control out of an app-wide `true` (and `[ripple]="true"` opts one
   * in without switching the app over). The `[gogRipple]` directive on your **own** element is
   * not covered — writing the attribute is already the per-element decision, the same way
   * `[filter]="true"` on one `gog-select` is; `rippleDisabled` turns that one off.
   */
  ripple?: {
    enabled?: boolean;
  };
  tooltip?: {
    showDelay?: number;
    hideDelay?: number;
    position?: GogTooltipPosition;
  };
  /**
   * Applies to `gog-inputfield`, `gog-textarea`, `gog-select`, `gog-multiselect`,
   * `gog-autocomplete` and `gog-datepicker` — every field that can float a label. All six read
   * it through the same `GogFloatLabelState`, three of them via `GogDropdownBase`.
   */
  floatLabel?: {
    variant?: GogFloatLabelVariant;
    /**
     * Whether the field's own `placeholder` reappears once its label has floated out of
     * the way. Defaults to `false` — the placeholder stays hidden the whole time a float
     * label is active, since the resting label already occupies that space.
     */
    showPlaceholder?: boolean;
  };
  /**
   * Defaults for the interactive form controls — the two settings an app otherwise repeats on
   * literally every one of them: a compact app writes `size="sm"` everywhere, and a
   * Reactive-Forms app writes `errorDisplay="auto"` on every field.
   *
   * - `size` applies to `gog-button` and `[gogButton]`, `gog-button-toggle-group`,
   *   `gog-checkbox`, `gog-toggle`, `gog-radio-group`, `gog-inputfield`, `gog-textarea`,
   *   `gog-select`, `gog-multiselect`, `gog-autocomplete` and `gog-datepicker`. Deliberately
   *   **not** to `gog-table`, `gog-accordion` or `gog-paginator`, whose `size` means row/layout
   *   density and whose defaults differ — each has its own key (`table.size`, `accordion.size`,
   *   `paginator.size`) — nor to `gog-spinner`, `gog-skeleton`, `gog-tag` or
   *   `gog-chip` (sized to fit whatever they sit next to, not to a form's density).
   * - `errorDisplay` applies to every control that renders a validation message:
   *   `gog-inputfield`, `gog-textarea`, `gog-select`, `gog-multiselect`, `gog-autocomplete`,
   *   `gog-datepicker`, `gog-radio-group` and `gog-slider`.
   *
   * A component's own built-in default still applies when this is unset, so setting `size`
   * here does not flatten the different defaults those excluded components have.
   *
   * **When you add a reader, add it here — and note that "reader" is not the same as "names
   * the field".** These lists were wrong for four keys until 2026-09-02, always in the same
   * direction and for the same reason: `gog-select`, `gog-multiselect` and `gog-autocomplete`
   * resolve `size`/`errorDisplay`/`clearable`/`floatLabel` inside `GogDropdownBase`, and
   * `gog-datepicker` composes the same state classes directly, so none of the four contains the
   * `globalConfig.control?.…` expression that a grep for readers finds. Nor does the resolved
   * value always reach a template by name — `size` arrives as a computed class (`sizeClass`,
   * `panelSizeClass`) and `dropdown.direction` is consumed by placement code, so "is the
   * computed referenced in the component's HTML?" answers *no* for components that genuinely
   * honour the key. Trace the shared state classes, not just the components.
   */
  control?: {
    size?: GogSize;
    errorDisplay?: GogErrorDisplay;
    /**
     * Whether `gog-inputfield`, `gog-textarea`, `gog-select`, `gog-multiselect`,
     * `gog-autocomplete` and `gog-datepicker` offer a clear button — every control that
     * composes `GogClearableState`. The button only ever appears once the control actually has
     * something to clear, so switching this on app-wide adds no permanent chrome.
     *
     * Component defaults are `false`, except `gog-multiselect`, which had a clear button
     * before this input existed and keeps it.
     */
    clearable?: boolean;
  };
  /**
   * Applies per field rather than per component, which is why this is not one sentence:
   *
   * - `appendToBody` and `direction` reach `gog-select`, `gog-multiselect`,
   *   `gog-autocomplete` (all three through `GogDropdownBase`) and `gog-datepicker`, which
   *   resolves the same pair itself.
   * - `filter` and `filterPosition` reach `gog-select` and `gog-multiselect` only, through
   *   `GogFilterableDropdownBase`. `gog-autocomplete` has no panel search box — its own text
   *   field *is* the filter — so it has neither input, and setting these does nothing to it.
   */
  dropdown?: {
    /**
     * Whether the panel is rendered into `<body>` instead of inline. Worth setting app-wide
     * for a layout whose dropdowns generally live inside scrollable or overflow-clipped
     * containers, which is the case this exists for.
     */
    appendToBody?: boolean;
    direction?: GogDropdownDirection;
    /** Whether the panel shows a search box. Off by default. */
    filter?: boolean;
    /** Which end of the panel the search box sticks to. `'top'` by default. */
    filterPosition?: GogDropdownFilterPosition;
    /**
     * Whether the option list renders only the rows in view instead of all of them. Reaches
     * `gog-select`, `gog-multiselect` and `gog-autocomplete` — not `gog-table`, whose own
     * `virtualize` has no app-wide key. **Off by default**, and deliberately not switched on above
     * some row count: a windowed list and a plain one differ under `Ctrl+F`, under a screen
     * reader's "list all items", and under consumer CSS that targets `:last-child`, so a
     * data-dependent threshold would make behaviour depend on how much data happened to arrive.
     *
     * Worth setting app-wide for an app whose dropdowns are generally fed long lists; a per-field
     * `virtualize` still wins over it.
     */
    virtualize?: boolean;
  };
  /** `gog-numberfield` and `gog-chart`. */
  number?: {
    /** BCP 47 tag for the separators and the place of the currency. Unset, Angular's `LOCALE_ID`. */
    locale?: string;
  };
  /**
   * Applies to `gog-datepicker` and `gog-calendar`, and `locale`, `firstDayOfWeek` and `timeZone`
   * to `gog-scheduler` and `gog-gantt` as well, and `locale` and `timeZone` to `gog-timeline` — they
   * are the app's calendar, not one widget's. Every field here is something an app sets once rather
   * than per field — a locale and a date format repeated on every date input is exactly the
   * boilerplate this config exists to remove.
   */
  datepicker?: {
    /** BCP-47 tag driving month and weekday names. */
    locale?: string;
    /** 0 = Sunday … 6 = Saturday. Unset, it comes from the locale. */
    firstDayOfWeek?: number;
    /**
     * Display and parse pattern (`dd.MM.yyyy`, `yyyy-MM-dd`, …). A field with `precision="month"` or
     * `"year"` takes its order and separator and leaves the day out.
     */
    format?: string;
    /**
     * IANA zone (`'Europe/Berlin'`, `'UTC'`) the fields and the calendar read and write in. Unset,
     * the browser's own. Every `Date` in or out stays a real instant: the one picked is the moment
     * the chosen clock time means in this zone, and "today", `min` and `max` are read there too.
     */
    timeZone?: string;
  };
  /**
   * Applies to `gog-scheduler`. Each is something an app decides once for all its calendars: how
   * full a month cell gets, what "+N more" opens, and whether the calendars can be edited at all.
   */
  scheduler?: {
    /** Rows a month cell draws, "+N more" included when the day has more. Default `3`. */
    monthEventLimit?: number;
    /** What "+N more" opens: the day's events in a popover, or the day view. Default `'popover'`. */
    moreEventsAction?: GogSchedulerMoreAction;
    /**
     * `true` (the default) draws events and reports presses, nothing more. `false` adds a context
     * menu — right-click, or the ContextMenu key — to create, move, extend and delete events.
     */
    readonly?: boolean;
  };
  /**
   * Applies to `gog-paginator`, and through it to `gog-table`'s built-in pagination.
   *
   * The page-size select is the one piece of paginator chrome an app decides once — either its
   * tables offer the choice or they don't, and the option list is a house style. Both are still
   * overridable per instance, for the page whose table genuinely needs `5, 10, 20` while the rest
   * of the app uses `20, 50, 100`.
   */
  paginator?: {
    /**
     * The paginator's size, including the one `gog-table` renders for its own pagination.
     * `'sm'` by default. Its own key rather than `control.size`: a paginator sits under a table,
     * and its density follows the table's rather than a form's.
     */
    size?: GogSize;
    /** Whether the rows-per-page select renders at all. **Off by default.** */
    showPageSizeSelect?: boolean;
    /** The choices it offers. Defaults to `[10, 20, 30, 40, 50]`. */
    pageSizeOptions?: readonly number[];
  };
  /** Applies to `gog-table`. */
  table?: {
    /**
     * Row density: `'lg'` (the default), `'md'` compact, `'sm'` dense — set once by an app whose
     * tables are all dense, which is the usual case for a data-heavy one. Not `control.size`: a
     * table's `'lg'` default is not a form control's `'md'`. Its pagination follows
     * `paginator.size`, not this.
     */
    size?: GogSize;
  };
  /** Applies to `gog-accordion`. */
  accordion?: {
    /** Header and body density, `'lg'` by default. Its own key for the reason `table.size` is. */
    size?: GogSize;
  };
  /** Applies to `gog-autocomplete`. */
  autocomplete?: {
    /**
     * Milliseconds to wait after the last keystroke before `gogSearch` fires. A whole app
     * usually wants one answer here, tuned to its backend rather than to each field.
     */
    searchDebounce?: number;
    /** How many characters before the panel opens at all. */
    minLength?: number;
    /**
     * Whether focusing the field opens the panel immediately, showing the full option list.
     * Defaults to `true`.
     */
    openOnFocus?: boolean;
    /** Whether the field has a button that shows the whole list. Defaults to `false`. */
    showDropdownButton?: boolean;
  };
  /** Applies to `gog-inputfield`. */
  inputfield?: {
    /**
     * Whether a `type="number"` field shows the library's own spin buttons in place of the
     * browser's native ones. Defaults to `true`.
     */
    showSpinButtons?: boolean;
  };
  /** Applies to `gog-textarea`. */
  textarea?: {
    /**
     * Which direction(s) the field's own drag handle resizes it in — matches the native CSS
     * `resize` value space. Defaults to `'vertical'`.
     */
    resize?: GogTextareaResize;
  };
  toast?: {
    position?: ToastPosition;
    /** How long a non-sticky toast stays up, in ms. */
    duration?: number;
  };
  /**
   * Every fixed, user-visible string the library renders — button text and accessible names for
   * chrome the consumer never writes markup for.
   *
   * These are here rather than as one input per string because they are the definition of a
   * setting an app states once: a Russian-language app relabels "Clear" once, not on all 340
   * fields. Where a per-instance input already exists (`clearAriaLabel`, `todayLabel`, …) it
   * still wins for that one control — the usual instance → config → default order.
   *
   * Deliberately excludes anything that is *content* rather than chrome: `gog-checkbox`'s
   * `ariaLabel`, `gog-button`'s `ariaLabel`, a field's `label` or `placeholder`. Those differ
   * per instance by definition and have no meaningful app-wide value.
   */
  labels?: {
    /** Clear button on `gog-inputfield` / `gog-textarea`. */
    clear?: string;
    /**
     * Clear button on `gog-select` / `gog-multiselect` / `gog-autocomplete`, which clears a
     * selection rather than text.
     */
    clearSelection?: string;
    /** `gog-autocomplete`'s `showDropdownButton`. Default `'Show options'`. */
    showOptions?: string;
    /** Clear button on `gog-datepicker`. */
    clearDate?: string;
    /** `gog-multiselect`'s select-all / clear-all buttons — visible text, not just a label. */
    selectAll?: string;
    clearAll?: string;
    /** `gog-inputfield`'s number spin buttons. */
    increment?: string;
    decrement?: string;
    /** `gog-inputfield`'s password reveal toggle, in its two states. */
    showPassword?: string;
    hidePassword?: string;
    /** Close buttons on the two service-driven overlays. */
    closeDialog?: string;
    /** The button of a `maximizable` dialog, before the press and after it. */
    maximizeDialog?: string;
    restoreDialog?: string;
    /** `ConfirmService`'s confirming button, where the call names none; the other one is `cancel`. */
    confirm?: string;
    closeToast?: string;
    /**
     * `gog-alert`'s dismiss button. Separate from `closeToast` on purpose: a toast closes
     * something that was going to leave anyway, an alert dismisses a message that would have
     * stayed, and several languages use different verbs for the two.
     */
    closeAlert?: string;
    /** `gog-paginator`'s `<nav>` accessible name and its two step buttons. */
    pagination?: string;
    previousPage?: string;
    nextPage?: string;
    /**
     * `gog-paginator`'s per-page button names ("Go to page 4", and "Page 4" for the current one).
     *
     * A function rather than a string, and the only one in this block: these interpolate the
     * page number, and a template string with a `{0}` placeholder would be a second, weaker
     * formatting language to learn — one that also can't express languages where the number's
     * position or the surrounding grammar depends on its value. The default is
     * `` (page, isCurrent) => isCurrent ? `Page ${page}` : `Go to page ${page}` ``. The current
     * page's button also carries `aria-current="page"`, which a screen reader announces on its
     * own, so a translation should not say "current" again.
     */
    page?: (page: number, isCurrent: boolean) => string;
    /**
     * `gog-avatar-group`'s name for the `+N` avatar that stands for the ones it does not draw.
     * A function for the same reason as `page`: it interpolates a count. The default is
     * `` (count) => `${count} more` ``.
     */
    moreAvatars?: (count: number) => string;
    /** `gog-breadcrumbs`: the landmark's name, and the button that expands a collapsed trail. */
    breadcrumbs?: string;
    showBreadcrumbs?: string;
    /**
     * `gog-stepper`: the list's name, and the hidden words after a step's label that say what the
     * indicator shows ("Account, completed").
     */
    stepper?: string;
    stepCompleted?: string;
    stepError?: string;
    stepOptional?: string;
    /**
     * `gog-file-upload`: the zone's prompt ("Drop files here or" … "browse"), each file's remove
     * button, and what its live region says when files are added or refused. The last three take
     * formatters, like `page`, because they interpolate a name or a count.
     */
    fileDrop?: string;
    /** The same for a field that takes one file. Unset, `fileDrop`, then `'Drop a file here or'`. */
    fileDropOne?: string;
    fileBrowse?: string;
    fileRemove?: (name: string) => string;
    filesAdded?: (count: number) => string;
    fileRejected?: (name: string, reason: 'type' | 'size' | 'count') => string;
    /**
     * `gog-rating`: each star's name ("3 stars"), and the read-only picture's ("Rated 4.7 out of
     * 5", "Not rated"). Formatters, like `page`, because they interpolate a number.
     */
    ratingStar?: (value: number, max: number) => string;
    ratingValue?: (value: number | null, max: number) => string;
    /**
     * `gog-picklist`: the two lists' titles, its four moving buttons and two ordering ones, each
     * search box's name, and what its hidden status line says after a move and after a step up or
     * down. Defaults: `'Available'`, `'Selected'`, `'Add marked'`, `'Add all'`, `'Remove marked'`,
     * `'Remove all'`, `'Move up'`, `'Move down'`, "Search: Available", "Ann moved to: Selected" or
     * "3 moved to: Selected", "Ann, 2 of 5".
     */
    picklistSource?: string;
    picklistTarget?: string;
    picklistAdd?: string;
    picklistAddAll?: string;
    picklistRemove?: string;
    picklistRemoveAll?: string;
    picklistUp?: string;
    picklistDown?: string;
    picklistSearch?: (list: string) => string;
    picklistMoved?: (items: readonly string[], list: string) => string;
    picklistPosition?: (item: string, position: number, count: number) => string;
    /** The button `gog-menubar` folds into when its items do not fit. Default `'Menu'`. */
    menubarToggle?: string;
    /** `gog-split-button`'s button that opens the menu. Default `'More options'`. */
    splitButtonMenu?: string;
    /** `gog-splitter`'s handle, given the `ariaLabel` of the pane before it. Default `"Resize Files"`. */
    resizePane?: (pane: string) => string;
    /** `gog-carousel`'s arrows and dots, and the position it and `gog-image-viewer` read out. */
    previousSlide?: string;
    nextSlide?: string;
    /** The button that stops `gog-carousel`'s `autoplayInterval`, and starts it again. */
    pauseSlides?: string;
    playSlides?: string;
    /** Default `"Go to slide 3"`. */
    goToSlide?: (slide: number) => string;
    /** Default `"3 of 12"`. */
    slidePosition?: (slide: number, count: number) => string;
    /** `gog-image-viewer`: its name when it has no `ariaLabel`, its buttons, and a failed image. */
    imageViewer?: string;
    closeImageViewer?: string;
    previousImage?: string;
    nextImage?: string;
    zoomIn?: string;
    zoomOut?: string;
    imageError?: string;
    /** `gog-video-player`'s controls, and what it says when the video cannot be played. */
    videoPlay?: string;
    videoPause?: string;
    videoSeek?: string;
    /** The time line's value. Default `"1:05 of 4:20"`. */
    videoTime?: (time: string, duration: string) => string;
    videoMute?: string;
    videoUnmute?: string;
    videoVolume?: string;
    videoCaptions?: string;
    /** No captions. Default `'Off'`. */
    videoCaptionsOff?: string;
    videoSettings?: string;
    videoQuality?: string;
    videoSpeed?: string;
    videoFullscreen?: string;
    videoExitFullscreen?: string;
    videoError?: string;
    /** What a screen reader hears for a missing value in `gog-descriptions`, and what `gog-chart` writes for one. Default `'Not specified'`. */
    notSpecified?: string;
    /** `gog-chart` with no values to draw. Default `'No data'`. */
    chartEmpty?: string;
    /**
     * `gog-pdf-viewer`: its name when it has no `ariaLabel`, its toolbar and its messages. The page buttons are
     * `previousPage` and `nextPage`, and the zoom ones `zoomIn` and `zoomOut`. Defaults: `'PDF document'`, `'Page'`,
     * `"of 12"`, `"Page 3 of 12"`, `'Zoom'`, `'Fit width'`, `'Whole page'`, `'Download'`, `'Loading the document'`,
     * `'This document is protected with a password.'`, `'Password'`, `'This password is not right'`, `'Open'`,
     * `'The document could not be loaded.'` (it did not arrive), `'The document could not be opened.'`, and `'Go to a
     * place in the document'` for a link inside it.
     */
    pdfViewer?: string;
    pdfPage?: string;
    pdfPageCount?: (count: number) => string;
    pdfPagePosition?: (page: number, count: number) => string;
    pdfZoom?: string;
    pdfFitWidth?: string;
    pdfFitPage?: string;
    /** Its button that turns the pages by a quarter. Default `'Turn clockwise'`. */
    pdfTurn?: string;
    pdfDownload?: string;
    pdfLoading?: string;
    /**
     * Its search; with nothing found it says `filterEmpty`. Defaults: `'Search the document'`, `'Previous match'`, `'Next
     * match'`, `'Close the search'`, `"3 of 12"`, and for a scan `'This document has no text to search'`.
     */
    pdfSearch?: string;
    pdfPreviousMatch?: string;
    pdfNextMatch?: string;
    pdfCloseSearch?: string;
    pdfMatchPosition?: (position: number, count: number) => string;
    pdfNoText?: string;
    pdfLocked?: string;
    pdfPassword?: string;
    pdfWrongPassword?: string;
    pdfOpen?: string;
    pdfNetworkError?: string;
    pdfError?: string;
    pdfLink?: string;
    /** `gog-tree`'s search box, given the tree's `ariaLabel`. Default `"Search: Departments"`. */
    treeSearch?: (tree: string) => string;
    /** `gog-datepicker`'s button that opens the calendar panel. */
    openCalendar?: string;
    /**
     * `gog-panel`'s collapse toggle, used **only** when the panel has no `gogPanelHeader` to
     * borrow a name from. A panel with a heading names its toggle after that heading, which is
     * both more useful and per-instance by definition.
     */
    togglePanel?: string;
    /** `gog-paginator`'s rows-per-page select. */
    rowsPerPage?: string;
    /** `gog-table`: the row-count label, its paginator, and the selection checkboxes. */
    total?: string;
    tablePagination?: string;
    selectRow?: string;
    selectAllRows?: string;
    /**
     * `gog-table`: the visually hidden word a selected row carries when there is no checkbox
     * column to state it (`showSelectionColumn` off).
     */
    tableRowSelected?: string;
    /** `gog-table`'s button that opens a row's `gogRowDetail`. */
    rowDetails?: string;
    /** `gog-table`'s arrow that shows a row's nested rows. Default `'Nested rows'`. */
    tableRowChildren?: string;
    /** The hidden words before a nested row's text. Default `"Level 2"`. */
    tableRowLevel?: (level: number) => string;
    /** `gog-table`'s column resize handle; the column's own header follows it. */
    resizeColumn?: string;
    /** `gog-table`'s field under a column's title, for a screen reader; the column's header follows. */
    filterColumn?: string;
    /**
     * The placeholder of the search box inside `gog-select`, `gog-multiselect`, `gog-tree-select`,
     * `gog-tree` and `gog-picklist`. Default `'Search...'`; an instance's `filterPlaceholder` wins.
     */
    filterPlaceholder?: string;
    /**
     * What those, and `gog-autocomplete`, say when nothing matches. Default `'No matches'`; an
     * instance's `filterEmptyMessage` or `emptyMessage` wins.
     */
    filterEmpty?: string;
    /** `gog-table`'s message when there are no rows; an instance's `emptyMessage` wins. */
    tableEmpty?: string;
    /** `gog-calendar` navigation and shortcuts; `today` is also `gog-scheduler`'s Today button. */
    today?: string;
    thisMonth?: string;
    previousMonth?: string;
    nextMonth?: string;
    previousYear?: string;
    nextYear?: string;
    /** `gog-calendar`'s arrows over its years, which step a decade. */
    previousYears?: string;
    nextYears?: string;
    /** The footer's button in a calendar with `precision="year"`. */
    thisYear?: string;
    /** Follows the title's own text in its name: "December 2026, choose month". */
    chooseMonth?: string;
    chooseYear?: string;
    /** `gog-calendar`'s time section. */
    hours?: string;
    minutes?: string;
    seconds?: string;
    /**
     * `gog-scheduler`'s toolbar: the step buttons, named for the period they step by — formatters
     * taking the view, so a language can inflect the noun — the view switch's name and its four
     * options, the all-day row's heading (also an all-day event's time in the agenda), the "+N
     * more" button a full month cell ends with, and the agenda's line for a period with no events.
     * Defaults: `` (view) => `Previous ${view}` `` (`'Previous days'` for the agenda), the same
     * with `Next`, `'View'`, `'Month'`, `'Week'`, `'Day'`, `'Agenda'`, `'All day'`, `` (count) =>
     * `+${count} more` ``, `'No events'`.
     */
    previousPeriod?: (view: GogSchedulerView) => string;
    nextPeriod?: (view: GogSchedulerView) => string;
    schedulerViews?: string;
    monthView?: string;
    weekView?: string;
    dayView?: string;
    agendaView?: string;
    /** The two views `gog-scheduler` offers only when asked. Defaults: `'Timeline'`, `'Year'`. */
    timelineView?: string;
    yearView?: string;
    allDay?: string;
    moreEvents?: (count: number) => string;
    noEvents?: string;
    /** Read out with a day of `gog-scheduler`'s year that has events. Default `'3 events'`. */
    eventCount?: (count: number) => string;
    /** `gog-scheduler`'s column or row for events of no resource. Default `'Unassigned'`. */
    noResource?: string;
    /** `gog-scheduler`, when the place chosen for an event will not do. Default `'Not available here'`. */
    placeUnavailable?: string;
    /**
     * `gog-scheduler` when it is editable (`readonly` off): the context menu's name and items, the
     * status line while a new place is being chosen, and its cancel button. Defaults: `'Event
     * actions'`, `'New event'`, `'Move'`, `'Change end'`, `'Delete'`, `` (title) => `Moving
     * "${title}": choose a new start` ``, `` (title) => `Changing the end of "${title}": choose
     * where it ends` ``, `'Cancel'`.
     */
    eventActions?: string;
    newEvent?: string;
    moveEvent?: string;
    resizeEvent?: string;
    deleteEvent?: string;
    movingEvent?: (title: string) => string;
    resizingEvent?: (title: string) => string;
    /** Ends a keyboard move or resize in `gog-scheduler`, and says no to `ConfirmService`. */
    cancel?: string;
    /** `gog-scheduler`'s loading bar, while `loading` is on. Default `'Loading events'`. */
    loadingEvents?: string;
    /**
     * `gog-gantt`'s toolbar and header. It shares `today`, `dayView`, `weekView` and `monthView` with
     * the scheduler. Defaults: `'Quarter'`, `'All'`, `'Scale'`, `'Expand all'`, `'Collapse all'`,
     * `'Task'`, `` (quarter) => `Q${quarter}` ``.
     */
    quarterView?: string;
    fitView?: string;
    ganttZooms?: string;
    expandAll?: string;
    collapseAll?: string;
    ganttTask?: string;
    quarter?: (quarter: number) => string;
    /**
     * What `gog-gantt` reads out: the heading of the bars' column, the divider beside the list, a bar's
     * progress, a task with no dates (this one is drawn too), and the loading bar. Defaults:
     * `'Schedule'`, `'Task list width'`, `` (percent) => `${percent}% done` ``, `'No dates'`, `'Loading
     * tasks'`.
     */
    ganttDays?: string;
    ganttList?: string;
    ganttProgress?: (percent: number) => string;
    ganttNoDates?: string;
    /**
     * What `gog-gantt` adds to a task's name for its links: the tasks it waits for, by the kind of link,
     * and the ones after it. `tasks` is their titles as a list. Defaults: `'waits for …'` (`'FS'`),
     * `'starts with …'` (`'SS'`), `'finishes with …'` (`'FF'`), `'finishes once … starts'` (`'SF'`);
     * `'followed by …'`.
     */
    ganttWaitsFor?: (tasks: string, type: 'FS' | 'SS' | 'FF' | 'SF') => string;
    ganttFollowedBy?: (tasks: string) => string;
    /**
     * `gog-gantt` when it can be changed: its menu, beside `moveEvent`, `resizeEvent` and `cancel`, which it
     * shares with the scheduler. Defaults: `'Task actions'`, `'Change start'`, `'Change progress'`,
     * `'Link to…'`, `` (task) => `Remove the link to "${task}"` ``, and the four kinds of link, `'Finish to
     * start'` and so on.
     */
    ganttActions?: string;
    ganttChangeStart?: string;
    ganttChangeProgress?: string;
    ganttLink?: string;
    ganttUnlink?: (task: string) => string;
    ganttLinkType?: (type: 'FS' | 'SS' | 'FF' | 'SF') => string;
    /**
     * The line over `gog-gantt` while a change from the menu is under way: what is changing and what it has come to
     * (`value`: the days, or the percent; empty for a link), the keys, the names of the two step buttons,
     * and the one that saves. Defaults: `'Moving "…": …'` and the like, `'Arrow keys, with Shift for more.
     * Enter saves, Escape cancels.'`, `'Earlier'`/`'Later'` (`'Less'`/`'More'` for progress), `'Save'`.
     */
    ganttEditing?: (
      task: string,
      change: 'move' | 'start' | 'end' | 'progress' | 'link',
      value: string,
    ) => string;
    ganttEditHint?: string;
    ganttStep?: (change: 'move' | 'start' | 'end' | 'progress' | 'link', more: boolean) => string;
    ganttSave?: string;
    /**
     * Beside a bar until the server answers, and what is announced when it has. Defaults: `'Saving'`,
     * `` (task) => `${task}: saved` ``, `` (task) => `${task}: not saved, and put back` ``.
     */
    ganttSaving?: string;
    ganttSaved?: (task: string) => string;
    ganttNotSaved?: (task: string) => string;
    loadingTasks?: string;
  };
  /**
   * Applies to `ThemeService`. Every field is off/neutral by default, so an app that configures
   * nothing keeps the pre-21.3.2 behaviour: adopt whatever `data-theme` is already on `<html>`,
   * else `'light'`.
   */
  theme?: {
    /**
     * `localStorage` key the chosen theme is written to and read back from. Unset, nothing is
     * persisted and the theme resets on every load.
     */
    storageKey?: string | null;
    /** Theme applied when nothing else decides. `'light'` by default. */
    defaultTheme?: string;
    /**
     * Whether to fall back to the OS `prefers-color-scheme` setting — and to keep following it
     * until the app calls `setTheme`/`toggleTheme`. Off by default: switching this on changes
     * which theme an existing app opens in.
     */
    followSystem?: boolean;
    /** Theme names `toggleTheme()` alternates between, and `followSystem` maps the OS setting to. */
    lightTheme?: string;
    darkTheme?: string;
    /**
     * The attribute on `<html>` that `ThemeService` reads and writes. `'data-theme'` by default.
     *
     * `'data-gog-theme'` is for an app that already uses `data-theme` for its own themes: the
     * library's palettes answer to both attributes (`theme.css` and every preset declare each
     * selector twice), so the two can sit on `<html>` side by side — the app's `data-theme` left
     * alone, the library's theme in `data-gog-theme`. Overlays appended to `<body>` keep the
     * palette, which scoping a theme to `<app-root>` instead would not do. Set one attribute per
     * element: with both naming a library theme on the same element, the later block in the
     * stylesheet wins.
     */
    attribute?: GogThemeAttribute;
  };
}

/** The attributes the library's palettes are keyed on. See `GOG_CONFIG.theme.attribute`. */
export type GogThemeAttribute = 'data-theme' | 'data-gog-theme';

/**
 * Resolves to `{}` — every field falls through to its component's own hardcoded default —
 * until a `provideGogConfig(...)` call overrides it somewhere in the injector tree.
 */
export const GOG_CONFIG = new InjectionToken<GogGlobalConfig>('GOG_CONFIG', {
  providedIn: 'root',
  factory: () => ({}),
});

/**
 * Layers `override` onto `base`, one level deep: a component key present in both has its
 * fields merged (so `{ tooltip: { showDelay } }` keeps the parent's `tooltip.position`), and a
 * key present in only one is taken as-is.
 *
 * Deliberately not a deep merge — `GogGlobalConfig` is exactly two levels by design, and a
 * recursive merge would start doing surprising things to any future field whose value is
 * itself an object the consumer means to replace wholesale.
 */
function mergeGogConfig(base: GogGlobalConfig, override: GogGlobalConfig): GogGlobalConfig {
  const merged: Record<string, unknown> = { ...base };

  for (const [key, overrideValue] of Object.entries(override)) {
    const baseValue = (base as Record<string, unknown>)[key];
    merged[key] =
      isPlainObject(baseValue) && isPlainObject(overrideValue)
        ? { ...baseValue, ...overrideValue }
        : overrideValue;
  }

  return merged as GogGlobalConfig;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Sets app-wide (or subtree-wide, if placed in a route's or component's own `providers`
 * instead of the bootstrap config) defaults for every `@guildofgleks/ui` component that
 * reads `GOG_CONFIG` — one call instead of a separate injection token per setting:
 *
 * ```ts
 * // app.config.ts
 * providers: [
 *   provideGogConfig({
 *     scroll: { hideDelay: 1000 },
 *     button: { debounce: 500 },
 *   }),
 * ]
 * ```
 *
 * **Providing this again further down the injector tree layers onto the parent's config
 * rather than replacing it.** A route that only cares about tooltips can say so, and the
 * app-wide `button.debounce` stays in effect inside it:
 *
 * ```ts
 * // a route's providers — button.debounce from app.config.ts still applies here
 * provideGogConfig({ tooltip: { showDelay: 0 } })
 * ```
 *
 * Merging is one level deep, per component key: the nearest provider wins field by field, so
 * `{ tooltip: { showDelay: 0 } }` overrides only `showDelay` and leaves a parent's
 * `tooltip.position` alone. To drop an inherited value rather than change it, set it back to
 * the component's own default explicitly — there is no "unset" marker.
 */
export function provideGogConfig(config: GogGlobalConfig): Provider {
  return {
    provide: GOG_CONFIG,
    // skipSelf so this reads the *parent* injector's config rather than recursing into the
    // provider being defined here; optional because at the root there is no parent providing it.
    useFactory: () =>
      mergeGogConfig(inject(GOG_CONFIG, { skipSelf: true, optional: true }) ?? {}, config),
  };
}

/**
 * The library's precedence rule for a configurable input, in one place: an instance's own
 * input wins, then the app-wide `GOG_CONFIG` value, then the component's built-in default.
 *
 * Every configurable input resolves through this rather than repeating the `??` chain, so the
 * order can't drift between components — a component that accidentally checked the config
 * first would silently ignore the input on that one control only, which is close to invisible
 * in review. Kept a plain function (no `inject`) so it works anywhere: inside a `computed`, in
 * a composition class like `GogFloatLabelState`, and in unit tests without an injector.
 *
 * ```ts
 * private readonly globalConfig = inject(GOG_CONFIG);
 * protected readonly resolvedDebounce = computed(() =>
 *   resolveConfigured(this.debounce(), this.globalConfig.button?.debounce, DEFAULT_DEBOUNCE),
 * );
 * ```
 */
export function resolveConfigured<T>(
  instanceValue: T | undefined,
  configuredValue: T | undefined,
  fallback: T,
): T {
  return instanceValue ?? configuredValue ?? fallback;
}

/**
 * `booleanAttribute` for an input that falls back to `GOG_CONFIG` when unset: `undefined` stays
 * `undefined`, so `resolveConfigured` still reaches the config, and everything else is coerced the
 * way `booleanAttribute` does — the bare attribute (`<gog-select clearable>`) is `true`, the string
 * `'false'` is `false`. `booleanAttribute` itself would turn an unset input into `false` and
 * silently shadow the config.
 */
export function configurableBooleanAttribute(value: unknown): boolean | undefined {
  return value === undefined ? undefined : booleanAttribute(value);
}
