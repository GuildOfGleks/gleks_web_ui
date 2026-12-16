import { NgTemplateOutlet } from '@angular/common';
import {
  afterNextRender,
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  Directive,
  effect,
  ElementRef,
  inject,
  Injector,
  input,
  linkedSignal,
  model,
  output,
  signal,
  TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogInputfieldComponent } from '@guildofgleks/ui/inputfield';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import {
  GOG_CONFIG,
  GOG_FOCUSABLE,
  type GogIconName,
  type GogOptionAccessor,
  type GogSize,
  gogWarnIfUnnamed,
  nextGogControlId,
  readOption,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import {
  GOG_TREE_HOST,
  type GogTreeCheck,
  type GogTreeChildren,
  GogTreeData,
  type GogTreeHost,
  type GogTreeItem,
  gogTreeKey,
} from '@guildofgleks/ui/shared/tree';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

/** What choosing a node does. `'checkbox'` carries a choice down to its children and up to its parents. */
export type GogTreeSelectionMode = 'none' | 'single' | 'multiple' | 'checkbox';

/** What a `gogTreeNode` template is given. */
export interface GogTreeNodeContext<TNode> {
  /** The consumer's own node object, untouched. */
  $implicit: TNode;
  /** The resolved label, so a custom row can decorate it rather than re-derive it. */
  label: string;
  /** 1 for a node at the top. */
  level: number;
  expanded: boolean;
  /** Whether it has, or may turn out to have, children. */
  expandable: boolean;
  /** Selected, or checked. */
  selected: boolean;
  /** Some of what is under it is checked, and not all. */
  partial: boolean;
  disabled: boolean;
}

/**
 * Custom markup for one node, in place of its icon and label:
 *
 * ```html
 * <ng-template gogTreeNode [gogTreeNodeTypeOf]="folders" let-folder let-label="label">
 *   {{ label }} <gog-badge [value]="folder.count" variant="neutral" />
 * </ng-template>
 * ```
 */
@Directive({ selector: '[gogTreeNode]' })
export class GogTreeNodeDirective<TNode = unknown> {
  readonly templateRef = inject<TemplateRef<GogTreeNodeContext<TNode>>>(TemplateRef);

  /** Types the template's context; never read at runtime. Bind the tree's `nodes`. */
  readonly gogTreeNodeTypeOf = input<readonly TNode[]>();

  static ngTemplateContextGuard<TNode>(
    _dir: GogTreeNodeDirective<TNode>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogTreeNodeContext<TNode> {
    return true;
  }
}

interface Row<TNode> {
  readonly item: GogTreeItem<TNode>;
  readonly expandable: boolean;
  readonly open: boolean;
  readonly position: number;
  readonly count: number;
}

/** How long a pause ends a typed word, in ms. */
const TYPEAHEAD_MS = 500;

/**
 * A tree of the consumer's own objects.
 *
 * ```html
 * <gog-tree
 *   ariaLabel="Departments"
 *   [nodes]="departments"
 *   selectionMode="checkbox"
 *   [(selection)]="selectedIds"
 *   [(expanded)]="openIds"
 *   filter
 * />
 * ```
 *
 * `nodes` is never changed. What is selected and what is open are two arrays of keys, so both
 * outlive a refresh of the data.
 */
@Component({
  selector: 'gog-tree',
  imports: [
    GogIconComponent,
    GogInputfieldComponent,
    GogScrollComponent,
    GogSpinnerComponent,
    NgTemplateOutlet,
  ],
  templateUrl: './tree.component.html',
  styleUrl: './tree.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'gog-tree--' + resolvedSize()",
    '[style.max-height]': 'maxHeight() || null',
  },
})
export class GogTreeComponent<TNode = Record<string, unknown>, TKey = string | number> {
  readonly nodes = input<readonly TNode[]>([]);
  /** A property path or a function, as `optionLabel` on `gog-select`. */
  readonly nodeLabel = input<GogOptionAccessor<TNode, string>>('name');
  /** What `selection` and `expanded` hold; unique in the whole tree. */
  readonly nodeKey = input<GogOptionAccessor<TNode, unknown>>('id');
  readonly nodeChildren =
    input<GogOptionAccessor<TNode, readonly TNode[] | null | undefined>>('children');
  /** A disabled node cannot be chosen, and can still be opened. */
  readonly nodeDisabled = input<GogOptionAccessor<TNode, boolean>>('disabled');
  /** An icon in front of the label. */
  readonly nodeIcon = input<GogOptionAccessor<TNode, GogIconName | undefined> | null>(null);
  /** With `loadChildren`: nodes known to have no children, which then have no arrow. */
  readonly nodeLeaf = input<GogOptionAccessor<TNode, boolean>>('leaf');
  /**
   * Fetches a node's children when it is first opened. Asked only of a node whose own are `undefined`
   * or `null`; an empty array says it has none.
   */
  readonly loadChildren = input<((node: TNode) => GogTreeChildren<TNode>) | null>(null);

  readonly selectionMode = input<GogTreeSelectionMode>('none');
  /**
   * Only nodes without children end up in `selection`. A click on any other opens it; in `'checkbox'`
   * mode it still checks all that is under it.
   */
  readonly leavesOnly = input(false, { transform: booleanAttribute });
  /** The keys of what is selected; in `'checkbox'` mode, of every checked node, parents included. */
  readonly selection = model<readonly TKey[]>([]);
  /** The keys of the nodes that are open. */
  readonly expanded = model<readonly TKey[]>([]);

  /** Puts a search box over the tree. */
  readonly filter = input(false, { transform: booleanAttribute });
  readonly filterPlaceholder = input('Search...');
  readonly filterEmptyMessage = input('No matches');
  /** How a node is matched; unset, its label contains the query, case aside. */
  readonly filterMatch = input<((node: TNode, query: string) => boolean) | null>(null);

  /** Names the tree for assistive tech. */
  readonly ariaLabel = input('');
  /** Any CSS length. Past it the tree scrolls inside itself; unset, it is as tall as its rows. */
  readonly maxHeight = input('');
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);

  /** A node was clicked, or Enter was pressed on it; not a disabled one. */
  readonly gogNodeClick = output<TNode>();
  /** `loadChildren` failed. The node closes, so opening it again tries again. */
  readonly gogLoadError = output<{ node: TNode; error: unknown }>();

  private readonly config = inject(GOG_CONFIG);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly list = viewChild.required<ElementRef<HTMLElement>>('list');
  private readonly nodeSlot = contentChild(GogTreeNodeDirective);
  protected readonly nodeTemplate = computed(
    () => this.nodeSlot()?.templateRef ?? this.outer?.nodeTemplate(),
  );

  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.config.control?.size, 'md'),
  );
  protected readonly searchLabel = computed(() => {
    const name = this.ariaLabel();
    return this.config.labels?.treeSearch?.(name) ?? (name ? `Search: ${name}` : 'Search');
  });

  private readonly uid = nextGogControlId('gog-tree');
  protected readonly query = signal('');
  private readonly activeKey = signal<string | null>(null);
  /** Where a Shift range starts. */
  private anchor: string | null = null;
  private pointerType = '';
  private typed = '';
  private typedAt = 0;

  private readonly outer = inject<GogTreeHost<TNode>>(GOG_TREE_HOST, { optional: true });
  private readonly data = this.outer?.data ?? new GogTreeData<TNode>(this, this.uid);
  private readonly items = this.data.items;
  protected readonly loading = this.data.loading;
  protected readonly treeId = this.outer?.treeId ?? null;

  private readonly expandedKeys = computed(() => new Set(this.expanded().map(gogTreeKey)));
  private readonly selectedKeys = computed(() => new Set(this.selection().map(gogTreeKey)));

  /** What a search leaves — the matches, the way to them and what is under them — or `null`. */
  private readonly found = computed(() => {
    const query = this.query().trim();
    if (!query || !this.filter()) return null;
    const match = this.filterMatch();
    const lower = query.toLowerCase();
    const kept = new Set<GogTreeItem<TNode>>();
    const opened = new Set<GogTreeItem<TNode>>();
    const visit = (item: GogTreeItem<TNode>, under: boolean): boolean => {
      const matches = match ? match(item.node, query) : item.label.toLowerCase().includes(lower);
      let below = false;
      for (const child of item.children) below = visit(child, under || matches) || below;
      if (below) opened.add(item);
      if (below || matches || under) kept.add(item);
      return below || matches;
    };
    for (const root of this.items().roots) visit(root, false);
    return { kept, opened };
  });
  /** What the reader opened and closed while searching; gone with the query, and never in `expanded`. */
  private readonly searchToggles = linkedSignal<string, ReadonlyMap<string, boolean>>({
    source: this.query,
    computation: () => new Map(),
  });

  protected readonly rows = computed(() => {
    const rows: Row<TNode>[] = [];
    const found = this.found();
    const toggles = this.searchToggles();
    const expanded = this.expandedKeys();
    const add = (siblings: readonly GogTreeItem<TNode>[]): void => {
      const shown = found ? siblings.filter((item) => found.kept.has(item)) : siblings;
      shown.forEach((item, index) => {
        const expandable = item.children.length > 0 || item.unknown;
        const open =
          expandable &&
          (found
            ? (toggles.get(item.key) ?? (found.opened.has(item) || expanded.has(item.key)))
            : expanded.has(item.key));
        rows.push({ item, expandable, open, position: index + 1, count: shown.length });
        if (open) add(item.children);
      });
    };
    add(this.items().roots);
    return rows;
  });

  private readonly checks = computed(() =>
    this.selectionMode() === 'checkbox'
      ? this.data.checksOf(this.selectedKeys())
      : new Map<string, GogTreeCheck>(),
  );

  /** The row the keys act from: the one last used, or the nearest parent of it still in sight. */
  protected readonly activeRow = computed(() => {
    const rows = new Map(this.rows().map((row) => [row.item, row]));
    let item = this.items().byKey.get(this.activeKey() ?? '') ?? null;
    while (item && !rows.has(item)) item = item.parent;
    return (item && rows.get(item)) ?? null;
  });

  constructor() {
    effect(() => {
      if (!this.loadChildren()) return;
      const waiting = this.rows().filter((row) => row.open && row.item.unknown);
      untracked(() => waiting.forEach((row) => this.data.load(row.item)));
    });
    const unlisten = this.data.onLoadError((item, error) => {
      this.expanded.set(this.expanded().filter((value) => gogTreeKey(value) !== item.key));
      this.searchToggles.update((toggles) => new Map(toggles).set(item.key, false));
      this.gogLoadError.emit({ node: item.node, error });
    });
    inject(DestroyRef).onDestroy(() => {
      unlisten();
      if (!this.outer) this.data.cancel();
    });
    afterNextRender(() =>
      gogWarnIfUnnamed(this.list().nativeElement, 'gog-tree', 'Give it an `ariaLabel`.'),
    );
  }

  /**
   * The node an element is in, or `null`. For what listens on the whole tree, such as a context menu:
   *
   * ```html
   * <gog-tree #tree [nodes]="files" [gogContextMenu]="menu" [gogContextMenuResolve]="tree.nodeOf" />
   * ```
   */
  readonly nodeOf = (element: Element): TNode | null => {
    let row = element.closest('.gog-tree__row');
    // Out of any tree inside a node, to the node of this one.
    while (row && row.closest('gog-tree') !== this.host) {
      row = row.parentElement?.closest('.gog-tree__row') ?? null;
    }
    return this.rows().find((candidate) => candidate.item.id === row?.id)?.item.node ?? null;
  };

  /** Opens every node whose children are known; with `loadChildren` it fetches nothing. */
  expandAll(): void {
    const items = [...this.items().byKey.values()].filter((item) => item.children.length);
    this.expanded.set(items.map((item) => item.value as TKey));
    this.searchToggles.set(new Map());
  }

  collapseAll(): void {
    this.expanded.set([]);
    this.searchToggles.set(new Map());
  }

  /** Forgets what `loadChildren` brought for `key`, or for every node; open ones are fetched again. */
  reload(key?: TKey): void {
    this.data.forget(key);
  }

  protected stateOf(row: Row<TNode>): GogTreeCheck {
    return this.checks().get(row.item.key) ?? 'off';
  }

  protected isSelected(row: Row<TNode>): boolean {
    const mode = this.selectionMode();
    if (mode === 'checkbox') return this.stateOf(row) === 'on';
    return mode !== 'none' && this.selectedKeys().has(row.item.key);
  }

  protected ariaChecked(row: Row<TNode>): string | null {
    if (this.selectionMode() !== 'checkbox') return null;
    return { on: 'true', partial: 'mixed', off: 'false' }[this.stateOf(row)];
  }

  protected indentOf(row: Row<TNode>): string {
    return `calc(${row.item.level - 1} * var(--gog-tree-indent) + var(--gog-tree-row-padding-x))`;
  }

  protected iconOf(row: Row<TNode>): GogIconName | undefined {
    const icon = this.nodeIcon();
    return icon === null ? undefined : readOption(row.item.node, icon);
  }

  protected contextOf(row: Row<TNode>): GogTreeNodeContext<TNode> {
    return {
      $implicit: row.item.node,
      label: row.item.label,
      level: row.item.level,
      expanded: row.open,
      expandable: row.expandable,
      selected: this.isSelected(row),
      partial: this.stateOf(row) === 'partial',
      disabled: row.item.disabled,
    };
  }

  protected onFocus(): void {
    if (this.activeRow()) return;
    const rows = this.rows();
    const first = rows.find((row) => this.isSelected(row)) ?? rows[0];
    if (first) this.activeKey.set(first.item.key);
  }

  protected onPointerdown(event: PointerEvent): void {
    this.pointerType = event.pointerType;
  }

  protected onToggleClick(row: Row<TNode>, event: MouseEvent): void {
    // A node with nothing to open has no arrow there, and the click is the row's.
    if (!row.expandable) return;
    event.stopPropagation();
    this.activeKey.set(row.item.key);
    this.setOpen(row, !row.open);
  }

  protected onRowClick(row: Row<TNode>, event: MouseEvent): void {
    // A button or a link in a custom node has its own business.
    const inner = (event.target as Element).closest(GOG_FOCUSABLE);
    if (inner && (event.currentTarget as Element).contains(inner)) return;
    this.activeKey.set(row.item.key);
    const toggle =
      event.ctrlKey || event.metaKey || this.pointerType === 'touch' || !!this.outer?.clickToggles;
    this.choose(row, event.shiftKey ? 'range' : toggle ? 'toggle' : 'only');
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.target !== event.currentTarget || event.altKey) return;
    const rows = this.rows();
    const row = this.activeRow() ?? rows[0];
    if (!row) return;

    if (event.ctrlKey || event.metaKey) {
      // By the physical key, as the letter is another one on a non-Latin layout.
      if (event.code !== 'KeyA' || this.selectionMode() !== 'multiple') return;
      event.preventDefault();
      this.select(rows);
      return;
    }

    const index = rows.indexOf(row);
    const rtl = getComputedStyle(this.host).direction === 'rtl';
    switch (event.key) {
      case 'ArrowDown':
        this.moveTo(rows[index + 1]);
        break;
      case 'ArrowUp':
        this.moveTo(rows[index - 1]);
        break;
      case 'Home':
        this.moveTo(rows[0]);
        break;
      case 'End':
        this.moveTo(rows[rows.length - 1]);
        break;
      case rtl ? 'ArrowLeft' : 'ArrowRight':
        if (row.expandable && !row.open) this.setOpen(row, true);
        else if (rows[index + 1]?.item.parent === row.item) this.moveTo(rows[index + 1]);
        break;
      case rtl ? 'ArrowRight' : 'ArrowLeft':
        if (row.open) this.setOpen(row, false);
        else this.moveTo(rows.find((other) => other.item === row.item.parent));
        break;
      case '*':
        for (const other of rows) {
          if (other.item.parent === row.item.parent && other.expandable) this.setOpen(other, true);
        }
        break;
      case 'Enter':
        this.choose(row, this.outer?.clickToggles ? 'toggle' : 'only');
        break;
      case ' ':
        // Inside a typed word it is a letter of it.
        if (this.isTyping()) this.typeahead(' ', rows, index);
        else this.choose(row, event.shiftKey ? 'range' : 'toggle', false);
        break;
      default:
        if (event.key.length !== 1) return;
        this.typeahead(event.key, rows, index);
    }
    event.preventDefault();
  }

  private isTyping(): boolean {
    return this.typed !== '' && performance.now() - this.typedAt < TYPEAHEAD_MS;
  }

  private typeahead(letter: string, rows: readonly Row<TNode>[], index: number): void {
    this.typed = (this.isTyping() ? this.typed : '') + letter.toLowerCase();
    this.typedAt = performance.now();
    // A first letter looks past the row it is on; the next ones may still mean that row.
    const from = this.typed.length === 1 ? index + 1 : index;
    const order = [...rows.slice(from), ...rows.slice(0, from)];
    this.moveTo(order.find((row) => row.item.label.toLowerCase().startsWith(this.typed)));
  }

  private moveTo(row: Row<TNode> | undefined): void {
    if (!row) return;
    this.activeKey.set(row.item.key);
    afterNextRender(
      () => this.host.querySelector(`#${row.item.id}`)?.scrollIntoView?.({ block: 'nearest' }),
      { injector: this.injector },
    );
  }

  private setOpen(row: Row<TNode>, open: boolean): void {
    const { key, value } = row.item;
    if (this.found()) {
      this.searchToggles.update((toggles) => new Map(toggles).set(key, open));
      return;
    }
    const others = this.expanded().filter((other) => gogTreeKey(other) !== key);
    this.expanded.set(open ? [...others, value as TKey] : others);
  }

  /** `activate` is a click or Enter, which also tells the app; Space only chooses. */
  private choose(row: Row<TNode>, how: 'only' | 'toggle' | 'range', activate = true): void {
    const mode = this.selectionMode();
    if (!this.isSelectable(row)) {
      if (row.expandable) this.setOpen(row, !row.open);
    } else if (!row.item.disabled) {
      if (mode === 'checkbox') this.toggleCheck(row.item);
      else if (mode === 'multiple' && how === 'range') this.selectRange(row);
      else if (mode === 'multiple' && how === 'toggle') this.toggleSelected(row);
      else {
        this.anchor = row.item.key;
        this.select([row]);
      }
    }
    if (activate && !row.item.disabled) this.gogNodeClick.emit(row.item.node);
  }

  private select(rows: readonly Row<TNode>[]): void {
    this.selection.set(
      rows
        .filter((row) => !row.item.disabled && this.isSelectable(row))
        .map((row) => row.item.value as TKey),
    );
  }

  private toggleSelected(row: Row<TNode>): void {
    const { key, value } = row.item;
    this.anchor = key;
    const others = this.selection().filter((other) => gogTreeKey(other) !== key);
    this.selection.set(this.isSelected(row) ? others : [...others, value as TKey]);
  }

  private selectRange(row: Row<TNode>): void {
    const rows = this.rows();
    const to = rows.indexOf(row);
    const from = rows.findIndex((other) => other.item.key === this.anchor);
    if (from === -1) {
      this.anchor = row.item.key;
      this.select([row]);
      return;
    }
    this.select(rows.slice(Math.min(from, to), Math.max(from, to) + 1));
  }

  /** Flips everything under a node that can be flipped: what a search hides is left as it was. */
  private toggleCheck(item: GogTreeItem<TNode>): void {
    const kept = this.found()?.kept;
    const leavesOf = (from: GogTreeItem<TNode>): GogTreeItem<TNode>[] =>
      from.children.length
        ? from.children
            .filter((child) => !child.disabled && (!kept || kept.has(child)))
            .flatMap(leavesOf)
        : [from];
    const { roots, byKey } = this.items();
    const checks = this.checks();
    const leaves = new Set(leavesOf(item));
    const on = ![...leaves].every((leaf) => checks.get(leaf.key) === 'on');

    const visit = (from: GogTreeItem<TNode>): { on: boolean; keys: TKey[] } => {
      const below = from.children.map(visit);
      let checked = leaves.has(from) ? on : checks.get(from.key) === 'on';
      if (below.length) checked = below.every((child) => child.on);
      const keys = below.flatMap((child) => child.keys);
      const own = checked && !(this.leavesOnly() && below.length);
      return { on: checked, keys: own ? [from.value as TKey, ...keys] : keys };
    };
    // Keys of nodes that are not here, such as children not fetched yet, stay in the selection.
    const elsewhere = this.selection().filter((value) => !byKey.has(gogTreeKey(value)));
    this.selection.set([...roots.flatMap((root) => visit(root).keys), ...elsewhere]);
  }

  /** In `'checkbox'` mode a parent can always be checked: `leavesOnly` is about what is emitted. */
  protected isSelectable(row: Row<TNode>): boolean {
    const mode = this.selectionMode();
    return mode === 'checkbox' || (mode !== 'none' && !(this.leavesOnly() && row.expandable));
  }
}
