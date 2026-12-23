import { GogDescriptionComponent, GogDescriptionsComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const DESCRIPTIONS_API: readonly DocApi[] = [
  {
    type: GogDescriptionsComponent,
    inputs: [
      { name: 'columns', type: 'number', default: '1' },
      {
        name: 'labelPosition',
        type: "GogDescriptionsLabelPosition ('beside' | 'above')",
        default: "'beside'",
      },
      { name: 'dividers', type: 'boolean', default: 'false' },
      { name: 'loading', type: 'boolean', default: 'false' },
      { name: 'emptyText', type: 'string', default: "'' (a dash)" },
      { name: 'size', type: 'GogSize', default: "'md'" },
      { name: 'ariaLabel', type: 'string', default: "''" },
    ],
    outputs: [],
  },
  {
    type: GogDescriptionComponent,
    inputs: [
      { name: 'label', type: 'string', default: 'required' },
      { name: 'value', type: 'string | number | null | undefined', default: 'not bound' },
      { name: 'wide', type: 'boolean', default: 'false' },
    ],
    outputs: [],
  },
];
