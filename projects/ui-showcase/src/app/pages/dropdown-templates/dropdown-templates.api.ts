import {
  GogDropdownChevronDirective,
  GogDropdownFilterEndDirective,
  GogDropdownOptionDirective,
  GogDropdownValueDirective,
} from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

/**
 * Each directive holds a `TemplateRef` for the host component to render. The `TypeOf` inputs only
 * type the template's context and are never read at runtime.
 */
export const DROPDOWN_TEMPLATES_API: readonly DocApi[] = [
  {
    type: GogDropdownOptionDirective,
    inputs: [
      {
        name: 'gogDropdownOptionTypeOf',
        type: 'readonly TOption[] | undefined',
        default: 'undefined',
      },
    ],
    outputs: [],
  },
  {
    type: GogDropdownValueDirective,
    inputs: [
      {
        name: 'gogDropdownValueTypeOf',
        type: 'readonly TOption[] | undefined',
        default: 'undefined',
      },
    ],
    outputs: [],
  },
  { type: GogDropdownChevronDirective, inputs: [], outputs: [] },
  { type: GogDropdownFilterEndDirective, inputs: [], outputs: [] },
];
