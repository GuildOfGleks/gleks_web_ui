import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { TABLE_EXAMPLES } from '../../../examples/table/sources.generated';
import { TableColumnsExample } from '../../../examples/table/table-columns/example';
import { TableConfigExample } from '../../../examples/table/table-config/example';
import { TableCustomCellsExample } from '../../../examples/table/table-custom-cells/example';
import { TableEmptyExample } from '../../../examples/table/table-empty/example';
import { TableEventsExample } from '../../../examples/table/table-events/example';
import { TableLazyExample } from '../../../examples/table/table-lazy/example';
import { TableOverviewExample } from '../../../examples/table/table-overview/example';
import { TablePageSizeExample } from '../../../examples/table/table-page-size/example';
import { TablePaginationExample } from '../../../examples/table/table-pagination/example';
import { TableRowSelectExample } from '../../../examples/table/table-row-select/example';
import { TableSelectionExample } from '../../../examples/table/table-selection/example';
import { TableSizesExample } from '../../../examples/table/table-sizes/example';
import { TableStatesExample } from '../../../examples/table/table-states/example';
import { TableStickyExample } from '../../../examples/table/table-sticky/example';
import { TableVirtualizeExample } from '../../../examples/table/table-virtualize/example';
import { TableWidthExample } from '../../../examples/table/table-width/example';
import { TableRowsExample } from '../../../examples/table/table-rows/example';
import { TableHeaderlessExample } from '../../../examples/table/table-headerless/example';
import { TableFilterExample } from '../../../examples/table/table-filter/example';
import { TableColumnFiltersExample } from '../../../examples/table/table-column-filters/example';
import { TableResizableExample } from '../../../examples/table/table-resizable/example';
import { TableReorderableExample } from '../../../examples/table/table-reorderable/example';
import { TableFrozenExample } from '../../../examples/table/table-frozen/example';
import { TableDetailExample } from '../../../examples/table/table-detail/example';
import { TableGroupsExample } from '../../../examples/table/table-groups/example';
import { TableGroupSpanExample } from '../../../examples/table/table-group-span/example';
import { TableTreeExample } from '../../../examples/table/table-tree/example';
import { TableTreeLazyExample } from '../../../examples/table/table-tree-lazy/example';
import { TableRowMenuExample } from '../../../examples/table/table-row-menu/example';
import { TableNativeExample } from '../../../examples/table/table-native/example';

const TABLE_INPUTS: readonly ApiRow[] = [
  {
    name: 'value',
    type: 'readonly T[] | null | undefined',
    default: '[]',
    description:
      'The rows. null and undefined are no rows, since 21.21.0, so response()?.rows needs no fallback. In lazy mode this is the current page, already sorted.',
  },
  {
    name: 'fullWidth',
    type: 'boolean',
    default: 'true',
    description: 'Fills its container by default. Set false to shrink to fit its columns instead.',
  },
  {
    name: 'pageSize',
    type: 'model<number>',
    default: '0',
    description:
      'Rows per page. 0 disables pagination. A model since 21.4.0, so [(pageSize)] binds two-way — which is what lets the rows-per-page select write back with no wiring in between.',
  },
  {
    name: 'showPageSizeSelect',
    type: 'boolean | undefined',
    default: 'false',
    description:
      "Shows the paginator's rows-per-page select. Also settable app-wide via GOG_CONFIG.paginator.",
    since: '21.4.0',
  },
  {
    name: 'pageSizeOptions',
    type: 'readonly number[] | undefined',
    default: '[10, 20, 30, 40, 50]',
    description: 'The choices that select offers. Also settable app-wide via GOG_CONFIG.paginator.',
    since: '21.4.0',
  },
  {
    name: 'lazy',
    type: 'boolean',
    default: 'false',
    description:
      'Hands sorting and paging to you: value is rendered exactly as given and treated as the current page. Needs totalRecords.',
    since: '21.4.0',
  },
  {
    name: 'totalRecords',
    type: 'number | null',
    default: 'null',
    description:
      'How many rows exist in total, for lazy mode. Without it pagination stays hidden and the table warns in dev. showTotal reports this rather than value.length.',
    since: '21.4.0',
  },
  {
    name: 'sort',
    type: 'GogTableSortEvent | null',
    default: 'null',
    description:
      'Seeds the sort, and replaces it whenever it changes — for data that arrives already ordered, so the header says what the server did. A header press still moves it in between. Setting it does not emit gogSortChange, so [sort]="sort()" (gogSortChange)="sort.set($event)" is a two-way binding.',
    since: '21.15.0',
  },
  {
    name: 'selectionMode',
    type: "'none' | 'single' | 'multiple'",
    default: "'none'",
    description: 'Turns row selection on, and whether more than one row can be held at a time.',
    since: '21.4.0',
  },
  {
    name: 'selection',
    type: 'model<T[]>',
    default: '[]',
    description:
      "Two-way bindable selected rows — always an array, including in 'single' mode where it holds zero or one row.",
    since: '21.4.0',
  },
  {
    name: 'dataKey',
    type: 'string',
    default: "''",
    description:
      'The field (or dot-path) identifying a row. Selection matches on it instead of object identity, and it becomes the @for track key. Set it whenever the data can be refetched.',
    since: '21.4.0',
  },
  {
    name: 'showSelectionColumn',
    type: 'boolean',
    default: 'true',
    description:
      'The checkbox column that appears once selection is on. For a table that selects by clicking the row itself, turn it off and set selectOnRowClick. With it off, a selected row carries visually hidden "Selected" text (GOG_CONFIG.labels.tableRowSelected).',
    since: '21.4.0',
  },
  {
    name: 'selectOnRowClick',
    type: 'boolean',
    default: 'false',
    description:
      "Toggles a row's selection when the row itself is pressed, and makes rows interactive on its own (focusable, Enter/Space toggle) — no interactiveRows needed. A press on a control inside a cell, or a drag that selects text, does not toggle. gogRowClick still fires, so leave it off where rows navigate. A no-op without selectionMode.",
    since: '21.15.0',
  },
  {
    name: 'interactiveRows',
    type: 'boolean',
    default: 'false',
    description:
      'Makes rows focusable and styled as clickable, so Enter/Space activate the focused row. Without it gogRowClick is a mouse-only affordance.',
    since: '21.4.0',
  },
  {
    name: 'showRowNumbers',
    type: 'boolean',
    default: 'true',
    description: 'Shows a leading row-number column.',
  },
  { name: 'showTotal', type: 'boolean', default: 'false', description: 'Shows a row-count label.' },
  {
    name: 'emptyPlaceholder',
    type: 'string',
    default: "'-'",
    description: 'Fallback text for a cell whose field is null or undefined.',
  },
  {
    name: 'emptyMessage',
    type: 'string | undefined',
    default: "'No data'",
    description:
      "The text of the one row an empty table renders. Falls back to GOG_CONFIG.labels.tableEmpty, then to 'No data'. Before 21.15.0 that row was a dash.",
    since: '21.15.0',
  },
  {
    name: 'ariaLabel',
    type: 'string | undefined',
    default: 'undefined',
    description:
      'Names the table ("Orders"), and its scrolling region whenever the columns overflow — an overflowing table is a Tab stop, and one without a name warns in dev mode.',
    since: '21.19.0',
  },
  {
    name: 'paginatorPosition',
    type: "'left' | 'center' | 'right'",
    default: "'center'",
    description: 'Alignment of the pagination controls.',
  },
  {
    name: 'totalPosition',
    type: "'left' | 'right' | 'opposite'",
    default: "'opposite'",
    description:
      "Alignment of the total-count label (only with showTotal). 'opposite' picks whichever side paginatorPosition isn't on.",
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'Shows a spinner in place of rows.',
  },
  {
    name: 'showColumnBorders',
    type: 'boolean',
    default: 'false',
    description: 'Vertical borders between columns.',
  },
  {
    name: 'stickyHeader',
    type: 'boolean',
    default: 'false',
    description:
      "Holds the header row at the top of the table's own scroll viewport. Needs maxHeight — without it the viewport is content-height and never scrolls, so there is nothing to hold against.",
  },
  {
    name: 'maxHeight',
    type: 'string | null',
    default: 'null',
    description:
      "Any CSS length ('420px', '60vh'). Caps the table's own scroll viewport, so the table owns its vertical scrolling instead of growing to its content and letting an ancestor scroll it. This is what makes stickyHeader work.",
    since: '21.6.0',
  },
  {
    name: 'virtualize',
    type: 'boolean',
    default: 'false',
    description:
      'Renders only the rows in view, measuring each one as it renders since a table row cannot be given a fixed height. Requires maxHeight and fullWidth — without either it turns itself off and warns in dev mode. Composes with lazy rather than replacing it. Since 21.15.0 the server renders a window too, not every row.',
    since: '21.13.0',
  },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'lg'",
    description:
      'Row density — cell padding and font size scale with it. Unset, GOG_CONFIG.table.size. The pagination under the table follows GOG_CONFIG.paginator.size.',
  },
  {
    name: 'striped',
    type: 'boolean',
    default: 'false',
    description: 'Shades every other row.',
    since: '21.21.0',
  },
  {
    name: 'showHeader',
    type: 'boolean',
    default: 'true',
    description:
      'false renders no header row: no titles, sorting, filters or select-all, and no column names for a screen reader.',
    since: '21.21.0',
  },
  {
    name: 'rowClass',
    type: '((row: T, index: number) => string) | null',
    default: 'null',
    description: "Classes for a row. They have to be global: the <tr> is the table's.",
    since: '21.21.0',
  },
  {
    name: 'rowStyle',
    type: '((row: T, index: number) => Record<string, string>) | null',
    default: 'null',
    description: 'Inline styles for a row.',
    since: '21.21.0',
  },
  {
    name: 'resizable',
    type: 'boolean',
    default: 'false',
    description: "Lets the reader drag a header's edge, or move it with the arrow keys.",
    since: '21.21.0',
  },
  {
    name: 'resizeMode',
    type: "'expand' | 'fit'",
    default: "'expand'",
    description: "'expand' grows the table; 'fit' takes from the next column.",
    since: '21.21.0',
  },
  {
    name: 'columnWidths',
    type: 'Record<string, number> (model)',
    default: '{}',
    description: 'px by field. Fires once per drag, ready to save.',
    since: '21.21.0',
  },
  {
    name: 'reorderable',
    type: 'boolean',
    default: 'false',
    description:
      'Lets the reader drag a header to another place, or move it with Ctrl+Shift+Left/Right.',
    since: '21.21.0',
  },
  {
    name: 'columnOrder',
    type: 'readonly string[] (model)',
    default: '[]',
    description: 'The fields in order; [] is the declared one. Works without reorderable too.',
    since: '21.21.0',
  },
  {
    name: 'expandedRows',
    type: 'T[] (model)',
    default: '[]',
    description: 'The rows whose gogRowDetail is open.',
    since: '21.21.0',
  },
  {
    name: 'expandMode',
    type: "'multiple' | 'single'",
    default: "'multiple'",
    description: "'single' keeps one detail open.",
    since: '21.21.0',
  },
  {
    name: 'rowExpandable',
    type: '((row: T) => boolean) | undefined',
    default: 'undefined',
    description: 'A row it refuses gets no button.',
    since: '21.21.0',
  },
  {
    name: 'groupBy',
    type: 'string',
    default: "''",
    description: 'A field, dot-paths included, whose equal values put rows together.',
    since: '21.21.0',
  },
  {
    name: 'groupDisplay',
    type: "'heading' | 'span'",
    default: "'heading'",
    description: 'A heading row, or one cell beside the group.',
    since: '21.21.0',
  },
  {
    name: 'rowChildren',
    type: 'GogOptionAccessor<T, readonly T[]> | null',
    default: 'null',
    description: 'The nested rows: a field, or a function of the row. Needs dataKey.',
    since: '21.21.0',
  },
  {
    name: 'treeColumn',
    type: 'string',
    default: 'the first column',
    description: 'The field whose column holds the arrows.',
    since: '21.21.0',
  },
  {
    name: 'expandedKeys',
    type: 'readonly TKey[] (model)',
    default: '[]',
    description: 'The dataKeys of the rows whose nested rows are open.',
    since: '21.21.0',
  },
  {
    name: 'loadChildren',
    type: '((row: T) => Promise | Observable) | null',
    default: 'null',
    description: 'Fetches nested rows when their parent is first opened.',
    since: '21.21.0',
  },
  {
    name: 'rowLeaf',
    type: 'GogOptionAccessor<T, boolean>',
    default: "'leaf'",
    description: 'With loadChildren: a row with no arrow.',
    since: '21.21.0',
  },
  {
    name: 'selectionCascade',
    type: 'boolean',
    default: 'false',
    description: 'Ties a parent\'s checkbox to those under it. Needs selectionMode="multiple".',
    since: '21.21.0',
  },
  {
    name: 'filter',
    type: 'string (model)',
    default: "''",
    description: 'Shows the rows with this text in one of their columns.',
    since: '21.21.0',
  },
  {
    name: 'filterFields',
    type: 'readonly string[] | null | undefined',
    default: '[]',
    description: 'Fields with no column to search too.',
    since: '21.21.0',
  },
  {
    name: 'showColumnFilters',
    type: 'boolean',
    default: 'false',
    description: 'A field under every title that filters by that column.',
    since: '21.21.0',
  },
  {
    name: 'columnFilters',
    type: 'Record<string, unknown> (model)',
    default: '{}',
    description: "The columns' filters by field, to save or to seed.",
    since: '21.21.0',
  },
];

const TABLE_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogSortChange',
    type: 'GogTableSortEvent',
    description:
      "{ field, direction } — including the third click that clears the sort, which arrives as { field: '', direction: null }.",
    since: '21.4.0',
  },
  {
    name: 'gogPageChange',
    type: 'number',
    description:
      'The new 1-based page. Deliberately silent in two cases: the first render, and the reset to page 1 that a new sort causes.',
    since: '21.4.0',
  },
  {
    name: 'gogRowClick',
    type: 'GogTableRowClickEvent<T>',
    description:
      '{ row, index, originalEvent }. index is the position within the rendered page, not the whole data set.',
    since: '21.4.0',
  },
  {
    name: 'pageSizeChange',
    type: 'number',
    description:
      "The model's own change event. In lazy mode this is the refetch signal for a new page size — it does not also emit gogPageChange.",
    since: '21.4.0',
  },
  {
    name: 'selectionChange',
    type: 'T[]',
    description: "The selection model's change event, for when you don't want the banana-box.",
    since: '21.4.0',
  },
  {
    name: 'gogLoadError',
    type: '{ row: T; error: unknown }',
    description: '{ row, error }: loadChildren failed for that row. Opening it again tries again.',
    since: '21.21.0',
  },
];

const TABLE_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogTableEmpty',
    type: 'none',
    description:
      'What the table shows when it has no rows, in place of emptyMessage. A gog-empty-state here is announced when a filter empties the table; the plain text cell is not. Import GogTableEmptyDirective from @guildofgleks/ui/table.',
    since: '21.19.0',
  },
  {
    name: 'gogRowDetail',
    type: '$implicit: T, index',
    description:
      'Opens under a row, across the table. Having it adds the column of buttons. Bind gogRowDetailTypeOf to the rows to type it.',
    since: '21.21.0',
  },
  {
    name: 'gogRowGroup',
    type: '$implicit: the value, rows',
    description: "A group's heading. Bind gogRowGroupTypeOf to the rows to type rows.",
    since: '21.21.0',
  },
];

const COLUMN_INPUTS: readonly ApiRow[] = [
  {
    name: 'field',
    type: 'string',
    default: 'required',
    description: 'Field name, or a dot-path into a nested property (e.g. "address.city").',
  },
  { name: 'header', type: 'string', default: "''", description: 'Header text.' },
  {
    name: 'sortable',
    type: 'boolean',
    default: 'false',
    description: 'Enables click-to-sort on the header: asc → desc → unsorted.',
  },
  {
    name: 'width',
    type: 'string',
    default: "''",
    description: 'Fixed width, e.g. "120px" or "20%".',
  },
  { name: 'minWidth', type: 'string', default: "''", description: 'Minimum width, e.g. "80px".' },
  { name: 'maxWidth', type: 'string', default: "''", description: 'Maximum width, e.g. "300px".' },
  {
    name: 'comparator',
    type: '((a: unknown, b: unknown) => number) | null',
    default: 'null',
    description:
      'Custom sort comparator for this column. Defaults to a locale-aware string compare, </> otherwise.',
  },
  {
    name: 'align',
    type: "'start' | 'center' | 'end'",
    default: "'start'",
    description: 'The header and the cells.',
    since: '21.21.0',
  },
  {
    name: 'cellClass',
    type: 'string | ((row, index) => string)',
    default: "''",
    description: 'Classes for the cells. They have to be global.',
    since: '21.21.0',
  },
  {
    name: 'resizable',
    type: 'boolean',
    default: 'true',
    description: 'false fixes this column in a resizable table.',
    since: '21.21.0',
  },
  {
    name: 'frozen',
    type: "GogColumnFrozen: 'start' | 'end' | false",
    default: 'false',
    description:
      'Holds the column at that edge while the rest scrolls sideways. The bare attribute is the start.',
    since: '21.23.0',
  },
  {
    name: 'filterable',
    type: 'boolean',
    default: 'true',
    description: 'false leaves the column out of filter and gives it no filter field.',
    since: '21.21.0',
  },
  {
    name: 'filterMatch',
    type: 'GogColumnFilterMatch | null',
    default: "'contains'",
    description:
      "'contains', 'startsWith', 'equals' or (value, filter, row) => boolean; null gives the column no field.",
    since: '21.21.0',
  },
];

const COLUMN_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogColumnBody',
    type: '$implicit / row (the row object), index, value',
    description:
      "Custom cell markup for this column. value is the already-resolved cell value for the column's field, so a custom cell can decorate it rather than re-derive it. index is the position within the rendered page, not the whole data set.",
  },
  {
    name: '[gogColumnBodyTypeOf]',
    type: 'readonly T[] — an input on gogColumnBody',
    description:
      'Since 21.15.0. Bind the same array the table renders and let-row is typed as its element instead of unknown. Never read at runtime; left unbound, the template compiles exactly as before. value stays unknown either way, since it is read from a field string.',
  },
  {
    name: 'gogColumnHeader',
    type: "$implicit (the column's own header text), field",
    description:
      'Custom header markup for this column. The header text is handed in so a custom header can decorate it rather than restate it. In a sortable column it renders inside the sort button and names it, so keep links, buttons and form controls out of it.',
  },
  {
    name: 'gogColumnFilter',
    type: "value, set, size, and the header template's own",
    description: "Another control in place of the column's filter field.",
    since: '21.21.0',
  },
];

const TABLE_METHODS: readonly ApiRow[] = [
  {
    name: 'rowOf(element)',
    description: 'The row an element belongs to, or null. Made for gogContextMenuResolve.',
    since: '21.21.0',
  },
  {
    name: 'setColumnFilter(field, value)',
    description: "Filters by a field from code, with no column needed. null, '' and [] stop it.",
    since: '21.21.0',
  },
  {
    name: 'reset()',
    description: 'Clears filter, the column filters, the sort and the page.',
    since: '21.21.0',
  },
  { name: 'scrollToTop()', description: 'Scrolls the rows back to the first.', since: '21.21.0' },
  {
    name: 'expandAll() / collapseAll()',
    description: 'Nested rows: opens every row that is already known, or closes all.',
    since: '21.21.0',
  },
  {
    name: 'reloadChildren(key?)',
    description: 'Asks loadChildren again, for one row or for all.',
    since: '21.21.0',
  },
];

const NATIVE_TABLE_INPUTS: readonly ApiRow[] = [
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'lg'",
    description: 'Unset, GOG_CONFIG.table.size.',
    since: '21.21.0',
  },
  {
    name: 'striped',
    type: 'boolean',
    default: 'false',
    description: 'Shades every other row.',
    since: '21.21.0',
  },
  {
    name: 'showColumnBorders',
    type: 'boolean',
    default: 'false',
    description: 'Lines between columns.',
    since: '21.21.0',
  },
];

@Component({
  selector: 'app-table-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './table-doc-page.html',
  styleUrl: './table-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableDocPage {
  protected readonly tableInputs = TABLE_INPUTS;
  protected readonly tableOutputs = TABLE_OUTPUTS;
  protected readonly tableSlots = TABLE_SLOTS;
  protected readonly columnInputs = COLUMN_INPUTS;
  protected readonly columnSlots = COLUMN_SLOTS;
  protected readonly tableMethods = TABLE_METHODS;
  protected readonly nativeTableInputs = NATIVE_TABLE_INPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'table')?.tokens ?? [];

  protected readonly sources = TABLE_EXAMPLES;
  protected readonly examples = {
    overview: TableOverviewExample,
    sizes: TableSizesExample,
    states: TableStatesExample,
    empty: TableEmptyExample,
    customCells: TableCustomCellsExample,
    columns: TableColumnsExample,
    width: TableWidthExample,
    pagination: TablePaginationExample,
    sticky: TableStickyExample,
    config: TableConfigExample,
    events: TableEventsExample,
    selection: TableSelectionExample,
    rowSelect: TableRowSelectExample,
    pageSize: TablePageSizeExample,
    lazy: TableLazyExample,
    virtualize: TableVirtualizeExample,
    rows: TableRowsExample,
    headerless: TableHeaderlessExample,
    filter: TableFilterExample,
    columnFilters: TableColumnFiltersExample,
    resizable: TableResizableExample,
    reorderable: TableReorderableExample,
    frozen: TableFrozenExample,
    detail: TableDetailExample,
    groups: TableGroupsExample,
    groupSpan: TableGroupSpanExample,
    tree: TableTreeExample,
    treeLazy: TableTreeLazyExample,
    rowMenu: TableRowMenuExample,
    native: TableNativeExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogColumn, GogTableEmptyDirective, GogTableComponent } from '@guildofgleks/ui/table';\n\n@Component({\n  // ...\n  imports: [GogTableComponent, GogColumn, GogTableEmptyDirective],\n})\n```";
}
