import { GogInputGroupComponent, GogInputGroupTextDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const INPUT_GROUP_API: readonly DocApi[] = [
  {
    type: GogInputGroupComponent,
    inputs: [
      { name: 'ariaLabel', type: 'string', default: "''" },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
    ],
    outputs: [],
  },
  { type: GogInputGroupTextDirective, inputs: [], outputs: [] },
];
