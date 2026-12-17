import { GogSplitButtonComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const SPLIT_BUTTON_API: readonly DocApi[] = [
  {
    type: GogSplitButtonComponent,
    inputs: [
      { name: 'menu', type: 'GogMenuComponent (required)', default: '—' },
      { name: 'variant', type: 'GogVariant', default: "'primary'" },
      { name: 'severity', type: 'GogSeverity', default: "'accent'" },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
      { name: 'disabled', type: 'boolean', default: 'false' },
      { name: 'loading', type: 'boolean', default: 'false' },
      { name: 'fullWidth', type: 'boolean', default: 'false' },
      { name: 'joined', type: 'boolean', default: 'false' },
      { name: 'type', type: "'button' | 'submit' | 'reset'", default: "'button'" },
      { name: 'ariaLabel', type: 'string | null', default: 'null' },
      {
        name: 'menuLabel',
        type: 'string | undefined',
        default: "'More options'",
        config: 'GOG_CONFIG.labels.splitButtonMenu',
      },
    ],
    outputs: [{ name: 'gogClick', payload: 'MouseEvent' }],
  },
];
