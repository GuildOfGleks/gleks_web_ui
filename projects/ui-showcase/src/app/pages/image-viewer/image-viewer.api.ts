import { GogImageViewerComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const IMAGE_VIEWER_API: readonly DocApi[] = [
  {
    type: GogImageViewerComponent,
    inputs: [
      { name: 'images', type: 'readonly GogImage[]', default: '[]' },
      { name: 'open', type: 'boolean (model)', default: 'false' },
      { name: 'activeIndex', type: 'number (model)', default: '0' },
      { name: 'loop', type: 'boolean', default: 'false' },
      { name: 'showThumbnails', type: 'boolean', default: 'false' },
      {
        name: 'ariaLabel',
        type: 'string',
        default: "'Image viewer'",
        config: 'GOG_CONFIG.labels.imageViewer',
      },
    ],
    outputs: [
      { name: 'openChange', payload: 'boolean' },
      { name: 'activeIndexChange', payload: 'number' },
    ],
  },
];
