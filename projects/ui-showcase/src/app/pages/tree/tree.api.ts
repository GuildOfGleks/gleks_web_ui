import { GogTreeComponent, GogTreeNodeDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const TREE_API: readonly DocApi[] = [
  {
    type: GogTreeComponent,
    inputs: [
      { name: 'nodes', type: 'readonly TNode[]', default: '[]' },
      { name: 'nodeLabel', type: 'GogOptionAccessor<TNode, string>', default: "'name'" },
      { name: 'nodeKey', type: 'GogOptionAccessor<TNode, unknown>', default: "'id'" },
      {
        name: 'nodeChildren',
        type: 'GogOptionAccessor<TNode, readonly TNode[] | null | undefined>',
        default: "'children'",
      },
      { name: 'nodeDisabled', type: 'GogOptionAccessor<TNode, boolean>', default: "'disabled'" },
      {
        name: 'nodeIcon',
        type: 'GogOptionAccessor<TNode, GogIconName | undefined> | null',
        default: 'null',
      },
      { name: 'nodeLeaf', type: 'GogOptionAccessor<TNode, boolean>', default: "'leaf'" },
      {
        name: 'loadChildren',
        type: '((node: TNode) => GogTreeChildren<TNode>) | null',
        default: 'null',
      },
      { name: 'selectionMode', type: 'GogTreeSelectionMode', default: "'none'" },
      { name: 'leavesOnly', type: 'boolean', default: 'false' },
      { name: 'selection', type: 'readonly TKey[] (model)', default: '[]' },
      { name: 'expanded', type: 'readonly TKey[] (model)', default: '[]' },
      { name: 'guides', type: 'boolean', default: 'false' },
      { name: 'filter', type: 'boolean', default: 'false' },
      {
        name: 'filterPlaceholder',
        type: 'string | undefined',
        default: "'Search...'",
        config: 'GOG_CONFIG.labels.filterPlaceholder',
      },
      {
        name: 'filterEmptyMessage',
        type: 'string | undefined',
        default: "'No matches'",
        config: 'GOG_CONFIG.labels.filterEmpty',
      },
      {
        name: 'filterMatch',
        type: '((node: TNode, query: string) => boolean) | null',
        default: 'null',
      },
      { name: 'ariaLabel', type: 'string', default: "''" },
      { name: 'maxHeight', type: 'string', default: "''" },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
    ],
    outputs: [
      { name: 'selectionChange', payload: 'readonly TKey[]' },
      { name: 'expandedChange', payload: 'readonly TKey[]' },
      { name: 'gogNodeClick', payload: 'TNode' },
      { name: 'gogLoadError', payload: '{ node: TNode; error: unknown }' },
    ],
  },
  {
    type: GogTreeNodeDirective,
    inputs: [
      { name: 'gogTreeNodeTypeOf', type: 'readonly TNode[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
];
