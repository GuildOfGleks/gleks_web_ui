import { GogOtpComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const OTP_API: readonly DocApi[] = [
  {
    type: GogOtpComponent,
    inputs: [
      { name: 'value', type: 'string (model)', default: "''" },
      { name: 'length', type: 'number', default: '6' },
      { name: 'type', type: 'GogOtpType', default: "'numeric'" },
      { name: 'groupSize', type: 'number', default: '0' },
      { name: 'cellShape', type: 'GogOtpCellShape', default: "'rectangle'" },
      { name: 'masked', type: 'boolean', default: 'false' },
      { name: 'autocomplete', type: 'string', default: "'one-time-code'" },
      { name: 'label', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
      { name: 'name', type: 'string', default: "''" },
      { name: 'inputId', type: 'string', default: "'' → generated" },
      { name: 'disabled', type: 'boolean', default: 'false' },
      { name: 'readonly', type: 'boolean', default: 'false' },
      {
        name: 'size',
        type: 'GogSize | undefined',
        default: "'md'",
        config: 'GOG_CONFIG.control.size',
      },
      { name: 'errorMessage', type: 'string', default: "''" },
      {
        name: 'errorDisplay',
        type: 'GogErrorDisplay | undefined',
        default: "'manual'",
        config: 'GOG_CONFIG.control.errorDisplay',
      },
    ],
    outputs: [
      { name: 'valueChange', payload: 'string' },
      { name: 'gogComplete', payload: 'string' },
    ],
  },
];
