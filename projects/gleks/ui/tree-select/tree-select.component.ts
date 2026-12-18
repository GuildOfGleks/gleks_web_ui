import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  model,
  output,
  TemplateRef,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import {
  configurableBooleanAttribute,
  type GogIconName,
  type GogOptionAccessor,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import {
  GogDropdownChevronDirective,
  GogDropdownFieldBase,
  gogLabelSummary,
} from '@guildofgleks/ui/shared/dropdown';
import {
  GOG_TREE_HOST,
  type GogTreeChildren,
  GogTreeData,
  type GogTreeHost,
  type GogTreeItem,
  gogTreeKey,
} from '@guildofgleks/ui/shared/tree';
import { GogTooltipDirective } from '@guildofgleks/ui/tooltip';
import { GogTreeComponent, GogTreeNodeDirective } from '@guildofgleks/ui/tree';

/**
 * A field that opens a `gog-tree`, and holds the key, or the keys, of what is chosen in it.
 *
 * ```html
 * <gog-tree-select
 *   label="Departments"
 *   [nodes]="departments"
 *   selectionMode="checkbox"
 *   [(value)]="departmentIds"
 *   filter
 * />
 * ```
 *
 * `value` is one key or `null` with `'single'`, and an array of them otherwise.
 */
@Component({
  selector: 'gog-tree-select',
  imports: [GogIconComponent, GogTooltipDirective, GogTreeComponent, NgTemplateOutlet],
  templateUrl: './tree-select.component.html',
  // The field is the multiselect's, down to its tokens: side by side in a form they are one thing.
  styleUrls: ['../multiselect/multiselect.component.scss', './tree-select.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Not `providers`: a tree projected by the consumer is none of this one's.
  viewProviders: [
    { provide: GOG_TREE_HOST, useFactory: () => inject(GogTreeSelectComponent).treeHost },
  ],
  host: {
    '[style.--gog-multiselect-min-width]': 'minWidth()',
  },
})
export class GogTreeSelectComponent<
  TNode = Record<string, unknown>,
  TValue = unknown,
> extends GogDropdownFieldBase<TValue> {
  readonly nodes = input<readonly TNode[]>([]);
  /** A property path or a function, as `optionLabel` on `gog-select`. */
  readonly nodeLabel = input<GogOptionAccessor<TNode, string>>('name');
  /** What `value` and `expanded` hold; unique in the whole tree. */
  readonly nodeKey = input<GogOptionAccessor<TNode, unknown>>('id');
  readonly nodeChildren =
    input<GogOptionAccessor<TNode, readonly TNode[] | null | undefined>>('children');
  /** A disabled node cannot be chosen, and can still be opened. */
  readonly nodeDisabled = input<GogOptionAccessor<TNode, boolean>>('disabled');
  /** An icon in front of the label. */
  readonly nodeIcon = input<GogOptionAccessor<TNode, GogIconName | undefined> | null>(null);
  /** With `loadChildren`: nodes known to have no children, which then have no arrow. */
  readonly nodeLeaf = input<GogOptionAccessor<TNode, boolean>>('leaf');
  /** Fetches a node's children when it is first opened, as on `gog-tree`. */
  readonly loadChildren = input<((node: TNode) => GogTreeChildren<TNode>) | null>(null);

  readonly selectionMode = input<'single' | 'multiple' | 'checkbox'>('single');
  /** Only nodes without children can be the value; a click on any other opens it. */
  readonly leavesOnly = input(false, { transform: booleanAttribute });
  /** Two-way bindable: a key or `null` with `'single'`, an array of keys otherwise. */
  readonly value = model<TValue>(null as TValue);
  /** The keys of the open nodes. Opening the panel adds the way to what is chosen. */
  readonly expanded = model<readonly (string | number)[]>([]);
  /**
   * Names a chosen key that has no node here, such as one in a branch not loaded yet. Unset, the
   * field shows the key itself.
   */
  readonly missingLabel = input<((key: unknown) => string) | null>(null);

  /** A search box in the panel. Unset, falls back to `GOG_CONFIG.dropdown.filter`, then to `false`. */
  readonly filter = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Unset, falls back to `GOG_CONFIG.labels.filterPlaceholder`, then to `'Search...'`. */
  readonly filterPlaceholder = input<string | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.labels.filterEmpty`, then to `'No matches'`. */
  readonly filterEmptyMessage = input<string | undefined>(undefined);
  /** How a node is matched; unset, its label contains the query, case aside. */
  readonly filterMatch = input<((node: TNode, query: string) => boolean) | null>(null);

  /** `loadChildren` failed. The node closes, so opening it again tries again. */
  readonly gogLoadError = output<{ node: TNode; error: unknown }>();

  protected readonly panelTemplate = viewChild<TemplateRef<unknown>>('panelTpl');
  protected readonly chevronSlot = contentChild(GogDropdownChevronDirective);
  private readonly nodeSlot = contentChild(GogTreeNodeDirective);
  private readonly summaryRef = viewChild<ElementRef<HTMLElement>>('summaryEl');
  private readonly injector = inject(Injector);

  protected readonly triggerClass = 'gog-ms';
  protected readonly sizeBlockClass = 'gog-ms-wrapper';
  protected readonly panelBlockClass = 'gog-ms__dropdown';
  protected readonly clearableByDefault = false;
  protected override readonly panelMaxHeightToken = '--gog-tree-select-panel-max-height';
  protected get emptyValue(): TValue {
    return (this.selectionMode() === 'single' ? null : []) as TValue;
  }

  protected readonly labelId = `gog-tree-select-label-${this.uid}`;
  protected readonly treeId = `gog-tree-select-tree-${this.uid}`;
  protected readonly errorId = computed(() =>
    this.visibleError() ? `gog-tree-select-error-${this.uid}` : null,
  );

  private readonly data = new GogTreeData<TNode>(this, `gog-tree-select-${this.uid}`);
  /** @internal What the panel's `gog-tree` reads through `GOG_TREE_HOST`. */
  readonly treeHost: GogTreeHost<TNode> = {
    data: this.data,
    treeId: this.treeId,
    nodeTemplate: computed(() => this.nodeSlot()?.templateRef),
  };

  protected readonly resolvedFilter = computed(() =>
    resolveConfigured(this.filter(), this.globalConfig.dropdown?.filter, false),
  );
  /** The value as the tree takes it, whatever the mode. */
  protected readonly keys = computed<readonly (string | number)[]>(() => {
    const value: unknown = this.value();
    if (value === null || value === undefined) return [];
    return Array.isArray(value) ? value : [value as string | number];
  });
  protected readonly hasFloatValue = computed(() => this.keys().length > 0);

  /** What the field names: in `'checkbox'` mode a node checked whole stands for all under it. */
  private readonly chosen = computed<GogTreeItem<TNode>[]>(() => {
    const keys = new Set(this.keys().map(gogTreeKey));
    if (!keys.size) return [];
    const { roots, byKey } = this.data.items();
    if (this.selectionMode() !== 'checkbox') {
      return [...byKey.values()].filter((item) => keys.has(item.key));
    }
    const checks = this.data.checksOf(keys);
    const whole = (items: readonly GogTreeItem<TNode>[]): GogTreeItem<TNode>[] =>
      items.flatMap((item) => (checks.get(item.key) === 'on' ? [item] : whole(item.children)));
    return whole(roots);
  });
  protected readonly chosenLabels = computed(() => {
    const { byKey } = this.data.items();
    const name = this.missingLabel() ?? String;
    const missing = this.keys().filter((key) => !byKey.has(gogTreeKey(key)));
    return [...this.chosen().map((item) => item.label), ...missing.map((key) => name(key))];
  });
  protected readonly summary = gogLabelSummary(this.chosenLabels, this.summaryRef);

  /** An appended panel that opens upwards hangs from its bottom edge, so it may grow and shrink. */
  protected readonly panelBottom = computed(() => {
    const placement = this.panelPlacement();
    if (placement?.direction !== 'up') return null;
    return this.document.documentElement.clientHeight - placement.top - placement.maxHeight;
  });
  /** The room there is, and never more than the token: branches open while the panel is up. */
  protected readonly panelHeightLimit = computed(
    () =>
      this.dropdownMaxHeight() ??
      `min(${this.resolvedPanelMaxHeight() ?? '100vh'}, var(${this.panelMaxHeightToken}))`,
  );

  constructor() {
    super();
    this.data.onLoadError((item, error) => {
      this.expanded.set(this.expanded().filter((key) => gogTreeKey(key) !== item.key));
      this.gogLoadError.emit({ node: item.node, error });
    });
    inject(DestroyRef).onDestroy(() => this.data.cancel());
  }

  /** Forgets what `loadChildren` brought for `key`, or for every node; open ones are fetched again. */
  reload(key?: string | number): void {
    this.data.forget(key);
  }

  protected override open(): void {
    if (this.isDisabled() || this.isOpen()) return;

    const open = new Map(this.expanded().map((key) => [gogTreeKey(key), key]));
    const before = open.size;
    for (const item of this.chosen()) {
      for (let up = item.parent; up; up = up.parent) open.set(up.key, up.value as string | number);
    }
    if (open.size > before) this.expanded.set([...open.values()]);

    super.open();
    afterNextRender(() => this.revealChosen(), { injector: this.injector });
  }

  protected onSelection(keys: readonly (string | number)[]): void {
    if (this.selectionMode() !== 'single') {
      this.commitValue([...keys] as TValue);
      return;
    }
    this.commitValue(keys[0] as TValue);
    this.close();
    this.focusTrigger();
  }

  /** Into the panel: its search box if it has one, the tree itself if not. */
  protected override onTriggerArrowKeydown(event: Event): void {
    if (!this.isOpen()) return;
    event.preventDefault();
    this.panelElement()?.querySelector<HTMLElement>('input, [role="tree"]')?.focus();
  }

  protected onPanelKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      this.onEscapeKeydown(event, true);
      event.stopPropagation();
      return;
    }
    if (event.key !== 'Tab') return;

    // An appended panel is the last thing in the document, so leaving it goes through the trigger.
    const target = event.target as HTMLElement;
    const onTree = target.id === this.treeId;
    if (event.shiftKey) {
      const first = this.panelElement()?.querySelector('input, [role="tree"]');
      if (target !== first) return;
      event.preventDefault();
    } else if (!onTree) return;
    this.close();
    // Forwards the browser goes on from the trigger, to whatever follows the field.
    this.focusTrigger();
  }

  private panelElement(): HTMLElement | null {
    const scope: HTMLElement = this.overlay.hostElement ?? this.elRef.nativeElement;
    return scope.querySelector(`.${this.panelBlockClass}`);
  }

  /** By the scroller alone: `scrollIntoView` would move the page as well. */
  private revealChosen(): void {
    const panel = this.panelElement();
    const row = panel?.querySelector('[aria-selected="true"], [aria-checked="true"]');
    const viewport = panel?.querySelector('.gog-scroll__viewport');
    if (!row || !viewport) return;
    const { top, height } = row.getBoundingClientRect();
    const box = viewport.getBoundingClientRect();
    if (top >= box.top && top + height <= box.bottom) return;
    viewport.scrollTop += top - box.top - (box.height - height) / 2;
  }
}
