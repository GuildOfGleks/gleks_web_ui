import { GogNumberfieldComponent } from '@guildofgleks/ui';

import type { DocApi } from '../../doc/doc-api';

export const NUMBERFIELD_API: readonly DocApi[] = [
  {
    type: GogNumberfieldComponent,
    inputs: [
      { name: 'value', type: 'number | null (model)', default: 'null' },
      {
        name: 'locale',
        type: 'string | undefined',
        default: 'LOCALE_ID',
        config: 'GOG_CONFIG.number.locale',
      },
      { name: 'currency', type: 'string | undefined', default: 'undefined' },
      {
        name: 'fractionDigits',
        type: 'GogFractionDigits | undefined',
        default: "undefined — the currency's own, or all there are",
      },
      { name: 'grouping', type: 'boolean', default: 'true' },
      { name: 'prefix', type: 'string', default: "''" },
      { name: 'suffix', type: 'string', default: "''" },
      { name: 'min', type: 'number | null', default: 'null' },
      { name: 'max', type: 'number | null', default: 'null' },
      { name: 'step', type: 'number', default: '1' },
      { name: 'showButtons', type: 'boolean', default: 'false' },
      {
        name: 'incrementLabel',
        type: 'string | undefined',
        default: "'Increment'",
        config: 'GOG_CONFIG.labels.increment',
      },
      {
        name: 'decrementLabel',
        type: 'string | undefined',
        default: "'Decrement'",
        config: 'GOG_CONFIG.labels.decrement',
      },
      { name: 'label', type: 'string', default: "''" },
      { name: 'ariaLabel', type: 'string', default: "''" },
      { name: 'placeholder', type: 'string', default: "''" },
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
      { name: 'fullWidth', type: 'boolean', default: 'true' },
      { name: 'iconStart', type: "GogIconName | ''", default: "''" },
      { name: 'iconEnd', type: "GogIconName | ''", default: "''" },
      {
        name: 'clearable',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.control.clearable',
      },
      {
        name: 'clearAriaLabel',
        type: 'string | undefined',
        default: "'Clear'",
        config: 'GOG_CONFIG.labels.clear',
      },
      {
        name: 'floatLabel',
        type: 'GogFloatLabelVariant | undefined',
        default: "'none'",
        config: 'GOG_CONFIG.floatLabel.variant',
      },
      {
        name: 'floatLabelShowPlaceholder',
        type: 'boolean | undefined',
        default: 'false',
        config: 'GOG_CONFIG.floatLabel.showPlaceholder',
      },
      { name: 'errorMessage', type: 'string', default: "''" },
      {
        name: 'errorDisplay',
        type: 'GogErrorDisplay | undefined',
        default: "'manual'",
        config: 'GOG_CONFIG.control.errorDisplay',
      },
    ],
    outputs: [{ name: 'valueChange', payload: 'number | null' }],
  },
];
