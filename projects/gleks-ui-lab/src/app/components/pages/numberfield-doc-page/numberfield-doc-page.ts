import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { NUMBERFIELD_EXAMPLES } from '../../../examples/numberfield/sources.generated';
import { NumberfieldOverviewExample } from '../../../examples/numberfield/numberfield-overview/example';
import { NumberfieldLocalesExample } from '../../../examples/numberfield/numberfield-locales/example';
import { NumberfieldAffixesExample } from '../../../examples/numberfield/numberfield-affixes/example';
import { NumberfieldSteppingExample } from '../../../examples/numberfield/numberfield-stepping/example';
import { NumberfieldSizesExample } from '../../../examples/numberfield/numberfield-sizes/example';
import { NumberfieldStatesExample } from '../../../examples/numberfield/numberfield-states/example';
import { NumberfieldFormsExample } from '../../../examples/numberfield/numberfield-forms/example';

const NUMBERFIELD_INPUTS: readonly ApiRow[] = [
  {
    name: 'value',
    type: 'number | null (model)',
    default: 'null',
    description: 'The number, two-way. It follows each key, unrounded and unbounded.',
  },
  {
    name: 'locale',
    type: 'string | undefined',
    default: 'LOCALE_ID',
    description: "Unset, GOG_CONFIG.number.locale, then Angular's LOCALE_ID.",
  },
  {
    name: 'currency',
    type: 'string | undefined',
    default: 'undefined',
    description: "An ISO code, 'EUR'.",
  },
  {
    name: 'fractionDigits',
    type: 'number | { min?, max? } | undefined',
    default: 'undefined',
    description: "Unset, the currency's own, or every digit the number has.",
  },
  { name: 'grouping', type: 'boolean', default: 'true', description: 'Thousands separators.' },
  {
    name: 'prefix',
    type: 'string',
    default: "''",
    description: 'Spaces included; hidden while edited.',
  },
  {
    name: 'suffix',
    type: 'string',
    default: "''",
    description: 'Spaces included; hidden while edited.',
  },
  {
    name: 'min',
    type: 'number | null',
    default: 'null',
    description: 'Applied on leaving the field.',
  },
  {
    name: 'max',
    type: 'number | null',
    default: 'null',
    description: 'Applied on leaving the field.',
  },
  { name: 'step', type: 'number', default: '1', description: '' },
  {
    name: 'showButtons',
    type: 'boolean',
    default: 'false',
    description: 'The up and down buttons.',
  },
  {
    name: 'incrementLabel',
    type: 'string | undefined',
    default: "'Increment'",
    description: 'Unset, GOG_CONFIG.labels.increment.',
  },
  {
    name: 'decrementLabel',
    type: 'string | undefined',
    default: "'Decrement'",
    description: 'Unset, GOG_CONFIG.labels.decrement.',
  },
  { name: 'placeholder', type: 'string', default: "''", description: '' },
  { name: 'fullWidth', type: 'boolean', default: 'true', description: '' },
  { name: 'iconStart', type: 'string', default: "''", description: 'As on gog-inputfield.' },
  { name: 'iconEnd', type: 'string', default: "''", description: 'As on gog-inputfield.' },
  {
    name: 'clearable',
    type: 'boolean | undefined',
    default: 'false',
    description: 'Unset, GOG_CONFIG.control.clearable.',
  },
  {
    name: 'clearAriaLabel',
    type: 'string | undefined',
    default: "'Clear'",
    description: 'Unset, GOG_CONFIG.labels.clear.',
  },
  {
    name: 'floatLabel',
    type: 'GogFloatLabelVariant | undefined',
    default: "'none'",
    description: 'Unset, GOG_CONFIG.floatLabel.variant.',
  },
  {
    name: 'floatLabelShowPlaceholder',
    type: 'boolean | undefined',
    default: 'false',
    description: 'Unset, GOG_CONFIG.floatLabel.showPlaceholder.',
  },
  {
    name: 'label',
    type: 'string',
    default: "''",
    description: 'The visible label, tied to the field.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names a field with no visible label.',
  },
  { name: 'name', type: 'string', default: "''", description: 'The native name.' },
  {
    name: 'inputId',
    type: 'string',
    default: "''",
    description: "The input's id; generated when unset.",
  },
  { name: 'disabled', type: 'boolean', default: 'false', description: '' },
  { name: 'readonly', type: 'boolean', default: 'false', description: '' },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'md'",
    description: 'Unset, GOG_CONFIG.control.size.',
  },
  { name: 'errorMessage', type: 'string', default: "''", description: 'The text under the field.' },
  {
    name: 'errorDisplay',
    type: 'GogErrorDisplay | undefined',
    default: "'manual'",
    description: 'Unset, GOG_CONFIG.control.errorDisplay.',
  },
];

const NUMBERFIELD_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogInputAddonStart',
    type: '—',
    description: "Markup before the number, in the field's box.",
  },
  { name: 'gogInputAddonEnd', type: '—', description: 'Markup after it.' },
];

@Component({
  selector: 'app-numberfield-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './numberfield-doc-page.html',
  styleUrl: './numberfield-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldDocPage {
  protected readonly numberfieldInputs = NUMBERFIELD_INPUTS;
  protected readonly numberfieldSlots = NUMBERFIELD_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'input-field')?.tokens ?? [];

  protected readonly sources = NUMBERFIELD_EXAMPLES;
  protected readonly examples = {
    overview: NumberfieldOverviewExample,
    locales: NumberfieldLocalesExample,
    affixes: NumberfieldAffixesExample,
    stepping: NumberfieldSteppingExample,
    sizes: NumberfieldSizesExample,
    states: NumberfieldStatesExample,
    forms: NumberfieldFormsExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogNumberfieldComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogNumberfieldComponent],\n})\n```";
}
