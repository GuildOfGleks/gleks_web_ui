import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { TREE_EXAMPLES } from '../../../examples/tree/sources.generated';
import { TreeOverviewExample } from '../../../examples/tree/tree-overview/example';
import { TreeModesExample } from '../../../examples/tree/tree-modes/example';
import { TreeFilterExample } from '../../../examples/tree/tree-filter/example';
import { TreeCustomExample } from '../../../examples/tree/tree-custom/example';
import { TreeLazyExample } from '../../../examples/tree/tree-lazy/example';
import { TreeSizesExample } from '../../../examples/tree/tree-sizes/example';

const TREE_INPUTS: readonly ApiRow[] = [
  {
    name: 'nodes',
    type: 'readonly TNode[]',
    default: '[]',
    description: 'The top level; never changed.',
  },
  {
    name: 'nodeLabel',
    type: 'accessor',
    default: "'name'",
    description: 'A path or a function, like the five below.',
  },
  {
    name: 'nodeKey',
    type: 'accessor',
    default: "'id'",
    description: 'Unique in the whole tree; what selection and expanded hold.',
  },
  { name: 'nodeChildren', type: 'accessor', default: "'children'", description: '' },
  {
    name: 'nodeDisabled',
    type: 'accessor',
    default: "'disabled'",
    description: 'Cannot be chosen, can still be opened.',
  },
  {
    name: 'nodeIcon',
    type: 'accessor | null',
    default: 'null',
    description: 'An icon before the label.',
  },
  {
    name: 'nodeLeaf',
    type: 'accessor',
    default: "'leaf'",
    description: 'With loadChildren: known to have none, so no arrow.',
  },
  {
    name: 'loadChildren',
    type: '((node) => Promise | Observable) | null',
    default: 'null',
    description: 'Children on first opening.',
  },
  {
    name: 'selectionMode',
    type: "'none' | 'single' | 'multiple' | 'checkbox'",
    default: "'none'",
    description: '',
  },
  {
    name: 'leavesOnly',
    type: 'boolean',
    default: 'false',
    description: 'Only nodes without children are in selection.',
  },
  {
    name: 'selection',
    type: 'readonly TKey[] (model)',
    default: '[]',
    description: 'Keys, an array in every mode.',
  },
  {
    name: 'expanded',
    type: 'readonly TKey[] (model)',
    default: '[]',
    description: 'Keys of the open nodes.',
  },
  {
    name: 'guides',
    type: 'boolean',
    default: 'false',
    description: 'Lines from a node to its children.',
  },
  { name: 'filter', type: 'boolean', default: 'false', description: 'A search box over the tree.' },
  {
    name: 'filterMatch',
    type: '((node, query) => boolean) | null',
    default: 'null',
    description: 'Unset, the label contains the query.',
  },
  {
    name: 'filterPlaceholder',
    type: 'string',
    default: "'Search...'",
    description: 'Unset, GOG_CONFIG.labels.filterPlaceholder.',
  },
  {
    name: 'filterEmptyMessage',
    type: 'string',
    default: "'No matches'",
    description: 'Unset, GOG_CONFIG.labels.filterEmpty.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: "The tree's name; give it always.",
  },
  {
    name: 'maxHeight',
    type: 'string',
    default: "''",
    description: 'Any CSS length; past it the tree scrolls.',
  },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'md'",
    description: 'Unset, GOG_CONFIG.control.size.',
  },
];

const TREE_OUTPUTS: readonly ApiRow[] = [
  { name: 'gogNodeClick', type: 'TNode', description: 'A click on a row, or Enter.' },
  {
    name: 'gogLoadError',
    type: '{ node, error }',
    description: 'The children of a node did not come.',
  },
];

const TREE_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogTreeNode',
    type: '$implicit: TNode, label, level, expanded, expandable, selected, partial, disabled',
    description:
      'The row, in place of the icon and the label. Bind gogTreeNodeTypeOf to the same nodes to type it.',
  },
];

const TREE_METHODS: readonly ApiRow[] = [
  { name: 'expandAll()', description: 'Opens every node.' },
  { name: 'collapseAll()', description: 'Closes every node.' },
  { name: 'reload(key?)', description: 'Forgets what loadChildren brought, for one node or all.' },
  {
    name: 'nodeOf(element)',
    description: "The node a row's element belongs to; made for gogContextMenuResolve.",
  },
];

@Component({
  selector: 'app-tree-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './tree-doc-page.html',
  styleUrl: './tree-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeDocPage {
  protected readonly treeInputs = TREE_INPUTS;
  protected readonly treeOutputs = TREE_OUTPUTS;
  protected readonly treeSlots = TREE_SLOTS;
  protected readonly treeMethods = TREE_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'tree')?.tokens ?? [];

  protected readonly sources = TREE_EXAMPLES;
  protected readonly examples = {
    overview: TreeOverviewExample,
    modes: TreeModesExample,
    filter: TreeFilterExample,
    custom: TreeCustomExample,
    lazy: TreeLazyExample,
    sizes: TreeSizesExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogTreeComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogTreeComponent],\n})\n```";
}
