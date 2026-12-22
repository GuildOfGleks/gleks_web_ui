import { GogCarouselComponent, GogCarouselItemDirective } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const CAROUSEL_API: readonly DocApi[] = [
  {
    type: GogCarouselComponent,
    inputs: [
      { name: 'items', type: 'readonly T[]', default: '[]' },
      { name: 'activeIndex', type: 'number (model)', default: '0' },
      { name: 'itemsPerView', type: 'number', default: '1' },
      { name: 'loop', type: 'boolean', default: 'false' },
      { name: 'autoplayInterval', type: 'number', default: '0 (never)' },
      { name: 'clickable', type: 'boolean', default: 'false' },
      { name: 'showArrows', type: 'boolean', default: 'true' },
      { name: 'indicator', type: 'GogCarouselIndicator', default: "'dots'" },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [
      { name: 'activeIndexChange', payload: 'number' },
      { name: 'gogItemClick', payload: 'GogCarouselItemClick<T>' },
    ],
  },
  {
    type: GogCarouselItemDirective,
    inputs: [
      { name: 'gogCarouselItemTypeOf', type: 'readonly T[] | undefined', default: 'undefined' },
    ],
    outputs: [],
  },
];
