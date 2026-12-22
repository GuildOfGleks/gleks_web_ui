import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { TREE_SELECT_EXAMPLES } from '../../../examples/tree-select/sources.generated';
import { TreeSelectOverviewExample } from '../../../examples/tree-select/tree-select-overview/example';
import { TreeSelectModesExample } from '../../../examples/tree-select/tree-select-modes/example';
import { TreeSelectLazyExample } from '../../../examples/tree-select/tree-select-lazy/example';
import { TreeSelectCustomExample } from '../../../examples/tree-select/tree-select-custom/example';
import { TreeSelectSizesExample } from '../../../examples/tree-select/tree-select-sizes/example';
import { TreeSelectStatesExample } from '../../../examples/tree-select/tree-select-states/example';

const TREE_SELECT_INPUTS_0: readonly ApiRow[] = [
  {
    name: 'selectionMode',
    type: "'single' | 'multiple' | 'checkbox'",
    default: "'single'",
    description: 'single closes the panel on a choice; the others keep it open.',
  },
  {
    name: 'value',
    type: 'TValue (model)',
    default: 'null',
    description: 'single: a key or null. Otherwise an array of keys, [] when cleared.',
  },
  {
    name: 'missingLabel',
    type: '((key: unknown) => string) | null',
    default: 'null',
    description: 'Names a chosen key that has no node; unset, the key itself.',
  },
];

const TREE_SELECT_INPUTS_1: readonly ApiRow[] = [
  { name: 'nodes', type: 'readonly TNode[]', default: '[]', description: '' },
  { name: 'nodeLabel', type: 'accessor', default: "'name'", description: '' },
  { name: 'nodeKey', type: 'accessor', default: "'id'", description: 'What value holds.' },
  { name: 'nodeChildren', type: 'accessor', default: "'children'", description: '' },
  { name: 'nodeDisabled', type: 'accessor', default: "'disabled'", description: '' },
  { name: 'nodeIcon', type: 'accessor | null', default: 'null', description: '' },
  { name: 'nodeLeaf', type: 'accessor', default: "'leaf'", description: '' },
  {
    name: 'loadChildren',
    type: '((node) => Promise | Observable) | null',
    default: 'null',
    description: '',
  },
  { name: 'leavesOnly', type: 'boolean', default: 'false', description: '' },
  { name: 'expanded', type: 'readonly TKey[] (model)', default: '[]', description: '' },
  {
    name: 'filter',
    type: 'boolean | undefined',
    default: 'false',
    description: 'Unset, GOG_CONFIG.dropdown.filter.',
  },
  {
    name: 'filterMatch',
    type: '((node, query) => boolean) | null',
    default: 'null',
    description: '',
  },
  { name: 'filterPlaceholder', type: 'string', default: "'Search...'", description: '' },
  { name: 'filterEmptyMessage', type: 'string', default: "'No matches'", description: '' },
];

const TREE_SELECT_INPUTS_2: readonly ApiRow[] = [
  { name: 'label', type: 'string', default: "''", description: '' },
  { name: 'ariaLabel', type: 'string', default: "''", description: '' },
  { name: 'placeholder', type: 'string', default: "'Select...'", description: '' },
  {
    name: 'clearable',
    type: 'boolean | undefined',
    default: 'false',
    description: 'Unset, GOG_CONFIG.control.clearable.',
  },
  {
    name: 'clearAriaLabel',
    type: 'string | undefined',
    default: "'Clear selection'",
    description: '',
  },
  { name: 'errorMessage', type: 'string', default: "''", description: '' },
  {
    name: 'errorDisplay',
    type: 'GogErrorDisplay | undefined',
    default: "'manual'",
    description: '',
  },
  { name: 'size', type: 'GogSize | undefined', default: "'md'", description: '' },
  { name: 'disabled', type: 'boolean', default: 'false', description: '' },
  { name: 'fullWidth', type: 'boolean', default: 'true', description: '' },
  {
    name: 'minWidth',
    type: 'string | null',
    default: 'null',
    description: 'With [fullWidth]="false" only.',
  },
  { name: 'appendToBody', type: 'boolean | undefined', default: 'false', description: '' },
  {
    name: 'dropdownDirection',
    type: "'auto' | 'up' | 'down' | undefined",
    default: "'auto'",
    description: '',
  },
  {
    name: 'dropdownWidth',
    type: 'string | null',
    default: 'null',
    description: 'With appendToBody.',
  },
  {
    name: 'dropdownMaxHeight',
    type: 'string | null',
    default: 'null',
    description: 'With appendToBody.',
  },
  {
    name: 'dropdownZIndex',
    type: 'number | null',
    default: 'null',
    description: 'With appendToBody.',
  },
  {
    name: 'floatLabel',
    type: 'GogFloatLabelVariant | undefined',
    default: "'none'",
    description: '',
  },
  {
    name: 'floatLabelShowPlaceholder',
    type: 'boolean | undefined',
    default: 'false',
    description: '',
  },
];

const TREE_SELECT_OUTPUTS: readonly ApiRow[] = [
  { name: 'gogOpened', type: 'void', description: 'The panel opened, whatever opened it.' },
  { name: 'gogClosed', type: 'void', description: 'The panel closed.' },
  {
    name: 'gogLoadError',
    type: '{ node, error }',
    description: 'The children of a node did not come.',
  },
];

const TREE_SELECT_SLOTS: readonly ApiRow[] = [
  { name: 'gogTreeNode', type: 'as on gog-tree', description: 'The row.' },
  { name: 'gogDropdownChevron', type: 'open: boolean', description: 'The arrow of the field.' },
];

const TREE_SELECT_METHODS: readonly ApiRow[] = [
  { name: 'focus(options?)', description: 'Moves the focus to the field.' },
  { name: 'openPanel() / closePanel()', description: 'Open and close the panel.' },
  { name: 'resetFilter()', description: 'Empties the search box.' },
  { name: 'reload(key?)', description: 'Forgets what loadChildren brought.' },
];

@Component({
  selector: 'app-tree-select-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './tree-select-doc-page.html',
  styleUrl: './tree-select-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeSelectDocPage {
  protected readonly treeSelectInputs0 = TREE_SELECT_INPUTS_0;
  protected readonly treeSelectInputs1 = TREE_SELECT_INPUTS_1;
  protected readonly treeSelectInputs2 = TREE_SELECT_INPUTS_2;
  protected readonly treeSelectOutputs = TREE_SELECT_OUTPUTS;
  protected readonly treeSelectSlots = TREE_SELECT_SLOTS;
  protected readonly treeSelectMethods = TREE_SELECT_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'tree-select')?.tokens ?? [];

  protected readonly sources = TREE_SELECT_EXAMPLES;
  protected readonly examples = {
    overview: TreeSelectOverviewExample,
    modes: TreeSelectModesExample,
    lazy: TreeSelectLazyExample,
    custom: TreeSelectCustomExample,
    sizes: TreeSelectSizesExample,
    states: TreeSelectStatesExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogTreeSelectComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogTreeSelectComponent],\n})\n```";
}
