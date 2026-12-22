import { GogSplitterComponent, GogSplitterPaneComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const SPLITTER_API: readonly DocApi[] = [
  {
    type: GogSplitterComponent,
    inputs: [
      { name: 'orientation', type: 'GogOrientation', default: "'horizontal'" },
      { name: 'sizes', type: 'readonly number[] (model)', default: '[]' },
    ],
    outputs: [{ name: 'sizesChange', payload: 'readonly number[]' }],
  },
  {
    type: GogSplitterPaneComponent,
    inputs: [
      { name: 'minSize', type: 'string', default: "''" },
      { name: 'maxSize', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [],
  },
];
