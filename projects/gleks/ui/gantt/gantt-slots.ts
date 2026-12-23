import {
  ChangeDetectionStrategy,
  Component,
  contentChild,
  Directive,
  inject,
  input,
  TemplateRef,
} from '@angular/core';

/** What a `gogGanttCell` template is given. */
export interface GogGanttCellContext<T> {
  /** The consumer's own task object, untouched. */
  $implicit: T;
  /** What the column's `field` reads off it. */
  value: unknown;
}

/** What `gogGanttBar` and `gogGanttTooltip` templates are given. */
export interface GogGanttBarContext<T> {
  /** The consumer's own task object, untouched. */
  $implicit: T;
  task: T;
  /** As read through `taskTitle`. */
  title: string;
  /** The start of its first day on the chart's clock. */
  start: Date;
  /** The start of its **last** day, which is included. */
  end: Date;
  /** Its days on the chart's clock and in its locale: "Dec 21 – 25, 2026". */
  dates: string;
  /** 0 to 100, or `null`. */
  progress: number | null;
  milestone: boolean;
  /** It has no dates of its own, and spans what is under it. */
  summary: boolean;
}

/** Custom markup for a cell, inside a `gog-gantt-column`. */
@Directive({ selector: 'ng-template[gogGanttCell]' })
export class GogGanttCellDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogGanttCellContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the chart's `tasks`. */
  readonly gogGanttCellTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogGanttCellDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogGanttCellContext<T> {
    return true;
  }
}

/**
 * What stands in a bar. The bar is a button and its colour may be the server's, so keep it to an icon or
 * a word, and mind its contrast. A milestone and a parent's bracket have no room for it.
 */
@Directive({ selector: 'ng-template[gogGanttBar]' })
export class GogGanttBarDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogGanttBarContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the chart's `tasks`. */
  readonly gogGanttBarTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogGanttBarDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogGanttBarContext<T> {
    return true;
  }
}

/** What a pointer or focus on a bar shows, in place of its dates and progress. */
@Directive({ selector: 'ng-template[gogGanttTooltip]' })
export class GogGanttTooltipDirective<T = unknown> {
  readonly templateRef = inject<TemplateRef<GogGanttBarContext<T>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the chart's `tasks`. */
  readonly gogGanttTooltipTypeOf = input<readonly T[]>();

  static ngTemplateContextGuard<T>(
    _dir: GogGanttTooltipDirective<T>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogGanttBarContext<T> {
    return true;
  }
}

/**
 * A column of the list, after the tasks' titles:
 *
 * ```html
 * <gog-gantt-column field="lead.name" header="Assignee" width="10rem" />
 * ```
 *
 * Not `gog-column`: that one brings the table with it, its sorting and its filters.
 */
@Component({
  selector: 'gog-gantt-column',
  template: '',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogGanttColumnComponent {
  /** A property path in the task; what a cell shows without a template. */
  readonly field = input('');
  readonly header = input('');
  /** Any CSS length. */
  readonly width = input('8rem');
  readonly align = input<'start' | 'center' | 'end'>('start');

  /** @internal */
  readonly cell = contentChild(GogGanttCellDirective);
}
