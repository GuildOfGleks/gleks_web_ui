import { GogCheckboxComponent, GogCheckboxIconDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const CHECKBOX_API: readonly DocApi[] = [
  {
    type: GogCheckboxComponent,
    inputs: [
      { name: 'label', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
      { name: 'checked', type: 'boolean (model)', default: 'false' },
      { name: 'indeterminate', type: 'boolean', default: 'false' },
      { name: 'disabled', type: 'boolean', default: 'false' },
      { name: 'fullWidth', type: 'boolean', default: 'false' },
      {
        name: 'value',
        type: 'unknown',
        default: 'unset — binary; set, a member of an array group',
      },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
    ],
    outputs: [{ name: 'checkedChange', payload: 'boolean' }],
  },
  { type: GogCheckboxIconDirective, inputs: [], outputs: [] },
];
