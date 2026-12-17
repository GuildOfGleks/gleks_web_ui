import { GogNavGroupComponent, GogNavItemDirective, GogNavMenuComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const NAV_MENU_API: readonly DocApi[] = [
  {
    type: GogNavMenuComponent,
    inputs: [{ name: 'ariaLabel', type: 'string', default: "''" }],
    outputs: [],
  },
  {
    type: GogNavGroupComponent,
    inputs: [
      { name: 'label', type: 'string (required)', default: '—' },
      { name: 'icon', type: 'GogIconName | undefined', default: 'undefined' },
      { name: 'open', type: 'boolean (model)', default: 'false' },
    ],
    outputs: [{ name: 'openChange', payload: 'boolean' }],
  },
  {
    type: GogNavItemDirective,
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
