import { computed, InjectionToken, type Signal, signal, type TemplateRef } from '@angular/core';

import { type GogOptionAccessor, readOption } from '@guildofgleks/ui/shared';

/** What `loadChildren` answers with: a promise, or an observable, whose first value is taken. */
export type GogTreeChildren<TNode> =
  | Promise<readonly TNode[]>
  | {
      subscribe(observer: {
        next: (nodes: readonly TNode[]) => void;
        error: (error: unknown) => void;
      }): { unsubscribe(): void };
    };

/** The inputs a tree is read from; every component showing one has them under these names. */
export interface GogTreeSource<TNode> {
  readonly nodes: Signal<readonly TNode[]>;
  readonly nodeLabel: Signal<GogOptionAccessor<TNode, string>>;
  readonly nodeKey: Signal<GogOptionAccessor<TNode, unknown>>;
  readonly nodeChildren: Signal<GogOptionAccessor<TNode, readonly TNode[] | null | undefined>>;
  readonly nodeDisabled: Signal<GogOptionAccessor<TNode, boolean>>;
  readonly nodeLeaf: Signal<GogOptionAccessor<TNode, boolean>>;
  readonly loadChildren: Signal<((node: TNode) => GogTreeChildren<TNode>) | null>;
}

/** One node with its accessors read. */
export interface GogTreeItem<TNode> {
  readonly node: TNode;
  readonly value: unknown;
  readonly key: string;
  readonly label: string;
  readonly disabled: boolean;
  readonly level: number;
  readonly parent: GogTreeItem<TNode> | null;
  readonly children: GogTreeItem<TNode>[];
  /** Nobody has said yet whether it has children: opening it asks. */
  readonly unknown: boolean;
  readonly id: string;
}

export type GogTreeCheck = 'on' | 'partial' | 'off';

/** Forms turn ids into strings, so keys are matched as such. */
export const gogTreeKey = (value: unknown): string => String(value);

/** A tree's nodes, read through their accessors, with the children `loadChildren` brought. */
export class GogTreeData<TNode> {
  /** Children fetched by `loadChildren`, by their parent's key. */
  private readonly loaded = signal<ReadonlyMap<string, readonly TNode[]>>(new Map());
  private readonly pending = signal<ReadonlySet<string>>(new Set());
  /** Keys of the nodes whose children are on their way. */
  readonly loading = this.pending.asReadonly();
  private readonly cancels = new Map<string, () => void>();
  private readonly errorListeners = new Set<(item: GogTreeItem<TNode>, error: unknown) => void>();

  constructor(
    private readonly source: GogTreeSource<TNode>,
    private readonly uid: string,
  ) {}

  readonly items = computed(() => {
    const byKey = new Map<string, GogTreeItem<TNode>>();
    const loaded = this.loaded();
    const lazy = this.source.loadChildren() !== null;
    const keyAt = this.source.nodeKey();
    const labelAt = this.source.nodeLabel();
    const childrenAt = this.source.nodeChildren();
    const disabledAt = this.source.nodeDisabled();
    const leafAt = this.source.nodeLeaf();
    const build = (
      nodes: readonly TNode[],
      level: number,
      parent: GogTreeItem<TNode> | null,
    ): GogTreeItem<TNode>[] =>
      nodes.map((node) => {
        const value = readOption(node, keyAt);
        const key = gogTreeKey(value);
        const children = readOption(node, childrenAt) ?? loaded.get(key);
        const item: GogTreeItem<TNode> = {
          node,
          value,
          key,
          label: String(readOption(node, labelAt) ?? ''),
          disabled: !!readOption(node, disabledAt),
          level,
          parent,
          children: [],
          unknown: lazy && !children && !readOption(node, leafAt),
          id: `${this.uid}-${byKey.size}`,
        };
        byKey.set(key, item);
        if (children) item.children.push(...build(children, level + 1, item));
        return item;
      });
    return { roots: build(this.source.nodes(), 1, null), byKey };
  });

  /** Every node's checkbox, worked out from the leaves up. */
  checksOf(selected: ReadonlySet<string>): Map<string, GogTreeCheck> {
    const checks = new Map<string, GogTreeCheck>();
    const visit = (item: GogTreeItem<TNode>, inherited: boolean): GogTreeCheck => {
      // A checked parent speaks for all that is under it, so children that arrive later are checked.
      const on = inherited || selected.has(item.key);
      const below = item.children.map((child) => visit(child, on));
      let state: GogTreeCheck = on ? 'on' : 'off';
      if (below.length) {
        if (below.every((child) => child === 'on')) state = 'on';
        else state = below.some((child) => child !== 'off') ? 'partial' : 'off';
      }
      checks.set(item.key, state);
      return state;
    };
    for (const root of this.items().roots) visit(root, false);
    return checks;
  }

  /** Calls `listener` whenever a node's children fail to come; returns how to stop. */
  onLoadError(listener: (item: GogTreeItem<TNode>, error: unknown) => void): () => void {
    this.errorListeners.add(listener);
    return () => this.errorListeners.delete(listener);
  }

  load(item: GogTreeItem<TNode>): void {
    const { key, node } = item;
    const load = this.source.loadChildren();
    if (!load || this.cancels.has(key)) return;

    let live = true;
    let unsubscribe = (): void => {};
    const finish = (): boolean => {
      if (!live) return false;
      live = false;
      this.cancels.delete(key);
      this.pending.update((keys) => new Set([...keys].filter((other) => other !== key)));
      unsubscribe();
      return true;
    };
    const next = (nodes: readonly TNode[]): void => {
      if (finish()) this.loaded.update((loaded) => new Map(loaded).set(key, nodes ?? []));
    };
    const error = (reason: unknown): void => {
      if (finish()) for (const listener of [...this.errorListeners]) listener(item, reason);
    };

    this.cancels.set(key, finish);
    this.pending.update((keys) => new Set(keys).add(key));
    const answer = load(node);
    if ('subscribe' in answer) {
      const subscription = answer.subscribe({ next, error });
      unsubscribe = () => subscription.unsubscribe();
      // It may have answered before there was anything to unsubscribe from.
      if (!live) unsubscribe();
    } else {
      answer.then(next, error);
    }
  }

  /** Forgets what `loadChildren` brought for `key`, or for every node. */
  forget(key?: unknown): void {
    this.cancel(key);
    const loaded = new Map(this.loaded());
    if (key === undefined) loaded.clear();
    else loaded.delete(gogTreeKey(key));
    this.loaded.set(loaded);
  }

  /** Drops the requests on their way: for `key`, or all of them. */
  cancel(key?: unknown): void {
    for (const [pending, cancel] of [...this.cancels]) {
      if (key === undefined || pending === gogTreeKey(key)) cancel();
    }
  }
}

/**
 * What a component with a `gog-tree` inside it hands down to that tree. Given in `viewProviders`, so
 * a tree the consumer projects does not see it.
 */
export interface GogTreeHost<TNode = unknown> {
  /** Outlives the tree, which is gone while a panel is closed. */
  readonly data: GogTreeData<TNode>;
  /** The id of the `role="tree"` element, for `aria-controls`. */
  readonly treeId: string;
  /** The `gogTreeNode` template the consumer gave the outer component. */
  readonly nodeTemplate: Signal<TemplateRef<unknown> | undefined>;
  /** In `'multiple'` mode a plain click adds and removes, as in a dropdown. */
  readonly clickToggles: boolean;
}

export const GOG_TREE_HOST = new InjectionToken<GogTreeHost>('GOG_TREE_HOST');
