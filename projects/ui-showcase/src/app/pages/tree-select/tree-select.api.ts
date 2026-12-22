import { GogTreeSelectComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const TREE_SELECT_API: readonly DocApi[] = [
  {
    type: GogTreeSelectComponent,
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
      { name: 'selectionMode', type: "'single' | 'multiple' | 'checkbox'", default: "'single'" },
      { name: 'leavesOnly', type: 'boolean', default: 'false' },
      { name: 'value', type: 'TValue (model)', default: 'null' },
      { name: 'expanded', type: 'readonly (string | number)[] (model)', default: '[]' },
      { name: 'missingLabel', type: '((key: unknown) => string) | null', default: 'null' },
      {
        name: 'filter',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.dropdown.filter',
      },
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
      { name: 'label', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
      { name: 'placeholder', type: 'string', default: "'Select...'" },
      {
        name: 'clearable',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.control.clearable',
      },
      {
        name: 'clearAriaLabel',
        type: 'string | undefined',
        default: "'Clear selection'",
        config: 'GOG_CONFIG.labels.clearSelection',
      },
      { name: 'errorMessage', type: 'string', default: "''" },
      {
        name: 'errorDisplay',
        type: 'GogErrorDisplay | undefined',
        default: "'manual'",
        config: 'GOG_CONFIG.control.errorDisplay',
      },
      { name: 'disabled', type: 'boolean', default: 'false' },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
      { name: 'fullWidth', type: 'boolean', default: 'true' },
      { name: 'minWidth', type: 'string | null', default: 'null' },
      {
        name: 'floatLabel',
        type: 'GogFloatLabelVariant | undefined',
        default: "'none'",
        config: 'GOG_CONFIG.floatLabel.variant',
      },
      {
        name: 'floatLabelShowPlaceholder',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.floatLabel.showPlaceholder',
      },
      {
        name: 'dropdownDirection',
        type: 'GogDropdownDirection | undefined',
        default: "'auto'",
        config: 'GOG_CONFIG.dropdown.direction',
      },
      { name: 'dropdownWidth', type: 'string | null', default: 'null' },
      { name: 'dropdownMaxHeight', type: 'string | null', default: 'null' },
      { name: 'dropdownZIndex', type: 'number | null', default: 'null' },
      {
        name: 'appendToBody',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.dropdown.appendToBody',
      },
    ],
    outputs: [
      { name: 'valueChange', payload: 'TValue' },
      { name: 'gogOpened', payload: 'void' },
      { name: 'gogClosed', payload: 'void' },
      { name: 'expandedChange', payload: 'readonly (string | number)[]' },
      { name: 'gogLoadError', payload: '{ node: TNode; error: unknown }' },
    ],
  },
];
