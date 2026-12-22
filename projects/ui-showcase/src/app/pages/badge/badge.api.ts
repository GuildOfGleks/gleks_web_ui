import { GogBadgeComponent, GogBadgeDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const BADGE_API: readonly DocApi[] = [
  {
    type: GogBadgeComponent,
    inputs: [
      { name: 'value', type: 'string | number | null | undefined', default: 'null' },
      { name: 'variant', type: 'GogBadgeVariant', default: "'danger'" },
      { name: 'size', type: 'GogSize', default: "'md'" },
      { name: 'max', type: 'number', default: '99' },
      { name: 'dot', type: 'boolean', default: 'false' },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [],
  },
  {
    type: GogBadgeDirective,
    inputs: [
      { name: 'gogBadge', type: 'string | number | null', default: 'null' },
      { name: 'badgeVariant', type: 'GogBadgeVariant', default: "'danger'" },
      { name: 'badgePosition', type: 'GogBadgePosition', default: "'top-end'" },
      { name: 'badgeDot', type: 'boolean', default: 'false' },
      { name: 'badgeMax', type: 'number', default: '99' },
      { name: 'badgeHidden', type: 'boolean', default: 'false' },
      { name: 'badgeAriaLabel', type: 'string', default: "''" },
    ],
    outputs: [],
  },
];
