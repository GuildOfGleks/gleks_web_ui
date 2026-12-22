import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { OTP_EXAMPLES } from '../../../examples/otp/sources.generated';
import { OtpOverviewExample } from '../../../examples/otp/otp-overview/example';
import { OtpFormatsExample } from '../../../examples/otp/otp-formats/example';
import { OtpShapesExample } from '../../../examples/otp/otp-shapes/example';
import { OtpSizesExample } from '../../../examples/otp/otp-sizes/example';
import { OtpStatesExample } from '../../../examples/otp/otp-states/example';
import { OtpFormsExample } from '../../../examples/otp/otp-forms/example';

const OTP_INPUTS: readonly ApiRow[] = [
  {
    name: 'value',
    type: 'string (model)',
    default: "''",
    description: 'The code, two-way. A string: 012345 keeps its zero.',
  },
  { name: 'length', type: 'number', default: '6', description: 'How many characters.' },
  {
    name: 'type',
    type: "'numeric' | 'alphanumeric'",
    default: "'numeric'",
    description: 'What the cells take.',
  },
  {
    name: 'groupSize',
    type: 'number',
    default: '0',
    description: 'A dash after every so many cells; 0 draws none.',
  },
  { name: 'cellShape', type: "'rectangle' | 'square'", default: "'rectangle'", description: '' },
  {
    name: 'masked',
    type: 'boolean',
    default: 'false',
    description: 'Dots in place of the characters.',
  },
  {
    name: 'autocomplete',
    type: 'string',
    default: "'one-time-code'",
    description: 'The native autocomplete.',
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

const OTP_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogComplete',
    type: 'string',
    description: 'The code, when the reader fills the last cell. Not for a value set from code.',
  },
];

@Component({
  selector: 'app-otp-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './otp-doc-page.html',
  styleUrl: './otp-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpDocPage {
  protected readonly otpInputs = OTP_INPUTS;
  protected readonly otpOutputs = OTP_OUTPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'otp')?.tokens ?? [];

  protected readonly sources = OTP_EXAMPLES;
  protected readonly examples = {
    overview: OtpOverviewExample,
    formats: OtpFormatsExample,
    shapes: OtpShapesExample,
    sizes: OtpSizesExample,
    states: OtpStatesExample,
    forms: OtpFormsExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogOtpComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogOtpComponent],\n})\n```";
}
