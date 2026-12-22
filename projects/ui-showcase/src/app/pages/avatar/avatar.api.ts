import { GogAvatarComponent, GogAvatarGroupComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const AVATAR_API: readonly DocApi[] = [
  {
    type: GogAvatarComponent,
    inputs: [
      { name: 'src', type: 'string | null', default: 'null' },
      { name: 'name', type: 'string', default: "''" },
      { name: 'initials', type: 'string | undefined', default: 'undefined (from name)' },
      { name: 'iconName', type: 'GogIconName', default: "'user'" },
      { name: 'size', type: 'GogSize', default: "'md'" },
      { name: 'shape', type: 'GogAvatarShape', default: "'circle'" },
      { name: 'decorative', type: 'boolean', default: 'false' },
    ],
    outputs: [],
  },
  {
    type: GogAvatarGroupComponent,
    inputs: [
      { name: 'max', type: 'number | null', default: 'null (draw every avatar)' },
      { name: 'size', type: 'GogSize', default: "'md'" },
      { name: 'ariaLabel', type: 'string | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
];
