import {
  Directive,
  InputSignal,
  TemplateRef,
  contentChild,
  inject,
  input,
  booleanAttribute,
  type OnInit,
  signal,
} from '@angular/core';
import type { GogSize } from '@guildofgleks/ui/shared';

import { frozenAttribute, type GogColumnFrozen } from './frozen-columns';

/** Case-insensitive, numeric-aware (`"item2" < "item10"`) — the sensible default for text. */
const defaultCollator = new Intl.Collator(undefined, { numeric: true, sensitivity: 'base' });

/** Default comparator: locale-aware for strings via `Intl.Collator`, `<`/`>` otherwise. */
export function defaultCompare(a: unknown, b: unknown): number {
  if (typeof a === 'string' && typeof b === 'string') {
    return defaultCollator.compare(a, b);
  }
  if (a === b) return 0;
  return (a as number | string) < (b as number | string) ? -1 : 1;
}

/** Context handed to a `gogColumnBody` template. */
export interface GogColumnBodyContext<T> {
  /** The row object. */
  $implicit: T;
  /** Alias for `$implicit`, for templates that prefer naming it. */
  row: T;
  /** Index within the currently rendered page, not the whole data set. */
  index: number;
  /** The already-resolved cell value for this column's `field`. */
  value: unknown;
}

/** Context handed to a `gogColumnHeader` template. */
export interface GogColumnHeaderContext {
  /** The column's own `header` text, so a custom header can decorate rather than replace it. */
  $implicit: string;
  field: string;
}

/**
 * Custom cell markup for one column:
 *
 * ```html
 * <gog-column field="status" header="Status">
 *   <ng-template gogColumnBody [gogColumnBodyTypeOf]="rows" let-row let-value="value">
 *     <gog-tag [variant]="row.ok ? 'success' : 'danger'">{{ value }}</gog-tag>
 *   </ng-template>
 * </gog-column>
 * ```
 *
 * Without `gogColumnBodyTypeOf`, `let-row` is `unknown` and the first property read fails to
 * compile under `strictTemplates`. `value` stays `unknown` either way: it is resolved from a
 * `field` string, which may be a dot-path.
 */
@Directive({ selector: '[gogColumnBody]' })
export class GogColumnBodyDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogColumnBodyContext<T>>>(TemplateRef);

  /**
   * Types the template's context; never read at runtime. Bind the same array as the table's
   * `value` and the cell's `row` is checked against it. Named apart from the selector for the
   * reason `gogDropdownOptionTypeOf` gives.
   */
  readonly gogColumnBodyTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogColumnBodyDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogColumnBodyContext<T> {
    return true;
  }
}

/** Custom header markup for one column — see `GogColumnBodyDirective` for the shape. */
@Directive({ selector: '[gogColumnHeader]' })
export class GogColumnHeaderDirective {
  readonly templateRef = inject<TemplateRef<GogColumnHeaderContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: GogColumnHeaderDirective,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogColumnHeaderContext {
    return true;
  }
}

/** What a `gogColumnFilter` template is given: a header template's context, and the filter itself. */
export interface GogColumnFilterContext extends GogColumnHeaderContext {
  /** The column's filter, for the control to show. `any`, as only the control knows its type. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  value: any;
  /** Filters the column by this; `null`, `''` and `[]` ask nothing. */
  set: (value: unknown) => void;
  /** The size of the fields the table draws, for the control to stand level with them. */
  size: GogSize;
}

/**
 * A control of your own in a column's filter, in place of the text field:
 *
 * ```html
 * <gog-table [value]="orders()" showColumnFilters>
 *   <gog-column field="client" header="Client" />
 *   <gog-column field="status" header="Status" filterMatch="equals">
 *     <ng-template gogColumnFilter let-value="value" let-set="set" let-size="size">
 *       <gog-select
 *         ariaLabel="Filter by status"
 *         [size]="size"
 *         [options]="statuses"
 *         [value]="value"
 *         (valueChange)="set($event)"
 *         clearable
 *         appendToBody
 *       />
 *     </ng-template>
 *   </gog-column>
 * </gog-table>
 * ```
 *
 * Seen only while the table's `showColumnFilters` is on.
 */
@Directive({ selector: '[gogColumnFilter]' })
export class GogColumnFilterDirective {
  readonly templateRef = inject<TemplateRef<GogColumnFilterContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: GogColumnFilterDirective,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogColumnFilterContext {
    return true;
  }
}

/**
 * How a column's own filter reads a cell. The words are for text, without regard to case; a filter that
 * is no text (a number, a `Date`) is looked for as the same value, and a list as any one of its values.
 * A function decides by itself, and is typed as a method for the reason `GogColumnCellClass` gives.
 */
export type GogColumnFilterMatch =
  | 'contains'
  | 'startsWith'
  | 'equals'
  | { bivarianceHack(value: unknown, filter: unknown, row: unknown): boolean }['bivarianceHack'];

/** Where a column's header and cells align. Logical: `'end'` is the left edge in RTL. */
export type GogColumnAlign = 'start' | 'center' | 'end';

/**
 * A class per cell, from the row and its index on the page.
 *
 * Written as a method's type so that `(row: Order) => string` is accepted: a column does not know
 * its table's row type, and a plain function type over `unknown` would reject every typed callback.
 */
export type GogColumnCellClass = {
  bivarianceHack(row: unknown, index: number): string;
}['bivarianceHack'];

/**
 * What the table shows when it has no rows, in place of `emptyMessage`:
 *
 * ```html
 * <gog-table [value]="orders()">
 *   <ng-template gogTableEmpty>
 *     <gog-empty-state iconName="search" heading="No matching orders" size="sm" />
 *   </ng-template>
 * </gog-table>
 * ```
 *
 * A `gog-empty-state` here is what makes an emptied table heard: the text of `emptyMessage` sits in
 * a cell, and a filter that empties the table changes the screen without a word to a screen reader.
 */
@Directive({ selector: '[gogTableEmpty]' })
export class GogTableEmptyDirective {
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

/** What a `gogRowDetail` template is given. */
export interface GogRowDetailContext<T> {
  $implicit: T;
  /** Index within the page, as everywhere else in the table. */
  index: number;
}

/**
 * More about a row, under it and across the whole table, behind a button the table adds:
 *
 * ```html
 * <gog-table [value]="orders" dataKey="id" [(expandedRows)]="open">
 *   <gog-column field="id" header="Order" />
 *   <ng-template gogRowDetail [gogRowDetailTypeOf]="orders" let-order>
 *     <app-order-lines [order]="order" />
 *   </ng-template>
 * </gog-table>
 * ```
 *
 * Created when the row opens and destroyed when it closes, so what it loads is loaded on demand.
 */
@Directive({ selector: '[gogRowDetail]' })
export class GogRowDetailDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogRowDetailContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the table's own `value`. */
  readonly gogRowDetailTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogRowDetailDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogRowDetailContext<T> {
    return true;
  }
}

/** What a `gogRowGroup` template is given. */
export interface GogRowGroupContext<T> {
  /** The value the rows share. */
  $implicit: unknown;
  /** The whole group, on other pages too; under `lazy`, its rows on this page. */
  rows: readonly T[];
}

/**
 * The heading over each group of rows, in a table with `groupBy`:
 *
 * ```html
 * <gog-table [value]="people" groupBy="team">
 *   <gog-column field="name" header="Name" />
 *   <ng-template gogRowGroup [gogRowGroupTypeOf]="people" let-team let-rows="rows">
 *     {{ team }}: {{ rows.length }}
 *   </ng-template>
 * </gog-table>
 * ```
 *
 * Without one, the heading is the value itself.
 */
@Directive({ selector: '[gogRowGroup]' })
export class GogRowGroupDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogRowGroupContext<T>>>(TemplateRef);

  /** Types `rows`; never read at runtime. Bind the table's own `value`. */
  readonly gogRowGroupTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogRowGroupDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogRowGroupContext<T> {
    return true;
  }
}

/**
 * One column of `gog-table`. Cell and header markup are projected as `gogColumnBody` /
 * `gogColumnHeader` templates inside the column itself, so the column owning them is
 * structural rather than looked up by a matching string.
 */
@Directive({
  // Deliberately an element selector, not an attribute: a column is a structural child of the
  // table, and `<gog-column field="x">` reads as markup rather than as a decorated element.
  // eslint-disable-next-line @angular-eslint/directive-selector -- see above
  selector: 'gog-column',
})
export class GogColumn implements OnInit {
  /**
   * Whether the inputs are set. A column from an `@for` is in the table's query before they are, and reading
   * its `field` then throws.
   *
   * @internal
   */
  readonly ready = signal(false);

  /** Field name, or a dot-path into a nested property (e.g. `"address.city"`). */
  readonly field = input.required<string>();
  readonly header = input<string>('');
  readonly sortable = input(false, { transform: booleanAttribute });
  /** Fixed width, e.g. "120px" or "20%" */
  readonly width = input<string>('');
  /**
   * Min width, e.g. "80px". Where the columns do not fit, the table grows past its frame and scrolls.
   * Columns with no `width` are equally wide, so the widest minimum among them holds for each.
   */
  readonly minWidth = input<string>('');
  /** Max width, e.g. "300px" */
  readonly maxWidth = input<string>('');
  /**
   * Holds the column at the table's edge while the rest scrolls sideways: `'start'`, which the bare
   * attribute means, or `'end'`. It is drawn at that edge wherever it is declared. Nothing is held in a
   * table too narrow to leave half of its width to the other columns.
   */
  readonly frozen = input<GogColumnFrozen, unknown>(false, { transform: frozenAttribute });
  /** Whether the reader can drag this column's edge, in a table that is `resizable`. */
  readonly resizable = input(true, { transform: booleanAttribute });
  /**
   * Whether this column can be filtered: by the table's `filter`, and by a field of its own under
   * `showColumnFilters`. Off for one of buttons, or of ids.
   */
  readonly filterable = input(true, { transform: booleanAttribute });
  /** How the column's own filter reads a cell. `null` gives the column no field, `filter` aside. */
  readonly filterMatch: InputSignal<GogColumnFilterMatch | null> =
    input<GogColumnFilterMatch | null>('contains');
  /** Aligns the column's header and cells. */
  readonly align = input<GogColumnAlign>('start');
  /**
   * Extra class on each body cell: one string for all, or a function of the row. See the table's
   * `rowClass` for which stylesheets can match it.
   *
   * The annotation is load-bearing: inferred, the published typings spell the method type out as a
   * plain function and `(row: Order) => string` stops compiling, for consumers only.
   */
  readonly cellClass: InputSignal<string | GogColumnCellClass> = input<string | GogColumnCellClass>(
    '',
  );
  /** Custom sort comparator for this column. Defaults to `defaultCompare`. */
  readonly comparator = input<((a: unknown, b: unknown) => number) | null>(null);

  // Not descendants: a table inside a cell template has columns and templates of its own.
  readonly bodyTemplate = contentChild(GogColumnBodyDirective, { descendants: false });
  readonly headerTemplate = contentChild(GogColumnHeaderDirective, { descendants: false });
  readonly filterTemplate = contentChild(GogColumnFilterDirective, { descendants: false });

  ngOnInit(): void {
    this.ready.set(true);
  }
}
