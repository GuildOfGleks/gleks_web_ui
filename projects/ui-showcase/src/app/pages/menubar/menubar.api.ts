import { GogMenubarComponent, GogMenubarItemDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const MENUBAR_API: readonly DocApi[] = [
  {
    type: GogMenubarComponent,
    inputs: [{ name: 'ariaLabel', type: 'string', default: "''" }],
    outputs: [],
  },
  {
    type: GogMenubarItemDirective,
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
