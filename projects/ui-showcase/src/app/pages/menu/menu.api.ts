import { GogMenuItemDirective, GogMenuTriggerDirective, GogMenuComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const MENU_API: readonly DocApi[] = [
  {
    type: GogMenuComponent,
    inputs: [
      { name: 'direction', type: 'GogDropdownDirection', default: "'auto'" },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [{ name: 'gogClosed', payload: 'void' }],
  },
  {
    type: GogMenuTriggerDirective,
    inputs: [{ name: 'gogMenuTrigger', type: 'GogMenuComponent (required)', default: '—' }],
    outputs: [],
  },
  {
    type: GogMenuItemDirective,
    inputs: [
      {
        name: 'ripple',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.ripple.enabled',
      },
    ],
    outputs: [],
  },
];
