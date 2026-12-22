import { GogPicklistComponent, GogPicklistOptionDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const PICKLIST_API: readonly DocApi[] = [
  {
    type: GogPicklistComponent,
    inputs: [
      { name: 'options', type: 'readonly TOption[]', default: '[]' },
      { name: 'optionLabel', type: 'GogOptionAccessor<TOption, string>', default: "'name'" },
      {
        name: 'optionValue',
        type: 'GogOptionAccessor<TOption, unknown> | null',
        default: "'id'",
      },
      { name: 'dataKey', type: 'string', default: "''" },
      {
        name: 'optionDisabled',
        type: 'GogOptionAccessor<TOption, boolean>',
        default: "'disabled'",
      },
      { name: 'value', type: 'TValue[] (model)', default: '[]' },
      { name: 'label', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
      {
        name: 'sourceLabel',
        type: 'string | undefined',
        default: "'Available'",
        config: 'GOG_CONFIG.labels.picklistSource',
      },
      {
        name: 'targetLabel',
        type: 'string | undefined',
        default: "'Selected'",
        config: 'GOG_CONFIG.labels.picklistTarget',
      },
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
        type: '((option: TOption, query: string) => boolean) | null',
        default: 'null',
      },
      { name: 'reorder', type: 'boolean', default: 'false' },
      { name: 'height', type: 'string', default: "'' → --gog-picklist-height" },
      { name: 'disabled', type: 'boolean', default: 'false' },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
      { name: 'errorMessage', type: 'string', default: "''" },
      {
        name: 'errorDisplay',
        type: 'GogErrorDisplay | undefined',
        default: "'manual'",
        config: 'GOG_CONFIG.control.errorDisplay',
      },
    ],
    outputs: [{ name: 'valueChange', payload: 'TValue[]' }],
  },
  {
    type: GogPicklistOptionDirective,
    inputs: [
      {
        name: 'gogPicklistOptionTypeOf',
        type: 'readonly TOption[] | undefined',
        default: 'undefined',
      },
    ],
    outputs: [],
  },
];
