import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  Directive,
  type DoCheck,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  signal,
  type Signal,
  TemplateRef,
} from '@angular/core';
import { type ControlValueAccessor, NgControl } from '@angular/forms';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogInputfieldComponent } from '@guildofgleks/ui/inputfield';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import {
  getByPath,
  GOG_CONFIG,
  type GogErrorDisplay,
  GogErrorState,
  type GogOptionAccessor,
  type GogSize,
  nextGogControlId,
  readOption,
  readOptionLabel,
  readOptionValue,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import type { GogDropdownOption } from '@guildofgleks/ui/shared/dropdown';

/** What a `gogPicklistOption` template is given. */
export interface GogPicklistOptionContext<TOption> {
  /** The consumer's own option object, untouched. */
  $implicit: TOption;
  /** The resolved label, so a custom row can decorate it rather than re-derive it. */
  label: string;
  /** Whether the reader has marked the row, for the next move. */
  marked: boolean;
  disabled: boolean;
}

/**
 * Custom markup for one row, in both lists:
 *
 * ```html
 * <ng-template gogPicklistOption [gogPicklistOptionTypeOf]="users" let-user>{{ user.email }}</ng-template>
 * ```
 */
@Directive({ selector: '[gogPicklistOption]' })
export class GogPicklistOptionDirective<TOption = unknown> {
  readonly templateRef = inject<TemplateRef<GogPicklistOptionContext<TOption>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the component's `options`. */
  readonly gogPicklistOptionTypeOf = input<readonly TOption[]>();

  static ngTemplateContextGuard<TOption>(
    _dir: GogPicklistOptionDirective<TOption>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogPicklistOptionContext<TOption> {
    return true;
  }
}

interface Row<TOption> {
  readonly option: TOption;
  readonly value: unknown;
  readonly key: unknown;
  readonly label: string;
  readonly disabled: boolean;
  readonly id: string;
}

/** One of the two lists: its rows, and what the reader has searched for and marked in it. */
class Side<TOption> {
  readonly query = signal('');
  readonly marked = signal<ReadonlySet<unknown>>(new Set());
  /** The row the keys act from. */
  readonly active = signal<unknown>(undefined);
  /** Where a Shift range starts. */
  anchor: unknown;

  readonly visible = computed(() => {
    const query = this.query().trim();
    return query ? this.rows().filter((row) => this.matches(row, query)) : this.rows();
  });
  readonly enabled = computed(() => this.visible().filter((row) => !row.disabled));
  /** A marked row the search has hidden is left out: a move takes only what can be seen. */
  readonly markedRows = computed(() => this.enabled().filter((row) => this.marked().has(row.key)));
  readonly activeRow = computed(() => this.enabled().find((row) => row.key === this.active()));

  constructor(
    readonly target: boolean,
    readonly rows: Signal<readonly Row<TOption>[]>,
    private readonly matches: (row: Row<TOption>, query: string) => boolean,
  ) {}

  mark(rows: readonly Row<TOption>[], active = rows[0]): void {
    this.marked.set(new Set(rows.map((row) => row.key)));
    this.active.set(active?.key);
  }

  toggle(row: Row<TOption>): void {
    const marked = new Set(this.marked());
    if (!marked.delete(row.key)) marked.add(row.key);
    this.marked.set(marked);
    this.active.set(row.key);
    this.anchor = row.key;
  }

  /** Marks `row` alone, or everything from the anchor to it. */
  markTo(row: Row<TOption>, range: boolean): void {
    const rows = this.enabled();
    const from = range ? rows.findIndex((other) => other.key === this.anchor) : -1;
    if (from === -1) {
      this.anchor = row.key;
      this.mark([row]);
      return;
    }
    const to = rows.indexOf(row);
    this.mark(rows.slice(Math.min(from, to), Math.max(from, to) + 1), row);
  }
}

/** Forms turn ids into strings, so primitives are matched as such; objects by `dataKey` or identity. */
const keyOf = (value: unknown, dataKey: string): unknown => {
  if (value === null || typeof value !== 'object') return String(value);
  const key = dataKey ? getByPath(value, dataKey) : undefined;
  return key == null ? value : String(key);
};

/**
 * Two lists and the moves between them: what can be chosen, and what has been, in an order.
 *
 * ```html
 * <gog-picklist [options]="users" optionLabel="name" optionValue="id" [(value)]="userIds" filter reorder />
 * ```
 *
 * The value is an array, as in `gog-multiselect`: the right list is the options it names, in its
 * order, and the left one is the rest. `options` is never changed.
 */
@Component({
  selector: 'gog-picklist',
  imports: [
    GogButtonComponent,
    GogIconComponent,
    GogInputfieldComponent,
    GogScrollComponent,
    NgTemplateOutlet,
  ],
  templateUrl: './picklist.component.html',
  styleUrl: './picklist.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'gog-picklist--' + resolvedSize()",
    '[class.gog-picklist--disabled]': 'isDisabled()',
    '[style.--gog-picklist-height]': 'height() || null',
    '(focusout)': 'onFocusOut($event)',
  },
})
export class GogPicklistComponent<TOption = GogDropdownOption, TValue = string | number>
  implements ControlValueAccessor, DoCheck
{
  readonly options = input<readonly TOption[]>([]);
  /** A property path or a function, as on `gog-select`. */
  readonly optionLabel = input<GogOptionAccessor<TOption, string>>('name');
  /** A property path, a function, or `null` for the option object itself. */
  readonly optionValue = input<GogOptionAccessor<TOption, unknown> | null>('id');
  /**
   * The property, or path to one, that identifies a value which is an object: `dataKey="id"` with
   * `[optionValue]="null"`. Without it objects are compared by identity, so a chosen object that is
   * a copy of its option is not shown as chosen.
   */
  readonly dataKey = input('');
  /** A disabled option stays in the list it is in. */
  readonly optionDisabled = input<GogOptionAccessor<TOption, boolean>>('disabled');
  /** The chosen values, in the order of the right list. */
  readonly value = model<TValue[]>([]);

  readonly label = input('');
  /** Names the whole control where there is no visible `label`; ignored beside one. */
  readonly ariaLabel = input('');
  /** The left list's title. Unset, `GOG_CONFIG.labels.picklistSource`, then `'Available'`. */
  readonly sourceLabel = input<string | undefined>(undefined);
  /** The right list's title. Unset, `GOG_CONFIG.labels.picklistTarget`, then `'Selected'`. */
  readonly targetLabel = input<string | undefined>(undefined);

  /** Puts a search box over each list. Moving "all" then moves what was found. */
  readonly filter = input(false, { transform: booleanAttribute });
  /** Unset, falls back to `GOG_CONFIG.labels.filterPlaceholder`, then to `'Search...'`. */
  readonly filterPlaceholder = input<string | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.labels.filterEmpty`, then to `'No matches'`. */
  readonly filterEmptyMessage = input<string | undefined>(undefined);
  /** How an option is matched; unset, its label contains the query, case aside. */
  readonly filterMatch = input<((option: TOption, query: string) => boolean) | null>(null);
  /** Lets the reader put the right list in order, with buttons and `Alt` + arrows. */
  readonly reorder = input(false, { transform: booleanAttribute });
  /** The height of each list, as any CSS length. Unset, `--gog-picklist-height`. */
  readonly height = input('');

  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  readonly errorMessage = input('');
  /** Unset, falls back to `GOG_CONFIG.control.errorDisplay`, then to `'manual'`. */
  readonly errorDisplay = input<GogErrorDisplay | undefined>(undefined);

  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly config = inject(GOG_CONFIG);
  protected readonly resolvedFilterPlaceholder = computed(
    () => this.filterPlaceholder() ?? this.config.labels?.filterPlaceholder ?? 'Search...',
  );
  protected readonly resolvedFilterEmpty = computed(
    () => this.filterEmptyMessage() ?? this.config.labels?.filterEmpty ?? 'No matches',
  );
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  protected readonly optionSlot = contentChild(GogPicklistOptionDirective);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.config.control?.size, 'md'),
  );
  private readonly errorState = new GogErrorState(
    this.errorMessage,
    computed(() =>
      resolveConfigured(this.errorDisplay(), this.config.control?.errorDisplay, 'manual'),
    ),
    this.ngControl,
  );
  protected readonly hasError = this.errorState.hasError;
  protected readonly visibleError = this.errorState.visibleError;

  protected readonly uid = nextGogControlId('gog-picklist');
  protected readonly errorId = computed(() => (this.visibleError() ? `${this.uid}-error` : null));

  private readonly configLabels = this.config.labels ?? {};
  protected readonly labels = {
    add: this.configLabels.picklistAdd ?? 'Add marked',
    addAll: this.configLabels.picklistAddAll ?? 'Add all',
    remove: this.configLabels.picklistRemove ?? 'Remove marked',
    removeAll: this.configLabels.picklistRemoveAll ?? 'Remove all',
    up: this.configLabels.picklistUp ?? 'Move up',
    down: this.configLabels.picklistDown ?? 'Move down',
    search: this.configLabels.picklistSearch ?? ((list: string) => `Search: ${list}`),
    moved:
      this.configLabels.picklistMoved ??
      ((items: readonly string[], list: string) =>
        `${items.length === 1 ? items[0] : items.length} moved to: ${list}`),
    position:
      this.configLabels.picklistPosition ??
      ((item: string, position: number, count: number) => `${item}, ${position} of ${count}`),
  };
  /** What the last move did, for a screen reader: the rows leave the list it is reading. */
  protected readonly status = signal('');

  private readonly rows = computed(() => {
    const optionValue = this.optionValue();
    const dataKey = this.dataKey();
    return this.options().map((option, index): Row<TOption> => {
      const value = readOptionValue(option, optionValue);
      return {
        option,
        value,
        key: keyOf(value, dataKey),
        label: String(readOptionLabel(option, this.optionLabel()) ?? ''),
        disabled: !!readOption(option, this.optionDisabled()),
        id: `${this.uid}-option-${index}`,
      };
    });
  });
  private readonly chosen = computed(
    () => new Set((this.value() ?? []).map((value) => keyOf(value, this.dataKey()))),
  );
  private readonly matches = (row: Row<TOption>, query: string): boolean => {
    const match = this.filterMatch();
    return match ? match(row.option, query) : row.label.toLowerCase().includes(query.toLowerCase());
  };

  protected readonly source = new Side<TOption>(
    false,
    computed(() => this.rows().filter((row) => !this.chosen().has(row.key))),
    this.matches,
  );
  protected readonly target = new Side<TOption>(
    true,
    computed(() => {
      const byKey = new Map(this.rows().map((row) => [row.key, row]));
      return [...this.chosen()].flatMap((key) => byKey.get(key) ?? []);
    }),
    this.matches,
  );

  protected readonly canMoveUp = computed(() => this.canReorder(-1));
  protected readonly canMoveDown = computed(() => this.canReorder(1));

  private onChange: (value: TValue[]) => void = () => {};
  private onTouched: () => void = () => {};
  private pointerType = '';

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;
  }

  ngDoCheck(): void {
    this.errorState.check();
  }

  writeValue(value: TValue[] | null): void {
    this.value.set(value ?? []);
  }

  registerOnChange(fn: (value: TValue[]) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  protected titleOf(side: Side<TOption>): string {
    return side.target
      ? resolveConfigured(this.targetLabel(), this.configLabels.picklistTarget, 'Selected')
      : resolveConfigured(this.sourceLabel(), this.configLabels.picklistSource, 'Available');
  }

  protected listId(side: Side<TOption>): string {
    return `${this.uid}-${side.target ? 'target' : 'source'}`;
  }

  protected contextOf(side: Side<TOption>, row: Row<TOption>): GogPicklistOptionContext<TOption> {
    return {
      $implicit: row.option,
      label: row.label,
      marked: side.marked().has(row.key),
      disabled: row.disabled,
    };
  }

  protected onFocusOut(event: FocusEvent): void {
    if (!this.host.contains(event.relatedTarget as Node | null)) this.onTouched();
  }

  protected onListFocus(side: Side<TOption>): void {
    if (!side.activeRow()) side.active.set((side.markedRows()[0] ?? side.enabled()[0])?.key);
  }

  protected onPointerdown(event: PointerEvent): void {
    this.pointerType = event.pointerType;
  }

  protected onRowClick(side: Side<TOption>, row: Row<TOption>, event: MouseEvent): void {
    if (this.isDisabled() || row.disabled) return;
    // A finger has no Ctrl, so a tap adds to what is marked rather than replacing it.
    if (event.ctrlKey || event.metaKey || (this.pointerType === 'touch' && !event.shiftKey)) {
      side.toggle(row);
    } else {
      side.markTo(row, event.shiftKey);
    }
  }

  protected onRowDblclick(side: Side<TOption>, row: Row<TOption>): void {
    if (!this.isDisabled() && !row.disabled) this.move(side, [row]);
  }

  protected onListKeydown(side: Side<TOption>, event: KeyboardEvent): void {
    if (this.isDisabled()) return;
    const rows = side.enabled();
    const active = side.activeRow();
    const ctrl = event.ctrlKey || event.metaKey;
    const index = active ? rows.indexOf(active) : -1;
    const steps: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      Home: 0,
      End: rows.length - 1,
    };

    if (event.key in steps) {
      event.preventDefault();
      if (event.altKey) {
        if (side.target && event.key === 'ArrowUp') this.moveBy(-1);
        if (side.target && event.key === 'ArrowDown') this.moveBy(1);
        return;
      }
      const next = rows[Math.max(0, Math.min(steps[event.key], rows.length - 1))];
      if (!next) return;
      if (ctrl) side.active.set(next.key);
      else side.markTo(next, event.shiftKey);
      this.reveal(next);
    } else if (event.key === ' ') {
      event.preventDefault();
      if (active) side.toggle(active);
    } else if (event.key === 'Enter') {
      event.preventDefault();
      const marked = side.markedRows();
      this.move(side, marked.length ? marked : active ? [active] : []);
      // By the physical key, as the letter is another one on a non-Latin layout.
    } else if (ctrl && event.code === 'KeyA') {
      event.preventDefault();
      side.mark(rows, active ?? rows[0]);
    }
  }

  /** Moves rows out of `side` into the other list, where they stay marked. */
  protected move(side: Side<TOption>, rows: readonly Row<TOption>[], event?: Event): void {
    if (!rows.length) return;
    const moved = new Set(rows.map((row) => row.key));
    const before = side.enabled();
    const last = before.indexOf(rows[rows.length - 1]);
    const next =
      before.slice(last + 1).find((row) => !moved.has(row.key)) ??
      before
        .slice(0, last)
        .reverse()
        .find((row) => !moved.has(row.key));
    const other = side.target ? this.source : this.target;

    this.commit(
      side.target
        ? this.value().filter((value) => !moved.has(keyOf(value, this.dataKey())))
        : [...(this.value() ?? []), ...rows.map((row) => row.value as TValue)],
    );
    side.mark([]);
    side.active.set(next?.key);
    side.anchor = next?.key;
    other.mark(rows);
    other.anchor = rows[0].key;
    this.status.set(
      this.labels.moved(
        rows.map((row) => row.label),
        this.titleOf(other),
      ),
    );
    this.reveal(rows[0]);
    this.keepFocus(side, event);
  }

  /** Moves the marked rows of the right list one place, each past an unmarked neighbour. */
  protected moveBy(step: 1 | -1, event?: Event): void {
    if (!this.reorder() || !this.canReorder(step)) return;
    const marked = this.target.marked();
    const rows = [...this.target.rows()];
    const order = rows.map((_, index) => index);
    for (const index of step < 0 ? order : order.reverse()) {
      const other = index + step;
      if (!marked.has(rows[index].key) || !rows[other] || marked.has(rows[other].key)) continue;
      [rows[index], rows[other]] = [rows[other], rows[index]];
    }
    // A value no option answers to is not drawn, and keeps its place.
    const known = new Set(rows.map((row) => row.key));
    // The objects that are there move, and not their options, which may be other objects.
    const key = (value: TValue) => keyOf(value, this.dataKey());
    const held = new Map(this.value().map((value) => [key(value), value]));
    const queue = rows.map((row) => held.get(row.key) as TValue);
    this.commit(this.value().map((value) => (known.has(key(value)) ? queue.shift()! : value)));

    const first = this.target.markedRows()[0];
    const position = this.target.rows().findIndex((row) => row.key === first.key) + 1;
    this.status.set(this.labels.position(first.label, position, rows.length));
    this.reveal(first);
    this.keepFocus(this.target, event);
  }

  private canReorder(step: 1 | -1): boolean {
    // With rows hidden by the search, "one place up" would be a place nobody sees.
    if (this.target.query().trim()) return false;
    const rows = this.target.rows();
    const marked = this.target.marked();
    return rows.some((row, index) => {
      const other = rows[index + step];
      return marked.has(row.key) && !!other && !marked.has(other.key);
    });
  }

  private commit(value: TValue[]): void {
    this.value.set(value);
    this.onChange(value);
  }

  /** Scrolls the row's own list to it, and never the page. */
  private reveal(row: Row<TOption>): void {
    afterNextRender(
      () => {
        const element = this.host.querySelector<HTMLElement>(`#${row.id}`);
        const viewport = element?.closest<HTMLElement>('.gog-scroll__viewport');
        if (!element || !viewport) return;
        const item = element.getBoundingClientRect();
        const box = viewport.getBoundingClientRect();
        if (item.top < box.top) viewport.scrollTop += item.top - box.top;
        else if (item.bottom > box.bottom) viewport.scrollTop += item.bottom - box.bottom;
      },
      { injector: this.injector },
    );
  }

  /** A button that has just run out of work is disabled and drops the focus; its list takes it. */
  private keepFocus(side: Side<TOption>, event?: Event): void {
    const button = (event?.target as HTMLElement | undefined)?.closest('button');
    if (!button) return;
    afterNextRender(
      () => {
        if (button.disabled) this.host.querySelector<HTMLElement>(`#${this.listId(side)}`)?.focus();
      },
      { injector: this.injector },
    );
  }
}
