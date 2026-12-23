import {
  afterNextRender,
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  Injector,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  type Signal,
  signal,
  TemplateRef,
  untracked,
  viewChild,
  booleanAttribute,
} from '@angular/core';
import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import { GogCheckboxComponent } from '@guildofgleks/ui/checkbox';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogInputfieldComponent } from '@guildofgleks/ui/inputfield';
import { GogPaginatorComponent } from '@guildofgleks/ui/paginator';
import { GogScrollComponent, type GogScrollMetrics } from '@guildofgleks/ui/scroll';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

import {
  configurableBooleanAttribute,
  getByPath,
  GOG_CONFIG,
  type GogOptionAccessor,
  GogSize,
  nextGogControlId,
  resolveConfigured,
  resolveCssLengthPx,
} from '@guildofgleks/ui/shared';
import { boundedColumnWidth, tableMinWidth } from './column-min-width';
import {
  clamp,
  type GogColumnWidths,
  type GogMeasuredColumn,
  type GogTableResizeMode,
  MAX_COLUMN_WIDTH,
  MIN_COLUMN_WIDTH,
  resizeColumns,
} from './column-resize';
import { applyOrder, mergeOrder, moveToGap } from './column-order';
import { type ColumnCondition, columnMatcher, isBlankFilter, rowMatcher } from './row-filter';
import {
  frozenLast,
  type GogColumnFrozen,
  type GogTablePins,
  type GogTableRoom,
  NO_PINS,
  pinCells,
} from './frozen-columns';
import { groupRows, runsOf } from './row-groups';
import {
  type GogTreeCheck,
  type GogTreeChildren,
  GogTreeData,
  type GogTreeItem,
  gogTreeKey,
} from '@guildofgleks/ui/shared/tree';
import { GogVariableWindow } from '@guildofgleks/ui/shared/virtual';
import {
  GogColumn,
  GogRowDetailDirective,
  GogRowGroupDirective,
  GogTableEmptyDirective,
  type GogColumnBodyContext,
  type GogColumnFilterContext,
  type GogColumnHeaderContext,
  defaultCompare,
} from './column';

/** One arrow key's step on a column's resize handle, and the larger one with Shift. */
const RESIZE_STEP = 10;
const RESIZE_LARGE_STEP = 50;

/** How far a press travels before it is a drag and no longer a sort. */
const DRAG_THRESHOLD = 5;
/** A drag this near the side of a scrolled table scrolls it, by this much a frame. */
const DRAG_SCROLL_EDGE = 40;
const DRAG_SCROLL_STEP = 12;

/** What a column with no width of its own counts for beside resized ones. */
const UNSIZED_COLUMN_WIDTH = '120px';

/**
 * Row height assumed before any row has been measured, for `virtualize`. A seed, not a claim: the
 * first rendered row replaces it. See `docs/table-virtualization.md`.
 */
const FALLBACK_ROW_HEIGHT = 40;

/**
 * The viewport a windowed table assumes until its scroller is measured. A typical laptop height:
 * enough rows for the first paint. The same in the browser as on the server, and not the window's
 * own height: with another number of rows than the server sent, hydration fails with `NG0502`.
 */
const ASSUMED_VIEWPORT_HEIGHT = 800;

/**
 * The tallest an element can be before the browser clamps it, measured in Chrome: a `<tr>` asked
 * for 50 000 000px came back 33 554 426px, while every size below that was honoured exactly.
 *
 * It is the windowed table's real row ceiling, because the window stands the rows it is not
 * rendering up as one spacer. Past it the scrollbar stops describing the list — the rows still
 * render correctly, but the bottom of the data becomes unreachable by dragging the thumb. About
 * 745 000 rows at a 45px row.
 */
const ELEMENT_HEIGHT_CAP = 33_554_426;

/**
 * What counts as a control inside a row for `selectOnRowClick`: a press that lands on one of these
 * keeps its own meaning and does not also toggle the row.
 */
const ROW_CONTROLS = [
  'a[href]',
  'button',
  'input',
  'select',
  'textarea',
  'label',
  'summary',
  '[contenteditable]:not([contenteditable="false"])',
  '[role="button"]',
  '[role="link"]',
  '[role="checkbox"]',
  '[role="switch"]',
  '[role="menuitem"]',
  '[role="option"]',
].join(', ');

export type SortDirection = 'asc' | 'desc' | null;

/**
 * The table's sort state. `field` is `''` and `direction` `null` when nothing is sorted — the
 * third state of the header's asc → desc → none cycle.
 */
export interface GogTableSortEvent {
  field: string;
  direction: SortDirection;
}

/** Kept as the internal alias it has always been; `GogTableSortEvent` is the exported shape. */
type SortState = GogTableSortEvent;

const UNSORTED: SortState = { field: '', direction: null };

export type GogTableSelectionMode = 'none' | 'single' | 'multiple';

/** Built-in defaults, used when `GOG_CONFIG.labels` doesn't supply one. */
const DEFAULT_LABELS = {
  total: 'Total',
  pagination: 'Table pagination',
  selectRow: 'Select row',
  selectAllRows: 'Select all rows on this page',
  rowSelected: 'Selected',
  empty: 'No data',
  resizeColumn: 'Resize column',
  filterColumn: 'Filter by',
  rowDetails: 'Row details',
  rowChildren: 'Nested rows',
  rowLevel: (level: number) => `Level ${level}`,
} as const;

/** How many rows may show their `gogRowDetail` at once. */
export type GogTableExpandMode = 'single' | 'multiple';

/** How `groupBy` shows a group: under a heading row, or beside one cell that spans its rows. */
export type GogTableGroupDisplay = 'heading' | 'span';

/** A row of a table that shows a tree, as it stands on the page. */
interface TreeRow<T> {
  readonly item: GogTreeItem<T>;
  readonly expandable: boolean;
  readonly open: boolean;
  /** Its place among its siblings, from 0. */
  readonly position: number;
}

/** Emitted by `gogRowClick`. */
export interface GogTableRowClickEvent<T> {
  row: T;
  /**
   * Index within the currently rendered page, not the whole data set — the same convention as
   * `GogColumnBodyContext.index`. `gog-table` cannot know the absolute index in `lazy` mode.
   */
  index: number;
  /**
   * The click (or the `keydown` for a keyboard activation), so a handler can tell a click on the
   * row from one on a button inside a cell — `event.target` is the element actually hit.
   */
  originalEvent: MouseEvent | KeyboardEvent;
}

@Component({
  selector: 'gog-table',
  imports: [
    GogSpinnerComponent,
    GogPaginatorComponent,
    NgTemplateOutlet,
    GogIconComponent,
    GogScrollComponent,
    GogCheckboxComponent,
    GogInputfieldComponent,
  ],
  templateUrl: './table.component.html',
  styleUrl: './table.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gog-table-host',
    '[style.display]': '"block"',
    '[style.width]': 'fullWidth() ? "100%" : "fit-content"',
    /*
     * While loading, the body is a single cell holding a spinner and the header is dimmed and
     * inert — so the table has no rows to announce and nothing saying more are coming. Required
     * of every `loading` input; see the loading-state rule in `api-design.instructions.md`.
     */
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class GogTableComponent<T extends object, TKey = unknown> {
  /**
   * The single size modifier, replacing one `[class.gog-table--<size>]` binding per size.
   * Empty for `'lg'`: that is this component's default size and has no modifier rule of its own — every `gog-table--*` chain bottoms out at it.
   */
  protected readonly sizeClass = computed(() =>
    this.resolvedSize() === 'lg' ? '' : `gog-table--${this.resolvedSize()}`,
  );
  /** The rows. `null` and `undefined` are no rows, so data that is still on its way can be bound as it is. */
  readonly value = input<readonly T[], readonly T[] | null | undefined>([], {
    transform: (rows) => rows ?? [],
  });
  /**
   * Full width of the container by default. Set to `false` to shrink the table to fit
   * its columns' content instead.
   */
  readonly fullWidth = input(true, { transform: booleanAttribute });
  /**
   * Rows per page; `0` (the default) means no pagination at all.
   *
   * A **`model`**, not an input, so `[pageSize]="20"` still works exactly as before *and*
   * `[(pageSize)]="size"` becomes possible. That is what lets `showPageSizeSelect` work without
   * any wiring: the table binds this model straight to its own paginator's `pageSize`, the
   * select writes back through it, and a consumer who wants to observe or persist the choice
   * binds two-way. Nothing is ferried between the two components by hand.
   *
   * In `lazy` mode a change here is a refetch signal, same as `gogPageChange` — bind
   * `[(pageSize)]` and reload from it. Changing the size always returns to page 1.
   */
  readonly pageSize = model<number>(0);
  /**
   * Whether the paginator offers a rows-per-page select. Forwarded straight to `gog-paginator`;
   * unset, it falls back to `GOG_CONFIG.paginator.showPageSizeSelect`, then to `false`.
   */
  readonly showPageSizeSelect = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /**
   * The sizes that select offers. Forwarded to `gog-paginator`; unset, falls back to
   * `GOG_CONFIG.paginator.pageSizeOptions`, then to `[10, 20, 30, 40, 50]`.
   */
  readonly pageSizeOptions = input<readonly number[] | undefined>(undefined);
  /**
   * Hands sorting and paging to the server.
   *
   * Off (the default), the table owns the whole data set: it sorts and slices `value` itself, and
   * `totalPages` comes from `value.length`. On, `value` is **the current page, already sorted** —
   * the table renders it as given and never re-orders or re-slices it. Supply `totalRecords` so
   * the paginator knows how many pages exist, and refetch in response to `gogSortChange` /
   * `gogPageChange`.
   *
   * ```html
   * <gog-table
   *   [value]="page()"
   *   [lazy]="true"
   *   [totalRecords]="total()"
   *   [pageSize]="20"
   *   [loading]="loading()"
   *   (gogSortChange)="sort.set($event); reload()"
   *   (gogPageChange)="page$.set($event); reload()"
   * />
   * ```
   */
  readonly lazy = input(false, { transform: booleanAttribute });
  /**
   * Shows only the rows with this text in one of their columns, ignoring case and the spaces around
   * it: `[filter]="search()"`, bound to a field of your own. A new filter goes to page 1, and the
   * total counts what it found.
   *
   * It looks at the field's value and not at what a `gogColumnBody` draws from it, so a date is
   * found as the data holds it. A column opts out with `[filterable]="false"`. Under `lazy` it does
   * nothing, since the other pages are on the server: send the text with the request.
   *
   * A search box in the same template needs no field in the class:
   * `(valueChange)="table.filter.set($event)"`.
   */
  readonly filter = model('');
  /** Fields that have no column and `filter` looks in as well, as dot-paths: `['client.phone']`. */
  readonly filterFields = input<readonly string[], readonly string[] | null | undefined>([], {
    transform: (fields) => fields ?? [],
  });
  /**
   * Shows a field under each column's title that filters by that column alone, together with `filter`
   * and with each other. A column has none with `[filterable]="false"` or `[filterMatch]="null"`, and
   * one of its own with `gogColumnFilter`. Off, nothing is filtered by a column either: rows gone with
   * nothing to say why would look lost.
   */
  readonly showColumnFilters = input(false, { transform: booleanAttribute });
  /**
   * What the columns are filtered by, under `field`: `{ client: 'ada' }`. Two-way, to save it or to
   * start with one; a field that has no column is looked in too. Under `lazy` the table filters
   * nothing: send this with the request, and start again from page 1.
   */
  readonly columnFilters = model<Readonly<Record<string, unknown>>>({});
  /**
   * Puts the rows with one value of this field together, dot-paths included: `groupBy="team"`. The
   * data needs no order of its own. The groups come as the data first mentions them, and a sort
   * orders the rows inside each; sorting by this very field orders the groups.
   *
   * A group that runs over a page is headed again on the next. Under `lazy` the order is the
   * server's, and only neighbours are put together.
   */
  readonly groupBy = input('');
  /**
   * `'heading'` draws a row over each group: its value, or a `gogRowGroup` template. `'span'` draws
   * one cell beside the group instead, in the column that shows the field, as that column draws it.
   */
  readonly groupDisplay = input<GogTableGroupDisplay>('heading');
  /**
   * The sort to show, for a table whose data arrives already ordered — every `lazy` table whose
   * server has a default order, which otherwise shows unsorted headers until someone clicks one.
   * A header press still changes the sort; a new value here replaces it again. Setting it does not
   * fire `gogSortChange`, which is for the reader's actions, so the pair makes a two-way binding:
   *
   * ```html
   * <gog-table [value]="rows()" [sort]="sort()" (gogSortChange)="sort.set($event)" />
   * ```
   *
   * `null` (the default) is unsorted. In local mode the table sorts `value` by it, as it would
   * after a click.
   */
  readonly sort = input<GogTableSortEvent | null>(null);
  /**
   * How many rows exist on the server, across all pages. `lazy` only — without it the table
   * cannot know how many pages to offer, and pagination is disabled. Ignored when `lazy` is off,
   * where `value.length` is the truth.
   */
  readonly totalRecords = input<number | null>(null);
  /**
   * Makes rows focusable and styles them as clickable, for a table whose rows navigate or open
   * something. `gogRowClick` fires on a plain click regardless; this is what makes that
   * affordance **discoverable and reachable by keyboard** (Enter and Space activate the focused
   * row), which a bare `(gogRowClick)` on a `<tr>` is not.
   *
   * If the row's action is better expressed as a control — a link to a detail page, a delete
   * button — put that in a cell instead. This is for the whole-row-is-the-target case.
   */
  readonly interactiveRows = input(false, { transform: booleanAttribute });
  /**
   * Turns on row selection. `'single'` keeps at most one row selected, `'multiple'` any number.
   *
   * The selection itself is always a `T[]` (`[(selection)]`), including in `'single'` mode where
   * it holds zero or one row — one shape rather than a `T | T[] | null` union the consumer has to
   * narrow on every read.
   */
  readonly selectionMode = input<GogTableSelectionMode>('none');
  /**
   * Two-way bindable selected rows: `[(selection)]="selected"`.
   *
   * Rows are matched by `dataKey` when one is set, and by object identity otherwise — so with no
   * `dataKey`, a refetch that produces new objects drops the selection. In `lazy` mode that is
   * almost always the wrong behaviour: set `dataKey`.
   */
  readonly selection = model<T[]>([]);
  /**
   * Field name (or dot-path) uniquely identifying a row — `'id'` in most data sets.
   *
   * Used for selection identity and, when set, as the `@for` track key, which is what lets the
   * DOM survive a re-fetch of the same page instead of being torn down and rebuilt.
   */
  readonly dataKey = input('');
  /**
   * The rows whose `gogRowDetail` is open: `[(expandedRows)]="open"`. Matched as `selection` is, so
   * set `dataKey` if the rows are ever fetched again, or they all close. Rows on other pages stay
   * open.
   */
  readonly expandedRows = model<T[]>([]);
  /** `'single'` closes the open row when another opens. */
  readonly expandMode = input<GogTableExpandMode>('multiple');
  /** Whether a row has anything to open. One that has not gets no button. Unset, every row does. */
  readonly rowExpandable = input<((row: T) => boolean) | undefined>(undefined);
  /**
   * Shows the rows as a tree: `rowChildren="children"`, or a function of the row. A row with nested
   * ones gets an arrow in `treeColumn`. Needs `dataKey`, unique in the whole tree.
   *
   * A sort orders each level by itself, and `filter` keeps the rows it finds with their parents and
   * what is under them. `pageSize`, `showTotal`, the row numbers and `totalRecords` count the top
   * level, so a page never cuts a branch. Does not work with `groupBy` and `virtualize`.
   */
  readonly rowChildren = input<GogOptionAccessor<T, readonly T[] | null | undefined> | null>(null);
  /** The `field` of the column with the arrows and the indent. Unset, the first one. */
  readonly treeColumn = input('');
  /** The keys, by `dataKey`, of the rows whose nested rows are shown: `[(expandedKeys)]="open"`. */
  readonly expandedKeys = model<readonly TKey[]>([]);
  /**
   * Fetches a row's nested rows when it is first opened: a promise or an observable. Asked only of a
   * row whose own are `undefined` or `null`; an empty array says it has none. `value` is not changed.
   */
  readonly loadChildren = input<((row: T) => GogTreeChildren<T>) | null>(null);
  /** With `loadChildren`: rows known to have nothing nested, which then have no arrow. */
  readonly rowLeaf = input<GogOptionAccessor<T, boolean>>('leaf');
  /**
   * In a tree with `selectionMode="multiple"`, ties a row to those under it: checking one checks them
   * all, and a row is checked when all under it are. `selection` then holds every checked row,
   * parents included. Off, each row is chosen by itself.
   */
  readonly selectionCascade = input(false, { transform: booleanAttribute });
  /**
   * Whether the checkbox column renders. On by default once `selectionMode` is set; turn it off
   * for a table that selects by clicking the row itself — see `selectOnRowClick`.
   */
  readonly showSelectionColumn = input(true, { transform: booleanAttribute });
  /**
   * Toggles a row's selection when the row itself is pressed, so a table can select without making
   * the reader aim for a checkbox. Needs `selectionMode`; does nothing without it.
   *
   * **It makes the rows interactive, whatever `interactiveRows` says** — focusable, styled as
   * pressable, and toggled by Enter or Space on the focused row. A row that selects on a click but
   * cannot be reached by keyboard would be the mouse-only affordance `interactiveRows` exists to
   * prevent, so the two are not left to be paired by hand.
   *
   * Three presses do not toggle, on purpose: one that lands on a control inside a cell (a link, a
   * button, a form field, the row's own checkbox — each keeps its own meaning), and a click that
   * ends a text selection inside the row, which is someone copying a value rather than choosing a
   * row. `gogRowClick` still fires for every press that reaches the row, so a table can select and
   * report in one gesture; one whose rows also navigate should keep the two apart and leave this
   * off. Off by default.
   */
  readonly selectOnRowClick = input(false, { transform: booleanAttribute });
  readonly showRowNumbers = input(true, { transform: booleanAttribute });
  readonly showTotal = input(false, { transform: booleanAttribute });
  /** What a cell shows when its value is `null` or `undefined`. For an empty table, see `emptyMessage`. */
  readonly emptyPlaceholder = input<string>('-');
  /**
   * What the table says when it has no rows. Unset, falls back to `GOG_CONFIG.labels.tableEmpty`,
   * then to `'No data'`. Per instance as well as app-wide because an empty table means different
   * things in different places — "No orders yet" is not "Nothing matches these filters".
   */
  readonly emptyMessage = input<string | undefined>(undefined);
  /**
   * Names the table ("Orders"), and its scrolling region whenever the columns overflow: a table
   * reached by Tab, which an overflowing one is, wants a name to be told apart from the page.
   */
  readonly ariaLabel = input<string | undefined>(undefined);
  /** Alignment of pagination controls */
  readonly paginatorPosition = input<'left' | 'center' | 'right'>('center');
  /** Alignment of total count label (only when showTotal=true) */
  readonly totalPosition = input<'left' | 'right' | 'opposite'>('opposite');
  /** Show loading spinner instead of rows */
  readonly loading = input(false, { transform: booleanAttribute });
  /** Show vertical borders between columns */
  readonly showColumnBorders = input(false, { transform: booleanAttribute });
  /**
   * Lets the reader resize columns: by dragging a header's edge, or with the arrow keys on it
   * (Shift for a larger step, Home for the narrowest, Escape to drop a drag). A column opts out with
   * its own `[resizable]="false"`, and its `minWidth`/`maxWidth` in `px` or `%` bound it.
   */
  readonly resizable = input(false, { transform: booleanAttribute });
  /**
   * `'expand'` (the default) grows the table and scrolls it; `'fit'` takes the width from the next
   * column, so the last one has no handle.
   */
  readonly resizeMode = input<GogTableResizeMode>('expand');
  /**
   * The widths the reader set, in px by `field`: `[(columnWidths)]="widths"`. Empty until the first
   * resize, which records every column. Emits once per drag, at its end, so it can be saved as it
   * comes; `{}` puts the columns' own widths back. A field with no column is kept, so a column
   * that is hidden for now comes back at its width.
   */
  readonly columnWidths = model<GogColumnWidths>({});
  /**
   * Lets the reader reorder columns: by dragging a header with a mouse or pen, or with
   * Ctrl+Shift+ArrowLeft/ArrowRight on it. Every header then takes focus, not only a sortable one.
   * Escape drops a drag. The selection and row number columns stay first.
   */
  readonly reorderable = input(false, { transform: booleanAttribute });
  /**
   * The order the reader set, as a list of `field`s: `[(columnOrder)]="order"`. Empty until the
   * first move, and `[]` puts the declared order back. A column the list does not name shows up
   * where the template declares it, and a field with no column is kept, so a column that is hidden
   * for now comes back to its place. Applies with or without `reorderable`.
   */
  readonly columnOrder = model<readonly string[]>([]);
  /**
   * Tints every second row. Counted over the rows of the page, so `virtualize` does not move the
   * stripes; hover, press and selection all show over it.
   */
  readonly striped = input(false, { transform: booleanAttribute });
  /**
   * Draws the header. Off, the table has no `<thead>` at all — no titles, sorting, filter row or
   * select-all — and no column names for a screen reader either, so keep it for a table whose cells
   * explain themselves.
   */
  readonly showHeader = input(true, { transform: booleanAttribute });
  /**
   * Extra class on a body row, from the row and its index on the page.
   *
   * **The `<tr>` is this component's, not yours**, so a class declared in your component's own
   * stylesheet does not match it under Angular's default encapsulation. Use a global or utility
   * class, or `rowStyle`.
   */
  readonly rowClass = input<((row: T, index: number) => string) | null>(null);
  /**
   * Inline styles on a body row, from the row and its index on the page. A `background` here also
   * wins over the hover, press and selection tints.
   */
  readonly rowStyle = input<((row: T, index: number) => Record<string, string>) | null>(null);
  /**
   * Stick the header row to the top of the table's own scroll viewport.
   *
   * **Needs `maxHeight` to be reliable.** A sticky element resolves against its nearest scroll
   * container, and the table wraps itself in a `gog-scroll`; the moment that scroller starts
   * scrolling sideways it is a scroll container on both axes — CSS coerces `overflow-y: visible`
   * to `auto` beside a scrolling `overflow-x`, and `clip` to `hidden`, so there is no value that
   * scrolls one axis and stays out of the sticky chain on the other. Without `maxHeight` that
   * viewport is exactly as tall as its content and never scrolls vertically, so a header pinned
   * to it rides out of view along with everything else.
   *
   * With `maxHeight` set the viewport is the vertical scrollport, and the header pins to it.
   */
  readonly stickyHeader = input(false, { transform: booleanAttribute });
  /**
   * Caps the table's own scroll viewport, in any CSS length — `'420px'`, `'60vh'`. The table then
   * owns its vertical scrolling instead of growing to its content and letting an ancestor scroll
   * it, which is what makes `stickyHeader` work (see above).
   *
   * An input rather than a `--gog-table-*` token, even though the value only ever lands in CSS:
   * it also decides whether the internal scroller handles the vertical axis at all. A capped
   * viewport has to scroll vertically; an uncapped one must *not* become a scroll container,
   * because that would put every table in the sticky chain of its own descendants and take the
   * consumer's own scrolling region out of it. That is behaviour, not appearance.
   *
   * `null` leaves the table exactly as it was: viewport at content height, vertical axis inert.
   */
  readonly maxHeight = input<string | null>(null);
  /**
   * Row density: lg / md (compact) / sm (dense). Unset, falls back to `GOG_CONFIG.table.size`,
   * then to `'lg'`.
   */
  readonly size = input<GogSize | undefined>(undefined);
  // What the two-way inputs hold, for reading. A template can put `null` or `undefined` in them, whatever
  // their types say: a field not filled yet, a saved state that was never saved.
  private readonly givenFilter = computed(() => this.filter() ?? '');
  private readonly givenColumnFilters = computed(() => this.columnFilters() ?? {});
  private readonly givenSelection = computed(() => this.selection() ?? []);
  private readonly givenExpandedRows = computed(() => this.expandedRows() ?? []);
  private readonly givenExpandedKeys = computed(() => this.expandedKeys() ?? []);
  private readonly givenColumnWidths = computed(() => this.columnWidths() ?? {});
  private readonly givenColumnOrder = computed(() => this.columnOrder() ?? []);

  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.table?.size, 'lg' as GogSize),
  );

  /**
   * Fires when a header cell changes the sort — including the third click that clears it, which
   * emits `{ field: '', direction: null }`. In `lazy` mode this is the refetch signal; the table
   * has already reset to page 1 by the time it fires.
   */
  readonly gogSortChange = output<GogTableSortEvent>();
  /**
   * Fires when the page changes, with the new 1-based page. Only ever fires for a *user* action
   * or a clamp — not for the initial render.
   */
  readonly gogPageChange = output<number>();
  /** Fires when a row is clicked, or activated with Enter/Space on the focused row when rows are interactive. */
  readonly gogRowClick = output<GogTableRowClickEvent<T>>();
  /** `loadChildren` failed. The row closes, so opening it again tries again. */
  readonly gogLoadError = output<{ row: T; error: unknown }>();

  /** The columns as declared. `columnOrder` decides the order they are shown in. */
  readonly columns: Signal<readonly GogColumn[]> = computed(() =>
    this.declaredColumns().filter((col) => col.ready()),
  );
  private readonly declaredColumns = contentChildren(GogColumn);
  private readonly arrangedColumns = computed<readonly GogColumn[]>(() => {
    const columns = this.columns();
    const order = this.givenColumnOrder();
    const byField = new Map(columns.map((col) => [col.field(), col]));
    return order.length
      ? applyOrder(order, [...byField.keys()]).map((field) => byField.get(field)!)
      : columns;
  });
  /** As drawn: the frozen ones at their edges. */
  protected readonly orderedColumns = computed<readonly GogColumn[]>(() => {
    const columns = this.arrangedColumns();
    return columns.some((col) => col.frozen())
      ? frozenLast(columns, (col) => col.frozen())
      : columns;
  });
  /** A `gogTableEmpty` template, shown in place of `emptyMessage` when there are no rows. */
  // Not descendants, here and below: a table inside a row's detail has templates of its own.
  protected readonly emptySlot = contentChild(GogTableEmptyDirective, { descendants: false });
  /** A `gogRowDetail` template. Having one is what adds the column of buttons. */
  protected readonly groupSlot = contentChild(GogRowGroupDirective, { descendants: false });
  protected readonly detailSlot = contentChild(GogRowDetailDirective, { descendants: false });

  /** The current sort: seeded from `sort`, then moved by header presses until `sort` changes. */
  readonly sortState = linkedSignal<SortState>(() => this.sort() ?? UNSORTED, {
    // A two-way binding hands the emitted state back as a new object with the same contents;
    // treating that as a new sort would reset the page for nothing.
    equal: (a, b) => a.field === b.field && a.direction === b.direction,
  });

  /** `filter` as it applies: trimmed, and nothing under `lazy`. */
  private readonly appliedFilter = computed(() => (this.lazy() ? '' : this.givenFilter().trim()));
  private readonly searchedFields = computed(() => [
    ...this.columns()
      .filter((col) => col.filterable())
      .map((col) => col.field()),
    ...this.filterFields(),
  ]);
  /** What the columns ask, for as long as their fields are in sight. */
  private readonly conditions = computed<readonly ColumnCondition[]>(() => {
    if (!this.showColumnFilters() || !this.showHeader()) return [];
    const columns = new Map(this.columns().map((col) => [col.field(), col]));
    return Object.entries(this.givenColumnFilters()).flatMap(([field, value]) => {
      const column = columns.get(field);
      if (isBlankFilter(value) || column?.filterable() === false) return [];
      return { field, value, match: column?.filterMatch() ?? 'contains' };
    });
  });
  /** Everything the rows are filtered by, the same object until some of it changes. */
  private readonly filterState = computed(
    () => ({ text: this.appliedFilter(), conditions: this.conditions() }),
    {
      equal: (a, b) =>
        a.text === b.text &&
        a.conditions.length === b.conditions.length &&
        a.conditions.every(
          ({ field, value, match }, i) =>
            field === b.conditions[i].field &&
            value === b.conditions[i].value &&
            match === b.conditions[i].match,
        ),
    },
  );
  /** Whether a row is wanted; `null` where every one is. */
  private readonly wanted = computed<((row: T) => boolean) | null>(() => {
    const { text, conditions } = this.filterState();
    if (this.lazy() || (!text && !conditions.length)) return null;
    const byText = rowMatcher<T>(text, this.searchedFields());
    const byColumn = columnMatcher<T>(conditions);
    return (row) => byText(row) && byColumn(row);
  });
  private readonly filteredRows = computed<readonly T[]>(() => {
    const wanted = this.wanted();
    if (!wanted) return this.value();
    const found = this.found();
    if (found) {
      const roots = this.tree.items().roots;
      return roots.filter((item) => found.kept.has(item)).map((item) => item.node);
    }
    return this.value().filter(wanted);
  });

  // ── Nested rows ──────────────────────────────────────────────────────────────
  //
  // The page is made of top-level rows as usual; `visibleRows` is then that page with the open
  // branches written out under their rows, so all that counts rows on the page goes on working.

  private readonly tree: GogTreeData<T> = new GogTreeData<T>(
    {
      nodes: this.value,
      nodeLabel: signal(() => ''),
      nodeKey: this.dataKey,
      nodeChildren: computed(() => this.rowChildren() ?? (() => undefined)),
      nodeDisabled: signal(() => false),
      nodeLeaf: this.rowLeaf,
      loadChildren: this.loadChildren,
    },
    nextGogControlId('gog-table'),
  );
  private readonly asksForTree = computed(
    () => this.rowChildren() !== null || this.loadChildren() !== null,
  );
  private readonly isTree = computed(() => this.asksForTree() && !!this.dataKey());
  /** `groupBy` as it applies: not in a tree. */
  private readonly groupField = computed(() => (this.isTree() ? '' : this.groupBy()));
  protected readonly loadingBranches = this.tree.loading;

  private readonly found = computed(() => {
    const wanted = this.wanted();
    if (!wanted || !this.isTree()) return null;
    return this.tree.search((item) => wanted(item.node));
  });
  /** What the reader opened and closed under a filter; gone with it, and never in `expandedKeys`. */
  private readonly filterToggles = linkedSignal<unknown, ReadonlyMap<string, boolean>>({
    source: this.filterState,
    computation: () => new Map(),
  });
  private readonly openBranches = computed(() => new Set(this.givenExpandedKeys().map(gogTreeKey)));

  /** The page with its open branches, or `null` for a table without nested rows. */
  protected readonly treeRows = computed<readonly TreeRow<T>[] | null>(() => {
    if (!this.isTree()) return null;
    const { byKey } = this.tree.items();
    const found = this.found();
    const toggles = this.filterToggles();
    const opened = this.openBranches();
    const compare = this.compareRows();
    const rows: TreeRow<T>[] = [];
    const add = (siblings: readonly GogTreeItem<T>[]): void =>
      siblings.forEach((item, position) => {
        const expandable = item.children.length > 0 || item.unknown;
        const open =
          expandable &&
          (found
            ? (toggles.get(item.key) ?? (found.opened.has(item) || opened.has(item.key)))
            : opened.has(item.key));
        rows.push({ item, expandable, open, position });
        if (!open) return;
        const children = item.children.filter((child) => !found || found.kept.has(child));
        add(compare ? children.sort((a, b) => compare(a.node, b.node)) : children);
      });
    add(this.pageRows().flatMap((row) => byKey.get(this.treeKey(row)) ?? []));
    return rows;
  });
  /** The column with the arrows, or `''`. */
  protected readonly treeField = computed(() => {
    if (!this.isTree()) return '';
    const columns = this.orderedColumns();
    const named = columns.some((col) => col.field() === this.treeColumn());
    return named ? this.treeColumn() : (columns[0]?.field() ?? '');
  });

  private treeKey(row: T): string {
    return gogTreeKey(this.rowKey(row));
  }

  protected toggleBranch(row: TreeRow<T>, event: Event): void {
    // As with the checkbox, opening a branch is not also a press on its row.
    event.stopPropagation();
    const { key, value } = row.item;
    if (this.found()) {
      this.filterToggles.update((toggles) => new Map(toggles).set(key, !row.open));
      return;
    }
    const others = this.givenExpandedKeys().filter((other) => gogTreeKey(other) !== key);
    this.expandedKeys.set(row.open ? others : [...others, value as TKey]);
  }

  /**
   * Back to how the table opened: no search text, no column filters, the sort it was given, the first page. Says what
   * changed with the same outputs a reader's press has.
   */
  reset(): void {
    this.filter.set('');
    if (Object.keys(this.givenColumnFilters()).length) this.columnFilters.set({});
    const sort = this.sort() ?? UNSORTED;
    const { field, direction } = this.sortState();
    if (field !== sort.field || direction !== sort.direction) {
      this.sortState.set(sort);
      this.gogSortChange.emit(sort);
    }
    this.currentPage.set(1);
  }

  /** Filters by one field, a column's or not; `null`, `''` and `[]` stop it. */
  setColumnFilter(field: string, value: unknown): void {
    const { [field]: before, ...rest } = this.givenColumnFilters();
    if (before === value) return;
    this.columnFilters.set(
      isBlankFilter(value) ? rest : { ...this.givenColumnFilters(), [field]: value },
    );
  }

  /** Scrolls the rows back to the first one, where `maxHeight` makes them scroll. */
  scrollToTop(behavior: ScrollBehavior = 'auto'): void {
    this.scrollArea()?.scrollToTop(behavior);
  }

  /** Opens every row whose nested rows are known; with `loadChildren` it fetches nothing. */
  expandAll(): void {
    const items = [...this.tree.items().byKey.values()].filter((item) => item.children.length);
    this.expandedKeys.set(items.map((item) => item.value as TKey));
    this.filterToggles.set(new Map());
  }

  collapseAll(): void {
    this.expandedKeys.set([]);
    this.filterToggles.set(new Map());
  }

  /** Forgets what `loadChildren` brought for `key`, or for every row; open ones are fetched again. */
  reloadChildren(key?: TKey): void {
    this.tree.forget(key);
  }

  /**
   * In `lazy` mode `value` is the server's answer — already sorted, already the right page — so
   * both this and `visibleRows` become pass-throughs. Re-sorting it locally would reorder one
   * page against a global ordering, which looks like corruption rather than a bug.
   */
  readonly sortedData = computed(() => {
    if (this.lazy()) return this.value();
    const groups = this.groups();
    return groups ? [...groups.values()].flat() : this.sortedRows();
  });

  /** Every group whole, in the order shown. `null` without `groupBy`, or under `lazy`. */
  private readonly groups = computed(() => {
    const field = this.groupField();
    if (!field || this.lazy()) return null;
    const rows = this.sortedRows();
    const sortsGroups = this.sortState().field === field;
    return groupRows(rows, field, sortsGroups ? rows : this.filteredRows());
  });

  private readonly sortedRows = computed(() => {
    const rows = [...this.filteredRows()];
    const compare = this.compareRows();
    return compare ? rows.sort(compare) : rows;
  });

  /** The current sort as a comparison of two rows; `null` unsorted, and under `lazy`. */
  private readonly compareRows = computed<((a: T, b: T) => number) | null>(() => {
    const { field, direction } = this.sortState();
    if (!field || !direction || this.lazy()) return null;

    const compare =
      this.columns()
        .find((col) => col.field() === field)
        ?.comparator() ?? defaultCompare;

    return (a, b) => {
      const av = getByPath(a, field);
      const bv = getByPath(b, field);
      if (av == null && bv == null) return 0;
      if (av == null) return 1;
      if (bv == null) return -1;
      const cmp = compare(av, bv);
      return direction === 'asc' ? cmp : -cmp;
    };
  });

  /**
   * How many rows the paginator is dividing. Those `filter` leaves normally; `totalRecords` in `lazy`
   * mode, where `value` is only the current page. Also what `showTotal` reports.
   */
  readonly rowCount = computed(() =>
    this.lazy() ? Math.max(0, this.totalRecords() ?? 0) : this.filteredRows().length,
  );

  readonly totalPages = computed(() => {
    const size = this.pageSize();
    if (!size) return 1;
    return Math.max(1, Math.ceil(this.rowCount() / size));
  });

  /**
   * Resets to page 1 whenever the sort or the filter changes (either makes another list, so
   * whatever page the user was on no longer means anything) and clamps down to
   * `totalPages` whenever the data set or page size shrinks — but otherwise preserves
   * wherever the paginator navigated to. `gog-paginator`'s own `page` model additionally
   * self-clamps against `totalPages` on its own, so this only has to handle the reset case.
   */
  readonly currentPage = linkedSignal<
    { total: number; sortState: SortState; pageSize: number; filter: unknown },
    number
  >({
    source: () => ({
      total: this.totalPages(),
      sortState: this.sortState(),
      pageSize: this.pageSize(),
      filter: this.filterState(),
    }),
    computation: (src, previous) => {
      if (!previous) return 1;
      // A new sort re-orders everything, and a new page size redraws the boundaries — in both
      // cases the page the user was on no longer denotes the same rows.
      if (previous.source.sortState !== src.sortState) return 1;
      if (previous.source.pageSize !== src.pageSize) return 1;
      if (previous.source.filter !== src.filter) return 1;
      return Math.min(Math.max(1, previous.value), src.total);
    },
  });

  /** In `lazy` mode the server already sliced the page — see `sortedData`. */
  private readonly pageRows = computed(() => {
    const size = this.pageSize();
    if (this.lazy() || !size) return this.sortedData();
    const page = this.currentPage();
    const start = (page - 1) * size;
    return this.sortedData().slice(start, start + size);
  });

  /** The rows on the page, those of open branches included. */
  readonly visibleRows = computed<readonly T[]>(
    () => this.treeRows()?.map((row) => row.item.node) ?? this.pageRows(),
  );

  /** The groups on this page, by the index of their first row. */
  protected readonly rowRuns = computed(() =>
    this.groupField() ? runsOf(this.visibleRows(), this.groupField(), this.groups()) : null,
  );
  /**
   * The column whose cells span. None without a column for the field, nor with row details, whose
   * rows would have to run through the spanning cell: both fall back to headings.
   */
  protected readonly spanField = computed(() => {
    const field = this.groupField();
    const spans =
      this.groupDisplay() === 'span' &&
      !this.detailSlot() &&
      this.columns().some((col) => col.field() === field);
    return spans ? field : '';
  });
  /** The first column with a cell in every row, where a selected row says so. */
  protected readonly leadField = computed(() => {
    const columns = this.orderedColumns();
    return (columns.find((col) => col.field() !== this.spanField()) ?? columns[0])?.field();
  });

  /**
   * Resolved the same way `gog-paginator` resolves it, because the footer's own visibility
   * depends on it — see `hasPagination`.
   */
  protected readonly showsPageSizeSelect = computed(() =>
    resolveConfigured(
      this.showPageSizeSelect(),
      this.globalConfig.paginator?.showPageSizeSelect,
      false,
    ),
  );

  /**
   * Normally the paginator only earns its space once there is more than one page — but the
   * rows-per-page select lives inside it, and hiding the whole thing at one page would strand the
   * user on whatever size produced that single page with no way back to a smaller one.
   */
  readonly hasPagination = computed(
    () =>
      !this.loading() &&
      this.pageSize() > 0 &&
      (this.totalPages() > 1 || this.showsPageSizeSelect()),
  );

  private readonly globalConfig = inject(GOG_CONFIG);

  /** `GOG_CONFIG.labels` → the built-in English defaults. No per-instance inputs: these name
   * table chrome, and an app that relabels them does so once. The empty message is the exception,
   * see `emptyMessage`. */
  protected readonly resolvedLabels = computed(() => {
    const configured = this.globalConfig.labels ?? {};
    return {
      total: resolveConfigured(undefined, configured.total, DEFAULT_LABELS.total),
      pagination: resolveConfigured(
        undefined,
        configured.tablePagination,
        DEFAULT_LABELS.pagination,
      ),
      selectRow: resolveConfigured(undefined, configured.selectRow, DEFAULT_LABELS.selectRow),
      selectAllRows: resolveConfigured(
        undefined,
        configured.selectAllRows,
        DEFAULT_LABELS.selectAllRows,
      ),
      rowSelected: resolveConfigured(
        undefined,
        configured.tableRowSelected,
        DEFAULT_LABELS.rowSelected,
      ),
      resizeColumn: resolveConfigured(
        undefined,
        configured.resizeColumn,
        DEFAULT_LABELS.resizeColumn,
      ),
      filterColumn: resolveConfigured(
        undefined,
        configured.filterColumn,
        DEFAULT_LABELS.filterColumn,
      ),
      rowDetails: resolveConfigured(undefined, configured.rowDetails, DEFAULT_LABELS.rowDetails),
      rowChildren: resolveConfigured(
        undefined,
        configured.tableRowChildren,
        DEFAULT_LABELS.rowChildren,
      ),
      rowLevel: resolveConfigured(undefined, configured.tableRowLevel, DEFAULT_LABELS.rowLevel),
      empty: resolveConfigured(this.emptyMessage(), configured.tableEmpty, DEFAULT_LABELS.empty),
    };
  });

  protected readonly hasSelection = computed(() => this.selectionMode() !== 'none');

  /** Rows are focusable and pressable: asked for directly, or implied by `selectOnRowClick`. */
  protected readonly rowsInteractive = computed(
    () => this.interactiveRows() || (this.selectOnRowClick() && this.hasSelection()),
  );
  protected readonly hasSelectionColumn = computed(
    () => this.hasSelection() && this.showSelectionColumn(),
  );
  /**
   * A selected row states it in text when no checkbox does. `aria-selected` on the `<tr>` stays,
   * but ARIA supports it on a row only inside a `grid` or `treegrid`, and this is a plain table —
   * a role it should not take, since a grid promises cell-by-cell arrow-key navigation.
   */
  protected readonly statesSelectionInText = computed(
    () => this.hasSelection() && !this.showSelectionColumn(),
  );

  // ── Windowing ────────────────────────────────────────────────────────────────
  //
  // See `docs/table-virtualization.md`. `GogVariableWindow` rather than the dropdowns'
  // `GogVirtualWindow`, because a table row's height cannot be pinned: `height` on a `<tr>` or a
  // `<td>` is a *minimum* in table layout, so a cell whose content wraps makes its row taller and
  // nothing in CSS can stop it. Measured: one cell from 40 to 600 characters went 39px to 173.75px
  // with its column width unchanged.

  /**
   * Renders only the rows in view instead of all of them.
   *
   * **Requires `maxHeight` and `fullWidth`**, and does nothing without them — with a dev-mode
   * warning saying which is missing, rather than half-working:
   *
   * - Without `maxHeight` the table's scroller is exactly as tall as its content and never scrolls
   *   vertically, so there is no viewport to compute a window from. This is the same constraint
   *   `stickyHeader` already documents.
   * - `fullWidth="false"` means `table-layout: auto`, and the browser then sizes columns from the
   *   cells that are *present*. Measured: rendering 2 of 24 rows moved columns by up to 7.8px, so
   *   a windowed table would shift its own columns as you scroll.
   *
   * What it changes while it is on, beyond speed: `Ctrl+F` finds only the rendered rows, CSS
   * targeting `:last-child` matches the last rendered one, and — with `interactiveRows` — scrolling
   * a focused row out of view moves focus to the scroll region, because the row it was on no longer
   * exists. `aria-rowcount` and `aria-rowindex` keep the announced count and position honest.
   *
   * Not a substitute for `[lazy]` and not substituted by it: `lazy` keeps the *fetch* small and
   * still stamps every row it is handed.
   *
   * @default false
   */
  readonly virtualize = input(false, { transform: booleanAttribute });

  private readonly elRef = inject(ElementRef<HTMLElement>);
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  private readonly ownDestroyRef = inject(DestroyRef);

  /** The scroller's real geometry, fed from `gog-scroll`'s own `(gogScroll)`. */
  private readonly viewport = signal<{ scrollTop: number; height: number }>({
    scrollTop: 0,
    height: 0,
  });

  /**
   * What to assume for a row that has never been rendered.
   *
   * Seeded from `maxHeight` is impossible — that is the viewport, not a row — so it starts at a
   * constant and is replaced by the first row actually measured. A seed, not a claim: it governs
   * only the frames before any row has rendered, and being wrong there costs one re-render rather
   * than a drifting scroll position.
   */
  private readonly estimatedRowHeight = signal(FALLBACK_ROW_HEIGHT);

  /** Windowing is on only when it can be correct — see `virtualize`. */
  protected readonly windowingActive = computed(
    () =>
      this.virtualize() &&
      !!this.maxHeight() &&
      this.fullWidth() &&
      !this.detailSlot() &&
      !this.groupBy() &&
      !this.isTree() &&
      !this.loading(),
  );

  // ── Column widths ────────────────────────────────────────────────────────────

  /** A drag in progress: the columns as it found them, and the widths so far. */
  private readonly resizing = signal<{
    field: string;
    pointerId: number;
    startX: number;
    direction: 1 | -1;
    index: number;
    columns: readonly GogMeasuredColumn[];
    widths: GogColumnWidths;
  } | null>(null);
  protected readonly resizingField = computed(() => this.resizing()?.field ?? null);
  /** What the columns measured when a handle last took focus, for `aria-valuenow` before a resize. */
  private readonly measuredWidths = signal<GogColumnWidths>({});
  /** What a `%` limit is a share of. Measured with the columns; the template must not read layout. */
  private readonly availableWidth = signal(0);
  private readonly liveWidths = computed(() => this.resizing()?.widths ?? this.givenColumnWidths());

  protected columnWidth(col: GogColumn): string | null {
    const width = this.liveWidths()[col.field()];
    return width === undefined
      ? boundedColumnWidth({ width: col.width(), minWidth: col.minWidth() })
      : `${width}px`;
  }

  protected readonly hasSetWidths = computed(() => {
    const widths = this.liveWidths();
    return this.orderedColumns().some((col) => widths[col.field()] !== undefined);
  });

  /**
   * The table's own width. With every column's width recorded it is exactly their sum: `100%` would
   * share the difference out among the columns, and the one being dragged would not follow the
   * pointer. With some recorded — a column added since they were saved — it is at least that sum,
   * since a fixed layout gives an unsized column what is left, which can be nothing.
   */
  protected readonly tableWidth = computed(() => {
    const base = this.fullWidth() ? '100%' : 'fit-content';
    if (!this.hasSetWidths()) return base;
    if (this.resizeMode() === 'fit' && this.fullWidth()) return '100%';

    const widths = this.liveWidths();
    const parts = this.orderedColumns().map((col) => this.columnWidth(col) ?? UNSIZED_COLUMN_WIDTH);
    const sum = `calc(${[...parts, ...this.widthBesideColumns()].join(' + ')})`;
    const complete = this.orderedColumns().every((col) => widths[col.field()] !== undefined);
    return complete || !this.fullWidth() ? sum : `max(100%, ${sum})`;
  });

  /** Recorded widths already respect the minimums, and an automatic layout honours them itself. */
  protected readonly tableMinWidth = computed(() =>
    this.hasSetWidths() || !this.fullWidth()
      ? null
      : tableMinWidth(
          this.orderedColumns().map((col) => ({ width: col.width(), minWidth: col.minWidth() })),
          this.widthBesideColumns(),
        ),
  );

  private widthBesideColumns(): string[] {
    const parts: string[] = [];
    if (this.detailSlot()) parts.push('var(--gog-table-expand-col-width)');
    if (this.hasSelectionColumn()) parts.push('var(--gog-table-select-col-width)');
    if (this.showRowNumbers()) parts.push('var(--gog-table-num-col-width)');
    if (!this.maxHeight()) parts.push('2 * var(--gog-table-border-width)');
    return parts;
  }

  protected showsResizeHandle(index: number): boolean {
    if (!this.resizable()) return false;
    const columns = this.orderedColumns();
    if (!columns[index].resizable()) return false;
    return this.resizeMode() === 'expand' || !!columns[index + 1]?.resizable();
  }

  /** The name a resizable header states itself, or its handle's would be read as part of it. */
  protected headerName(col: GogColumn): string {
    return col.header() || col.field();
  }

  protected resizeNow(col: GogColumn): number | null {
    return this.liveWidths()[col.field()] ?? this.measuredWidths()[col.field()] ?? null;
  }

  protected resizeLimits(col: GogColumn): { min: number; max: number } {
    const available = this.availableWidth();
    const min = resolveCssLengthPx(col.minWidth(), available) || MIN_COLUMN_WIDTH;
    const max = Math.min(
      resolveCssLengthPx(col.maxWidth(), available) || MAX_COLUMN_WIDTH,
      this.widestHeld(col),
    );
    return { min, max: Math.max(min, max) };
  }

  /** A held column stops where the table, dragged further, would let go of all of them. */
  private widestHeld(col: GogColumn): number {
    const place = this.leadCells() + this.orderedColumns().indexOf(col);
    const { cells, start, end } = this.pins();
    const measured = this.frozenRoom();
    if (!measured || !cells[place]) return Infinity;
    return Math.floor(measured.widths[place] + measured.room / 2 - start - end);
  }

  /**
   * A column held at the end grows towards the start, so that is the side its handle is on. Not in
   * `'fit'` mode, where the edge is one shared with the next column.
   */
  protected resizesFromStart(index: number): boolean {
    return this.resizeMode() === 'expand' && !!this.pins().cells[this.leadCells() + index]?.end;
  }

  private resizeDirection(handle: HTMLElement, index: number): 1 | -1 {
    return this.readsRightToLeft(handle) === this.resizesFromStart(index) ? 1 : -1;
  }

  private measureColumns(): GogMeasuredColumn[] {
    this.availableWidth.set((this.elRef.nativeElement as HTMLElement).clientWidth);
    const row = this.titleRow()?.nativeElement as HTMLElement | undefined;
    const lead = this.leadCells();
    return this.orderedColumns().map((col, index) => ({
      field: col.field(),
      width: row?.children[index + lead]?.getBoundingClientRect().width ?? 0,
      ...this.resizeLimits(col),
    }));
  }

  protected onResizeFocus(): void {
    this.measuredWidths.set(
      Object.fromEntries(this.measureColumns().map((col) => [col.field, Math.round(col.width)])),
    );
  }

  protected onResizeStart(col: GogColumn, index: number, event: PointerEvent): void {
    if (event.button !== 0 || this.resizing()) return;
    const handle = event.currentTarget as HTMLElement;
    handle.setPointerCapture?.(event.pointerId);
    const columns = this.measureColumns();
    this.resizing.set({
      field: col.field(),
      pointerId: event.pointerId,
      startX: event.clientX,
      direction: this.resizeDirection(handle, index),
      index,
      columns,
      widths: this.givenColumnWidths(),
    });
  }

  protected onResizeMove(event: PointerEvent): void {
    const drag = this.resizing();
    if (!drag || drag.pointerId !== event.pointerId) return;
    const delta = (event.clientX - drag.startX) * drag.direction;
    this.resizing.set({
      ...drag,
      widths: {
        ...this.givenColumnWidths(),
        ...resizeColumns(drag.columns, drag.index, delta, this.resizeMode()),
      },
    });
  }

  protected onResizeEnd(event: PointerEvent): void {
    const drag = this.resizing();
    if (!drag || drag.pointerId !== event.pointerId) return;
    this.resizing.set(null);
    // Unchanged for a press with no movement, and the model then emits nothing.
    this.columnWidths.set(drag.widths);
  }

  protected onResizeCancel(): void {
    this.resizing.set(null);
  }

  protected onResizeKeydown(index: number, event: KeyboardEvent): void {
    if (event.key === 'Escape' && this.resizing()) {
      event.preventDefault();
      // Not also the dialog's this table may sit in.
      event.stopPropagation();
      this.resizing.set(null);
      return;
    }
    const step = event.shiftKey ? RESIZE_LARGE_STEP : RESIZE_STEP;
    const direction = this.resizeDirection(event.currentTarget as HTMLElement, index);
    const deltas: Partial<Record<string, number>> = {
      ArrowRight: step * direction,
      ArrowLeft: -step * direction,
      Home: -MAX_COLUMN_WIDTH,
    };
    const delta = deltas[event.key];
    if (delta === undefined || this.resizing()) return;
    event.preventDefault();
    this.columnWidths.set({
      ...this.givenColumnWidths(),
      ...resizeColumns(this.measureColumns(), index, delta, this.resizeMode()),
    });
  }

  // ── Column order ─────────────────────────────────────────────────────────────

  protected readonly reorderShortcuts = 'Control+Shift+ArrowLeft Control+Shift+ArrowRight';
  /** A header being dragged, once past the threshold, and the gap it would drop into. */
  protected readonly reordering = signal<{
    readonly col: GogColumn;
    readonly gap: number;
    /** The header under the pointer, in px from the wrapper's corner and never outside the wrapper. */
    readonly ghost: { left: number; top: number; width: number; height: number };
    /** Where the column would land; `null` beside its own place, where a drop changes nothing. */
    readonly line: { left: number; top: number; height: number } | null;
  } | null>(null);
  /** Only numbers beside the column's own name, so there is nothing here to translate. */
  protected readonly moveAnnouncement = signal('');
  private readonly injector = inject(Injector);
  private endReorder: (() => void) | null = null;
  /** Set while the click that ends a drag is on its way to the sort button under it. */
  private dragJustEnded = false;

  /** A sortable header has its button to focus; the others take it themselves. */
  protected takesHeaderFocus(col: GogColumn): boolean {
    return this.reorderable() && !(col.sortable() && !this.loading());
  }

  protected onReorderStart(col: GogColumn, index: number, event: PointerEvent): void {
    // A finger's drag scrolls the table, and the browser would cancel ours for it.
    if (!this.reorderable() || event.button !== 0 || event.pointerType === 'touch') return;
    const header = event.currentTarget as HTMLElement;
    if (!this.isHeaderItself(header, event.target as HTMLElement)) return;

    this.endReorder?.();
    const startX = event.clientX;
    let pointerX = startX;
    let pointerY = event.clientY;
    const grabbed = header.getBoundingClientRect();
    const grip = { x: startX - grabbed.left, y: pointerY - grabbed.top };
    let frame: number | null = null;
    const rightToLeft = this.readsRightToLeft(header);
    const listeners = new AbortController();
    const viewport = header.closest<HTMLElement>('.gog-scroll__viewport');
    const part = this.partOf(col);

    const update = () => {
      const wrapper = this.wrapper().nativeElement;
      const around = wrapper.getBoundingClientRect();
      const within = (offset: number, most: number) => Math.max(0, Math.min(offset, most));
      const { width, height } = grabbed;
      const seen = this.partInSight(col, viewport?.getBoundingClientRect() ?? around, rightToLeft);
      const gap = this.gapAt(clamp(pointerX, seen.left, seen.right), rightToLeft, part);
      this.reordering.set({
        col,
        gap,
        ghost: {
          left: within(pointerX - grip.x - around.left, around.width - width),
          top: within(pointerY - grip.y - around.top, around.height - height),
          width,
          height,
        },
        line:
          gap === index || gap === index + 1
            ? null
            : this.dropLine(gap, rightToLeft, around, seen, part),
      });
    };
    const scrollAtEdge = () => {
      frame = null;
      // The held columns are all in sight.
      if (!viewport || (col.frozen() && this.pins().cells.length)) return;
      const { left, right } = this.partInSight(col, viewport.getBoundingClientRect(), rightToLeft);
      const before = viewport.scrollLeft;
      if (pointerX < left + DRAG_SCROLL_EDGE) viewport.scrollLeft -= DRAG_SCROLL_STEP;
      else if (pointerX > right - DRAG_SCROLL_EDGE) viewport.scrollLeft += DRAG_SCROLL_STEP;
      if (viewport.scrollLeft === before) return;
      update();
      frame = requestAnimationFrame(scrollAtEdge);
    };
    const end = () => {
      listeners.abort();
      if (frame !== null) cancelAnimationFrame(frame);
      this.reordering.set(null);
      this.endReorder = null;
    };
    this.endReorder = end;

    // On the document and not by capture: a captured press would deliver its click to the cell
    // instead of the sort button.
    const { signal } = listeners;
    const owner = header.ownerDocument;
    owner.addEventListener(
      'pointermove',
      (move) => {
        if (move.pointerId !== event.pointerId) return;
        // Released somewhere this page could not see.
        if (move.buttons === 0) return end();
        pointerX = move.clientX;
        pointerY = move.clientY;
        if (!this.reordering() && Math.abs(pointerX - startX) < DRAG_THRESHOLD) return;
        update();
        frame ??= requestAnimationFrame(scrollAtEdge);
      },
      { signal },
    );
    owner.addEventListener(
      'pointerup',
      (up) => {
        if (up.pointerId !== event.pointerId) return;
        const drag = this.reordering();
        end();
        if (!drag) return;
        this.dragJustEnded = true;
        setTimeout(() => (this.dragJustEnded = false));
        this.moveColumn(col, drag.gap);
      },
      { signal },
    );
    owner.addEventListener('pointercancel', end, { signal });
    owner.addEventListener(
      'keydown',
      (key) => {
        if (key.key !== 'Escape' || !this.reordering()) return;
        key.preventDefault();
        // Not also the dialog's this table may sit in.
        key.stopPropagation();
        end();
      },
      { signal, capture: true },
    );
  }

  protected onReorderKeydown(col: GogColumn, index: number, event: KeyboardEvent): void {
    if (!this.reorderable() || !event.ctrlKey || !event.shiftKey || event.altKey) return;
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    const header = event.currentTarget as HTMLElement;
    const target = event.target as HTMLElement;
    // In a field inside a header template this combination selects a word.
    if (!this.isHeaderItself(header, target)) return;
    event.preventDefault();

    const forward = (event.key === 'ArrowRight') !== this.readsRightToLeft(header);
    const gap = forward ? index + 2 : index - 1;
    const part = this.partOf(col);
    if (gap < part.from || gap > part.to) return;
    this.moveColumn(col, gap);
    // Moving the cell in the document drops its focus, and the next press needs it.
    afterNextRender(() => target.focus(), { injector: this.injector });
  }

  /** Not a control of its own: the resize handle, or something in a header template. */
  private isHeaderItself(header: HTMLElement, target: HTMLElement): boolean {
    const control = target.closest(
      'button, a, input, select, textarea, label, [tabindex], [contenteditable]',
    );
    return (
      !control ||
      control === header ||
      !header.contains(control) ||
      control.classList.contains('gog-table__sort-button')
    );
  }

  private titleCells(): Element[] {
    const row = this.titleRow()?.nativeElement as HTMLElement | undefined;
    return Array.from(row?.children ?? []).slice(-this.orderedColumns().length);
  }

  /** The gaps a column can be moved to: the frozen ones stay among themselves, and so do the rest. */
  private partOf(col: GogColumn): { from: number; to: number } {
    const edges = this.orderedColumns().map((column) => column.frozen());
    return { from: edges.indexOf(col.frozen()), to: edges.lastIndexOf(col.frozen()) + 1 };
  }

  /** `seen` without what the held columns cover, for a column that scrolls under them. */
  private partInSight(col: GogColumn, seen: DOMRect, rightToLeft: boolean): DOMRect {
    if (col.frozen()) return seen;
    const { start, end } = this.pins();
    const left = seen.left + (rightToLeft ? end : start);
    return new DOMRect(left, seen.top, seen.width - start - end, seen.height);
  }

  /** The line at `gap`, as tall as what is in sight of the table. */
  private dropLine(
    gap: number,
    rightToLeft: boolean,
    around: DOMRect,
    seen: DOMRect,
    part: { to: number },
  ) {
    const cells = this.titleCells();
    // The cell after the last of a part is held elsewhere.
    const after = gap === part.to;
    const { left, width } = cells[after ? gap - 1 : gap].getBoundingClientRect();
    const edge = after === rightToLeft ? left : left + width;
    return {
      left: Math.max(seen.left, Math.min(edge, seen.left + seen.width)) - around.left,
      top: seen.top - around.top,
      height: seen.height,
    };
  }

  /** The gap of `part` nearest the pointer, 0 being before the first column. */
  private gapAt(
    pointerX: number,
    rightToLeft: boolean,
    { from, to }: { from: number; to: number },
  ): number {
    const passed = this.titleCells()
      .slice(from, to)
      .filter((cell) => {
        const { left, width } = cell.getBoundingClientRect();
        const middle = left + width / 2;
        return rightToLeft ? pointerX < middle : pointerX > middle;
      });
    return from + passed.length;
  }

  private moveColumn(col: GogColumn, gap: number): void {
    const fields = this.orderedColumns().map((column) => column.field());
    const from = fields.indexOf(col.field());
    if (from < 0 || gap === from || gap === from + 1) return;
    const moved = moveToGap(fields, from, gap);
    // The order as if nothing were frozen, so that a column let go of returns to its own place.
    const { from: first, to } = this.partOf(col);
    const part = moved.slice(first, to);
    const arranged = this.arrangedColumns().map((column) => column.field());
    const places = new Set(part);
    const order = arranged.map((field) => (places.has(field) ? part.shift()! : field));
    this.columnOrder.set(mergeOrder(order, this.givenColumnOrder()));
    this.moveAnnouncement.set(
      `${this.headerName(col)}: ${moved.indexOf(col.field()) + 1} / ${moved.length}`,
    );
  }

  private readsRightToLeft(element: HTMLElement): boolean {
    return getComputedStyle(element).direction === 'rtl';
  }

  protected readonly hasFilterRow = computed(() => this.showHeader() && this.showColumnFilters());
  /** A step under the rows' own size, so that the second header row stays lower than the first. */
  protected readonly columnFilterSize = computed<GogSize>(() => {
    const size = this.resolvedSize();
    if (size === 'slg') return 'md';
    return size === 'lg' || size === 'md' ? 'sm' : 'xsm';
  });

  protected filterText(col: GogColumn): string {
    const value = this.givenColumnFilters()[col.field()];
    return value == null ? '' : String(value);
  }

  protected filterContext(col: GogColumn): GogColumnFilterContext {
    const field = col.field();
    return {
      ...this.headerContext(col),
      value: this.givenColumnFilters()[field] ?? null,
      set: (value) => this.setColumnFilter(field, value),
      size: this.columnFilterSize(),
    };
  }
  private readonly headerRowCount = computed(
    () => (this.showHeader() ? 1 : 0) + (this.hasFilterRow() ? 1 : 0),
  );

  private readonly wrapper = viewChild.required<ElementRef<HTMLElement>>('wrapper');
  private readonly titleRow = viewChild('titleRow', { read: ElementRef });
  /** Where a pinned filter row sticks: below the titles, whose height only layout knows. */
  protected readonly filterRowTop = signal<number | null>(null);

  /** The table's own scroller, measured for the window's viewport — see the constructor. */
  private readonly scroller = viewChild('scroller', { read: ElementRef });
  private readonly scrollArea = viewChild('scroller', { read: GogScrollComponent });
  private readonly thead = viewChild('thead', { read: ElementRef });

  /** The pinned header's height, measured while one is pinned — see the constructor. */
  private readonly pinnedHeaderHeight = signal(0);

  /**
   * Starts `gog-scroll`'s vertical track below a pinned header. The header sits over the top of the
   * viewport, so a track running the viewport's full height put the thumb over the header, beside
   * no rows at all.
   */
  protected readonly scrollTrackStart = computed(() => {
    const height = this.pinnedHeaderHeight();
    return height > 0 ? `${height}px` : null;
  });

  /**
   * `maxHeight` resolved to px, as the viewport's stand-in until the scroller is measured.
   *
   * Only `px`, `%` and `vh` can be resolved from the string alone. Anything else — `rem`, `em`,
   * `calc()` — falls back to the assumed height rather than to 0: 0 reads as "no viewport" and
   * the first frame rendered every row, 10 000 of them for a `20rem` table, until a scroll. The
   * server, which has no window, used to return 0 for every unit and so prerendered every row.
   *
   * A computed rather than a value seeded on open, which is what this was first written as and is
   * wrong for a reason worth keeping: a component's constructor runs before its inputs are set, so
   * a seed taken there reads `maxHeight` as `null` and the first frame renders the whole table —
   * exactly the frame the seed exists to prevent.
   */
  private readonly maxHeightPx = computed(() => {
    const max = this.maxHeight();
    if (!max) return 0;
    return resolveCssLengthPx(max, ASSUMED_VIEWPORT_HEIGHT) ?? ASSUMED_VIEWPORT_HEIGHT;
  });

  private readonly rowWindow = new GogVariableWindow({
    count: computed(() => this.visibleRows().length),
    estimatedRowHeight: this.estimatedRowHeight,
    viewportHeight: computed(() => {
      const reported = this.viewport().height;
      return reported > 0 ? reported : this.maxHeightPx();
    }),
    scrollTop: computed(() => this.viewport().scrollTop),
  });

  protected readonly rowRange = computed(() =>
    this.windowingActive() ? this.rowWindow.range() : { start: 0, end: this.visibleRows().length },
  );

  /**
   * What the template loops over. The same array instance as `visibleRows()` when not windowing,
   * so nothing re-renders for the sake of a slice that changed nothing.
   */
  protected readonly renderedRows = computed(() => {
    const all = this.visibleRows();
    const { start, end } = this.rowRange();
    return start === 0 && end === all.length ? all : all.slice(start, end);
  });

  /** Filler above and below the rendered rows, as `<tr>` heights. */
  protected readonly padBefore = computed(() =>
    this.windowingActive() ? this.rowWindow.padBefore() : 0,
  );
  protected readonly padAfter = computed(() =>
    this.windowingActive() ? this.rowWindow.padAfter() : 0,
  );

  /**
   * A rendered row's index **within the page**, which is what every index this component hands out
   * has always meant.
   *
   * Three places read it and all three would have changed meaning silently under a window:
   * `gogRowClick`'s `index` (public API, documented as the index within the page), the
   * `showRowNumbers` column, and `GogColumnBodyContext.index` in every consumer's cell template.
   * The same trap `gog-autocomplete`'s option id hit one iteration earlier.
   */
  protected rowIndexOf(renderedIndex: number): number {
    return this.rowRange().start + renderedIndex;
  }

  /** Total rows the grid claims, header included — `null` when every row is present anyway. */
  protected readonly ariaRowCount = computed(() =>
    this.windowingActive() ? this.visibleRows().length + this.headerRowCount() : null,
  );

  /** 1-based position of a rendered row in the grid, counting the header rows first. */
  protected ariaRowIndex(renderedIndex: number): number | null {
    return this.windowingActive()
      ? this.rowIndexOf(renderedIndex) + this.headerRowCount() + 1
      : null;
  }

  /** `(gogScroll)` on the table's own scroller. */
  protected onTableScroll(metrics: GogScrollMetrics): void {
    if (this.frozenEdges().length) this.measureUnder(metrics);
    this.viewport.update((viewport) => ({
      scrollTop: metrics.scrollTop,
      // A zero is "not laid out yet", not "no viewport" -- the scroller's first emission can land
      // before the table has a height, and believing it renders every row for a frame.
      height: metrics.clientHeight > 0 ? metrics.clientHeight : viewport.height,
    }));
    this.releaseFocusLeavingTheWindow();
  }

  /**
   * With `interactiveRows`, every row is a tab stop. A row scrolled out of the window is
   * unmounted, and an unmounted element holding focus drops it on `<body>` -- where the arrow keys
   * scroll the page instead of the table.
   *
   * Focus goes to the scroll region instead, which `gog-scroll` already makes a tab stop
   * (`role="region"`, `tabindex="0"`) and which is where scrolling is driven from anyway.
   *
   * Runs after the viewport signal moves, so `rowRange()` is already the new range -- and before
   * the re-render, so the row still exists to be recognised. After the unmount there is nothing
   * left to ask whether it held focus.
   */
  private releaseFocusLeavingTheWindow(): void {
    if (!this.isBrowser || !this.windowingActive() || !this.rowsInteractive()) return;

    const host = this.elRef.nativeElement as HTMLElement;
    const focused = document.activeElement;
    if (!(focused instanceof HTMLElement) || !host.contains(focused)) return;
    if (!focused.classList.contains('gog-table__row')) return;

    const index = Number(focused.dataset['gogRowIndex']);
    if (!Number.isFinite(index)) return;

    const { start, end } = this.rowRange();
    if (index >= start && index < end) return;

    host.querySelector<HTMLElement>('.gog-scroll__viewport')?.focus();
  }

  /**
   * Reads the rendered rows and tells the window what they really measured.
   *
   * The return value is the part that matters and the part the arithmetic does not make obvious:
   * correcting a row *above* the viewport moves everything below it, under the reader, while they
   * are scrolling. Adding that delta to the scroller holds the visible rows still.
   */
  private measureRenderedRows(): void {
    if (!this.isBrowser || !this.windowingActive()) return;

    const host = this.elRef.nativeElement as HTMLElement;
    const rows = Array.from(
      host.querySelectorAll<HTMLElement>('tbody .gog-table__row[data-gog-row-index]'),
    );
    if (rows.length === 0) return;

    const heights = new Map<number, number>();
    for (const row of rows) {
      const index = Number(row.dataset['gogRowIndex']);
      const height = row.getBoundingClientRect().height;
      if (!Number.isFinite(index) || height <= 0) continue;
      heights.set(index, height);
    }
    if (heights.size === 0) return;

    /*
     * The first batch of rendered rows replaces the constant seed, so every row nobody has looked
     * at is estimated from this table's own geometry rather than from a number in this file.
     *
     * **The median of the batch, not its first row.** Taking row 0 was the first version and it is
     * wrong wherever the tall rows are not evenly spread: the showcase's own demo makes every
     * seventh row wrap, row 0 among them, so the estimate came out 65% high and all 10 000 rows
     * were sized from the one row that least resembles them. The median is the row a reader would
     * point at and say "that is what a row looks like here".
     *
     * Seeded once and then held. An estimate that keeps moving re-sizes every unmeasured row above
     * the viewport, and *that* shift is invisible to `applyMeasurements` — it is not a measurement
     * — so it would move the content under the reader with no delta to correct it.
     */
    if (!this.rowHeightSeeded) {
      const sorted = [...heights.values()].sort((a, b) => a - b);
      const median = sorted[Math.floor(sorted.length / 2)];
      this.rowHeightSeeded = true;
      if (median > 0 && Math.abs(this.estimatedRowHeight() - median) > 0.5) {
        this.estimatedRowHeight.set(median);
      }
    }

    const delta = this.rowWindow.applyMeasurements(heights);
    if (delta === 0) return;

    const viewportEl = host.querySelector<HTMLElement>('.gog-scroll__viewport');
    if (viewportEl) viewportEl.scrollTop = viewportEl.scrollTop + delta;
    this.viewport.update((viewport) => ({ ...viewport, scrollTop: viewport.scrollTop + delta }));
  }

  // ── Frozen columns ──────────────────────────────────────────────────────────

  /** The cells of a row before the columns' own, held together with the first column. */
  protected readonly leadCells = computed(() => this.emptyColspan() - this.orderedColumns().length);
  /** The edge each cell of a row is to be held at; empty in a table with no frozen column. */
  private readonly frozenEdges = computed<readonly GogColumnFrozen[]>(() => {
    const edges = this.orderedColumns().map((col) => col.frozen());
    if (!edges.some(Boolean)) return [];
    const lead: GogColumnFrozen = edges[0] === 'start' ? 'start' : false;
    return [...Array.from({ length: this.leadCells() }, () => lead), ...edges];
  });
  /** `null` until measured, and on the server: nothing is held then. */
  private readonly frozenRoom = signal<GogTableRoom | null>(null, {
    equal: (a, b) =>
      a === b || (!!a && !!b && a.room === b.room && a.widths.join() === b.widths.join()),
  });
  /** What a group's heading has to stay in; `null` where nothing is held. */
  protected readonly headingRoom = computed(() =>
    this.pins().cells.length ? `${this.frozenRoom()!.room}px` : null,
  );
  protected readonly pins = computed<GogTablePins>(() => {
    const room = this.frozenRoom();
    const edges = this.frozenEdges();
    return room && edges.length ? pinCells(edges, room) : NO_PINS;
  });
  /** Whether something has gone under the held cells, on either side. */
  protected readonly scrolledUnder = signal(
    { start: false, end: false },
    { equal: (a, b) => a.start === b.start && a.end === b.end },
  );

  private measureUnder(viewport: { scrollLeft: number; scrollWidth: number; clientWidth: number }) {
    // Under RTL `scrollLeft` counts down from zero.
    const passed = Math.abs(viewport.scrollLeft);
    const left = viewport.scrollWidth - viewport.clientWidth - passed;
    this.scrolledUnder.set({ start: passed > 1, end: left > 1 });
  }

  private rowHeightSeeded = false;
  private cappedHeightWarned = false;
  private measureFrame: number | null = null;

  private scheduleRowMeasure(): void {
    if (!this.isBrowser || this.measureFrame !== null) return;
    this.measureFrame = requestAnimationFrame(() => {
      this.measureFrame = null;
      this.measureRenderedRows();
    });
  }

  readonly emptyColspan = computed(
    () =>
      this.orderedColumns().length +
      (this.showRowNumbers() ? 1 : 0) +
      (this.hasSelectionColumn() ? 1 : 0) +
      (this.detailSlot() ? 1 : 0),
  );

  /**
   * Identity for selection and `@for` tracking. `dataKey`'s value when set, the row object
   * otherwise — the object works for a static data set and breaks the moment rows are re-fetched,
   * which is exactly what `dataKey` is for.
   */
  protected rowKey(row: T): unknown {
    const key = this.dataKey();
    return key ? getByPath(row, key) : row;
  }

  protected isSelected(row: T): boolean {
    const checks = this.checks();
    if (checks) return checks.get(this.treeKey(row)) === 'on';
    const key = this.rowKey(row);
    return this.givenSelection().some((selected) => this.rowKey(selected) === key);
  }

  /** Every row's checkbox under `selectionCascade`, or `null` without it. */
  private readonly checks = computed<ReadonlyMap<string, GogTreeCheck> | null>(() =>
    this.selectionCascade() && this.selectionMode() === 'multiple' && this.isTree()
      ? this.tree.checksOf(this.selectedKeys())
      : null,
  );
  private readonly selectedKeys = computed(
    () => new Set(this.givenSelection().map((row) => this.treeKey(row))),
  );

  protected isPartlySelected(row: T): boolean {
    return this.checks()?.get(this.treeKey(row)) === 'partial';
  }

  /** Under `selectionCascade`: flips what is under `rows`, and leaves what a filter hides. */
  private flipBranches(rows: readonly T[]): void {
    const { byKey } = this.tree.items();
    const targets = rows.flatMap((row) => byKey.get(this.treeKey(row)) ?? []);
    const checked = this.tree.flip(targets, this.selectedKeys(), this.found()?.kept);
    // Rows that are not here, on another page of a `lazy` table or not fetched yet, stay selected.
    const elsewhere = this.givenSelection().filter((row) => !byKey.has(this.treeKey(row)));
    this.selection.set([...checked.map((item) => item.node), ...elsewhere]);
  }

  private readonly openDetails = computed(
    () => new Set(this.givenExpandedRows().map((row) => this.rowKey(row))),
  );

  protected canExpand(row: T): boolean {
    return !!this.detailSlot() && (this.rowExpandable()?.(row) ?? true);
  }

  protected isExpanded(row: T): boolean {
    return this.openDetails().has(this.rowKey(row)) && this.canExpand(row);
  }

  protected toggleExpanded(row: T, event: Event): void {
    // As with the checkbox, opening a row is not also a press on it.
    event.stopPropagation();
    const key = this.rowKey(row);
    const others = this.givenExpandedRows().filter((entry) => this.rowKey(entry) !== key);
    if (this.isExpanded(row)) this.expandedRows.set(others);
    else this.expandedRows.set(this.expandMode() === 'single' ? [row] : [...others, row]);
  }

  /** All rows on the current page are selected — drives the header checkbox. */
  protected readonly allPageRowsSelected = computed(() => {
    const rows = this.visibleRows();
    return rows.length > 0 && rows.every((row) => this.isSelected(row));
  });

  /** Some but not all — the header checkbox's indeterminate state. */
  protected readonly somePageRowsSelected = computed(() => {
    const rows = this.visibleRows();
    const some = rows.some((row) => this.isSelected(row) || this.isPartlySelected(row));
    return some && !this.allPageRowsSelected();
  });

  protected toggleRowSelection(row: T, selected: boolean): void {
    if (this.selectionMode() === 'single') {
      this.selection.set(selected ? [row] : []);
      return;
    }

    if (this.checks()) {
      this.flipBranches([row]);
      return;
    }

    const key = this.rowKey(row);
    const without = this.givenSelection().filter((entry) => this.rowKey(entry) !== key);
    this.selection.set(selected ? [...without, row] : without);
  }

  /**
   * Header checkbox: selects or clears **the current page**, not the whole data set. Anything
   * else would be a lie in `lazy` mode, where the table has never seen the other pages — and
   * inconsistent between the two modes, which is worse than either behaviour alone.
   */
  protected toggleAllOnPage(selected: boolean): void {
    if (this.checks()) {
      this.flipBranches(this.pageRows());
      return;
    }

    const rows = this.visibleRows();
    const pageKeys = new Set(rows.map((row) => this.rowKey(row)));
    const offPage = this.givenSelection().filter((entry) => !pageKeys.has(this.rowKey(entry)));

    this.selection.set(selected ? [...offPage, ...rows] : offPage);
  }

  constructor() {
    effect(() => {
      if (!this.loadChildren()) return;
      const waiting = this.treeRows()?.filter((row) => row.open && row.item.unknown) ?? [];
      untracked(() => waiting.forEach((row) => this.tree.load(row.item)));
    });
    this.tree.onLoadError((item, error) => {
      this.expandedKeys.set(this.givenExpandedKeys().filter((key) => gogTreeKey(key) !== item.key));
      this.filterToggles.update((toggles) => new Map(toggles).set(item.key, false));
      this.gogLoadError.emit({ row: item.node, error });
    });

    /*
     * The scroller's laid-out height, as soon as it has one. `(gogScroll)` reports it too, but
     * only on a scroll, and until then the window ran on `maxHeightPx`'s estimate — so a table
     * nobody scrolled kept whatever that estimate rendered.
     */
    effect((onCleanup) => {
      const element = this.scroller()?.nativeElement as HTMLElement | undefined;
      if (!this.isBrowser || !element || !this.windowingActive()) return;
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(([entry]) => {
        const height = entry.contentRect.height;
        if (height > 0) this.viewport.update((viewport) => ({ ...viewport, height }));
      });
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });

    effect((onCleanup) => {
      const element = this.thead()?.nativeElement as HTMLElement | undefined;
      if (!this.isBrowser || !element || !this.stickyHeader() || !this.maxHeight()) {
        this.pinnedHeaderHeight.set(0);
        return;
      }
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.pinnedHeaderHeight.set(element.getBoundingClientRect().height);
      });
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });

    effect((onCleanup) => {
      const element = this.titleRow()?.nativeElement as HTMLElement | undefined;
      if (!this.isBrowser || !element || !this.stickyHeader() || !this.hasFilterRow()) {
        this.filterRowTop.set(null);
        return;
      }
      if (typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver(() => {
        this.filterRowTop.set(element.getBoundingClientRect().height);
      });
      observer.observe(element);
      onCleanup(() => observer.disconnect());
    });

    /*
     * The held columns. Measured, since a fixed layout shares spare room out and a stated width is not
     * always the drawn one; from the titles, or from the first row where there are none.
     */
    afterRenderEffect({
      read: (onCleanup) => {
        const scroller = this.scroller()?.nativeElement as HTMLElement | undefined;
        const titles = this.titleRow()?.nativeElement as HTMLElement | undefined;
        if (!scroller || !this.frozenEdges().length) return this.frozenRoom.set(null);
        if (!titles) this.renderedRows();
        const row = titles ?? scroller.querySelector('.gog-table__row');
        if (!row) return this.frozenRoom.set(null);

        const viewport = scroller.querySelector('.gog-scroll__viewport')!;
        const cells = Array.from(row.children);
        const measure = () => {
          this.frozenRoom.set({
            widths: cells.map((cell) => cell.getBoundingClientRect().width),
            room: viewport.clientWidth,
          });
          this.measureUnder(viewport);
        };
        measure();
        if (typeof ResizeObserver === 'undefined') return;
        const observer = new ResizeObserver(measure);
        [viewport, ...cells].forEach((element) => observer.observe(element));
        onCleanup(() => observer.disconnect());
      },
    });
    /* What takes the focus is scrolled into sight beside the held columns, and not under them. */
    afterRenderEffect({
      write: (onCleanup) => {
        const { start, end } = this.pins();
        const viewport = (
          this.scroller()?.nativeElement as HTMLElement | undefined
        )?.querySelector<HTMLElement>('.gog-scroll__viewport');
        if (!viewport || !(start + end)) return;
        viewport.style.scrollPaddingInline = `${start}px ${end}px`;
        onCleanup(() => (viewport.style.scrollPaddingInline = ''));
      },
    });

    /*
     * `gogPageChange` for user navigation and clamps, but *not* for the reset that follows a new
     * sort: `currentPage` snapping back to 1 there is part of the sort, and a lazy consumer
     * refetching from both events would fire two requests for one user action. Detected by the
     * sort having changed in the same computation, and skipped. A new filter's reset is the same.
     */
    let previous: { page: number; sort: SortState; size: number; filter: unknown } | null = null;
    effect(() => {
      const page = this.currentPage();
      const sort = this.sortState();
      const size = this.pageSize();
      const filter = this.filterState();
      const causedByOther =
        previous &&
        (previous.sort !== sort || previous.size !== size || previous.filter !== filter);
      if (previous && previous.page !== page && !causedByOther) {
        this.gogPageChange.emit(page);
      }
      previous = { page, sort, size, filter };
    });

    effect(() => {
      if (!isDevMode() || !this.lazy() || this.pageSize() <= 0) return;
      if (this.totalRecords() === null) {
        console.warn(
          "[gog-table] `lazy` with a `pageSize` but no `totalRecords`: the table cannot know how many pages exist, so pagination stays hidden. Pass the server's total row count.",
        );
      }
    });

    /*
     * The one limit windowing has that the browser imposes rather than this library. Warned once,
     * not per measurement: the total climbs as rows are measured, and an effect that re-warned on
     * every correction would bury the page it is trying to help.
     */
    effect(() => {
      if (!isDevMode() || !this.windowingActive() || this.cappedHeightWarned) return;
      const total = this.rowWindow.totalHeight();
      if (total <= ELEMENT_HEIGHT_CAP) return;
      untracked(() => {
        this.cappedHeightWarned = true;
        console.warn(
          `[gog-table] this windowed table is ${Math.round(total)}px tall, past the ${ELEMENT_HEIGHT_CAP}px a browser will render. The rows are still correct, but the scrollbar no longer reaches the end of the data. Page the data, or raise the row height.`,
        );
      });
    });

    effect(() => {
      if (!isDevMode() || !this.lazy() || !this.givenFilter()) return;
      console.warn(
        '[gog-table] `filter` does nothing with `lazy`: the table holds one page, and the rest is on the server. Send the text with your request instead.',
      );
    });

    effect(() => {
      if (!isDevMode() || this.showColumnFilters()) return;
      if (!this.columns().some((col) => col.filterTemplate())) return;
      console.warn('[gog-table] a `gogColumnFilter` shows only with `showColumnFilters` on.');
    });

    /*
     * `virtualize` needs both, and does nothing without either, so say which is missing rather
     * than let a consumer conclude the input is broken. Both are hard requirements for reasons
     * measured in `docs/table-virtualization.md`, not preferences.
     */
    effect(() => {
      if (!isDevMode() || !this.virtualize()) return;
      if (!this.maxHeight()) {
        console.warn(
          '[gog-table] `virtualize` needs `maxHeight`: without it the table never scrolls vertically on its own, so there is no viewport to window against. Windowing is off.',
        );
      }
      if (!this.fullWidth()) {
        console.warn(
          '[gog-table] `virtualize` needs `fullWidth`: `fullWidth="false"` lays the table out with `table-layout: auto`, which sizes columns from the rows that are rendered — so a windowed table would move its own columns as you scroll. Windowing is off.',
        );
      }
      if (this.detailSlot()) {
        console.warn(
          '[gog-table] `virtualize` does not work with `gogRowDetail` yet: the window measures rows, and an open detail adds height that belongs to none. Windowing is off.',
        );
      }
      if (this.groupBy()) {
        console.warn(
          '[gog-table] `virtualize` does not work with `groupBy` yet: the window measures rows, and a group heading adds height that belongs to none. Windowing is off.',
        );
      }
    });

    effect(() => {
      if (!isDevMode() || !this.asksForTree()) return;
      if (!this.dataKey()) {
        console.warn(
          '[gog-table] `rowChildren` and `loadChildren` need `dataKey`: an open row is remembered by its key. The nested rows are not shown.',
        );
        return;
      }
      if (this.groupBy()) {
        console.warn(
          '[gog-table] `groupBy` does nothing in a table with nested rows: they are already grouped by their parents.',
        );
      }
      if (this.virtualize()) {
        console.warn(
          '[gog-table] `virtualize` does not work with nested rows yet. Windowing is off.',
        );
      }
    });

    effect(() => {
      if (!isDevMode() || !this.groupField()) return;
      if (this.groupDisplay() !== 'span' || this.spanField() || !this.columns().length) return;
      console.warn(
        this.detailSlot()
          ? '[gog-table] `groupDisplay="span"` does not work with `gogRowDetail`: an open detail would have to cross the spanning cell. The groups have headings instead.'
          : `[gog-table] \`groupDisplay="span"\` needs a column for "${this.groupBy()}", as its cell is the one that spans. The groups have headings instead.`,
      );
    });

    /*
     * Measure after every render that changes what is on screen. This converges rather than
     * looping: `applyMeasurements` writes nothing when the rows measure what it already believed,
     * so the effect stops re-triggering itself as soon as the window is telling the truth.
     */
    effect(() => {
      this.renderedRows();
      this.rowRange();
      this.givenColumnWidths();
      if (this.windowingActive()) this.scheduleRowMeasure();
    });

    /*
     * A cached height belongs to a row, and all but the last of these change which rows
     * the indices refer to; the last rewraps every cell. Keeping the measurements across a sort would place the new rows using the
     * old rows' heights — which is not a small error, because sorting is exactly what moves a tall
     * row from the bottom of the list to the top.
     */
    effect(() => {
      this.value();
      this.filterState();
      this.sortState();
      this.currentPage();
      this.pageSize();
      this.givenColumnWidths();
      /*
       * `untracked` is load-bearing, and it took a live session to see why.
       *
       * `reset()` *reads* the window's measurement signal to decide whether it has anything to
       * clear. Called bare inside this effect, that read becomes one of the effect's dependencies
       * — so measuring wrote the signal, this effect re-ran, and it cleared the measurements that
       * had just been taken. A ping-pong, and the table ran on the estimate for ever while looking
       * entirely correct: the rows were right, the heights were right, and only the scroll height
       * was quietly the estimate times the row count.
       *
       * The reads above are the intended dependencies. Anything this effect *does* is not.
       */
      untracked(() => {
        this.rowWindow.reset();
        this.rowHeightSeeded = false;
      });
    });

    this.ownDestroyRef.onDestroy(() => {
      this.endReorder?.();
      this.tree.cancel();
      if (this.measureFrame !== null) cancelAnimationFrame(this.measureFrame);
    });
  }

  /** The `gogColumnBody` template declared inside the column, if it has one. */
  getBodyTemplate(col: GogColumn): TemplateRef<unknown> | null {
    return (col.bodyTemplate()?.templateRef as TemplateRef<unknown> | undefined) ?? null;
  }

  /** The `gogColumnHeader` template declared inside the column, if it has one. */
  getHeaderTemplate(col: GogColumn): TemplateRef<unknown> | null {
    return (col.headerTemplate()?.templateRef as TemplateRef<unknown> | undefined) ?? null;
  }

  protected cellClass(col: GogColumn, row: T, index: number, held?: string): string {
    const cellClass = col.cellClass();
    const own = typeof cellClass === 'function' ? cellClass(row, index) : cellClass;
    return held ? `${held} ${own}` : own;
  }

  /** Context for a `gogColumnBody` template — see `GogColumnBodyContext`. */
  bodyContext(row: T, col: GogColumn, index: number): GogColumnBodyContext<T> {
    return { $implicit: row, row, index, value: this.getCellValue(row, col.field()) };
  }

  /** Context for a `gogColumnHeader` template — see `GogColumnHeaderContext`. */
  headerContext(col: GogColumn): GogColumnHeaderContext {
    return { $implicit: col.header(), field: col.field() };
  }

  /**
   * Cycles the clicked column asc → desc → unsorted, and emits the result. The emit is last, so
   * a `lazy` consumer refetching from it already sees `currentPage` reset to 1.
   */
  toggleSort(col: GogColumn): void {
    if (!col.sortable()) return;
    const cur = this.sortState();
    const field = col.field();
    if (cur.field !== field) {
      this.sortState.set({ field, direction: 'asc' });
    } else if (cur.direction === 'asc') {
      this.sortState.set({ field, direction: 'desc' });
    } else {
      this.sortState.set(UNSORTED);
    }
    this.gogSortChange.emit(this.sortState());
  }

  /** Click, or Enter/Space on a focused row when rows are interactive. */
  protected emitRowClick(row: T, index: number, originalEvent: MouseEvent | KeyboardEvent): void {
    if (this.isGroupCell(originalEvent.target as Element, originalEvent.currentTarget)) return;
    if (this.selectOnRowClick() && this.hasSelection() && this.pressSelectsRow(originalEvent)) {
      this.toggleRowSelection(row, !this.isSelected(row));
    }
    this.gogRowClick.emit({ row, index, originalEvent });
  }

  /**
   * Whether a press on a row should toggle its selection: not when it landed on a control inside a
   * cell, and not when it ended a text selection inside the row.
   */
  private pressSelectsRow(event: MouseEvent | KeyboardEvent): boolean {
    const row = event.currentTarget;
    const target = event.target;
    if (!(row instanceof Element) || !(target instanceof Element)) return true;

    const control = target.closest(ROW_CONTROLS);
    if (control && control !== row && row.contains(control)) return false;

    if (event instanceof MouseEvent) {
      const selection = row.ownerDocument.getSelection();
      if (selection && selection.type === 'Range' && row.contains(selection.anchorNode)) {
        return false;
      }
    }
    return true;
  }

  /**
   * Enter and Space activate the focused row; Space must not also scroll the page.
   *
   * **Only when the row itself has focus.** A keydown from a control inside a cell bubbles here
   * too, and before 21.15.0 this handler took it: Space on the selection checkbox was prevented —
   * so the box never ticked — and fired `gogRowClick` instead, which left keyboard users unable to
   * select a row at all in a table with `interactiveRows`. The same went for Enter on a button or
   * link in a cell. That key belongs to the control.
   */
  protected onRowKeydown(row: T, index: number, event: KeyboardEvent): void {
    if (!this.rowsInteractive()) return;
    if (event.target !== event.currentTarget) return;
    if (event.key !== 'Enter' && event.key !== ' ') return;
    event.preventDefault();
    this.emitRowClick(row, index, event);
  }

  /**
   * The row an element belongs to, whether in one of its cells or in its open detail; `null` for
   * the header, the footer and anything else. For what listens on the whole table, such as a
   * context menu, which takes it as it is:
   *
   * ```html
   * <gog-table #table [value]="orders()" [gogContextMenu]="menu" [gogContextMenuResolve]="table.rowOf">
   * ```
   */
  readonly rowOf = (element: Element): T | null => {
    const host = this.elRef.nativeElement as HTMLElement;
    let row = element.closest<HTMLElement>('[data-gog-row-index]');
    // Out of any table inside a cell, to the row of this one.
    while (row && row.closest('gog-table') !== host) {
      row = row.parentElement?.closest<HTMLElement>('[data-gog-row-index]') ?? null;
    }
    if (!row || this.isGroupCell(element, row)) return null;
    return this.visibleRows()[Number(row.dataset['gogRowIndex'])] ?? null;
  };

  /** Inside the cell that spans a group. It sits in the first row's markup and is not that row's. */
  private isGroupCell(element: Element, row: EventTarget | null): boolean {
    let cell = element.closest('.gog-table__td--group');
    while (cell && cell.parentElement !== row) {
      cell = cell.parentElement?.closest('.gog-table__td--group') ?? null;
    }
    return !!cell;
  }

  getSortDirection(field: string): SortDirection {
    const s = this.sortState();
    return s.field === field ? s.direction : null;
  }

  getAriaSort(field: string): 'ascending' | 'descending' | null {
    const direction = this.getSortDirection(field);
    if (direction === 'asc') return 'ascending';
    if (direction === 'desc') return 'descending';
    return null;
  }

  handleSortClick(col: GogColumn): void {
    if (!this.loading() && !this.dragJustEnded) this.toggleSort(col);
  }

  getCellValue(row: T, field: string): unknown {
    return getByPath(row, field);
  }

  formatCellValue(row: T, field: string): string {
    const value = this.getCellValue(row, field);
    return value == null ? this.emptyPlaceholder() : String(value);
  }

  /** In a tree only the top level is numbered, which is also what the pages count. */
  protected rowNumber(index: number): number | null {
    const row = this.treeRows()?.[index];
    if (!row) return this.globalRowIndex(index);
    return row.item.level === 1 ? this.globalRowIndex(row.position) : null;
  }

  globalRowIndex(localIndex: number): number {
    const size = this.pageSize();
    if (!size) return localIndex + 1;
    return (this.currentPage() - 1) * size + localIndex + 1;
  }

  /** CSS grid-area for the total label: left slot or right slot */
  readonly totalGridArea = computed(() => {
    const totalPos = this.totalPosition();
    const paginatorPos = this.paginatorPosition();
    if (totalPos === 'opposite') return paginatorPos === 'right' ? 'left' : 'right';
    return totalPos;
  });

  /** CSS grid-area for the pagination block */
  readonly paginatorGridArea = computed(() => this.paginatorPosition());
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogTableComponent`. Removed in 22.0.0. */
export const TableComponent = GogTableComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogTableComponent`. Removed in 22.0.0. */
export type TableComponent<T extends object = object> = GogTableComponent<T>;
