import { GogDrawerComponent, GogDrawerFooterDirective } from '@guildofgleks/ui/drawer';

import type { DocApi } from '../../doc/doc-api';

export const DRAWER_API: readonly DocApi[] = [
  {
    type: GogDrawerComponent,
    inputs: [
      { name: 'open', type: 'boolean (model)', default: 'false' },
      { name: 'side', type: "'start' | 'end' | 'top' | 'bottom'", default: "'end'" },
      { name: 'title', type: 'string | undefined', default: 'undefined' },
      {
        name: 'ariaLabelledBy',
        type: 'string | undefined',
        default: 'undefined — wins over title',
      },
      { name: 'width', type: 'string | undefined', default: 'undefined — --gog-drawer-width' },
      { name: 'height', type: 'string | undefined', default: 'undefined — --gog-drawer-height' },
      { name: 'modal', type: 'boolean', default: 'true' },
      { name: 'closable', type: 'boolean', default: 'true' },
      { name: 'closeOnEscape', type: 'boolean | undefined', default: 'undefined — as closable' },
      { name: 'closeOnBackdrop', type: 'boolean | undefined', default: 'undefined — as closable' },
      { name: 'closeIconName', type: 'GogIconName | undefined', default: "undefined — 'close'" },
      {
        name: 'closeAriaLabel',
        type: 'string | undefined',
        default: "GOG_CONFIG.labels.closeDialog, then 'Close dialog'",
      },
    ],
    outputs: [{ name: 'openChange', payload: 'boolean' }],
  },
  { type: GogDrawerFooterDirective, inputs: [], outputs: [] },
];
