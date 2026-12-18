import { GogVideoPlayerComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const VIDEO_PLAYER_API: readonly DocApi[] = [
  {
    type: GogVideoPlayerComponent,
    inputs: [
      { name: 'src', type: 'string | undefined', default: 'undefined' },
      { name: 'qualities', type: 'readonly GogVideoQuality[]', default: '[]' },
      { name: 'quality', type: 'string | undefined (model)', default: 'undefined (the first)' },
      { name: 'poster', type: 'string | undefined', default: 'undefined' },
      { name: 'ariaLabel', type: 'string', default: "''" },
      {
        name: 'playbackRates',
        type: 'readonly number[]',
        default: '[0.5, 0.75, 1, 1.25, 1.5, 2]',
      },
      { name: 'preload', type: "'none' | 'metadata' | 'auto'", default: "'metadata'" },
      { name: 'loop', type: 'boolean', default: 'false' },
      { name: 'muted', type: 'boolean', default: 'false' },
      { name: 'autoplay', type: 'boolean', default: 'false' },
      {
        name: 'crossorigin',
        type: "'anonymous' | 'use-credentials' | undefined",
        default: 'undefined',
      },
    ],
    outputs: [
      { name: 'qualityChange', payload: 'string | undefined' },
      { name: 'gogPlay', payload: 'void' },
      { name: 'gogPause', payload: 'void' },
      { name: 'gogEnded', payload: 'void' },
    ],
  },
];
