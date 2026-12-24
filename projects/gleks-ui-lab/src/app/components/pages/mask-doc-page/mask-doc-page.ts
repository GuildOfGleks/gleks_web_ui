import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { GogScrollComponent } from '@guildofgleks/ui';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { MASK_EXAMPLES } from '../../../examples/mask/sources.generated';
import { MaskOverviewExample } from '../../../examples/mask/mask-overview/example';
import { MaskPatternsExample } from '../../../examples/mask/mask-patterns/example';
import { MaskFormsExample } from '../../../examples/mask/mask-forms/example';
import { MaskLengthExample } from '../../../examples/mask/mask-length/example';
import { MaskTokensExample } from '../../../examples/mask/mask-tokens/example';
import { MaskFormatExample } from '../../../examples/mask/mask-format/example';

const API_INPUTS: readonly ApiRow[] = [
  {
    name: 'gogMask',
    type: 'GogMask | null',
    default: 'required',
    description:
      'A pattern, or an array of them for a value whose length varies. null or an empty string turns the mask off.',
  },
  {
    name: 'gogMaskTokens',
    type: 'GogMaskTokens',
    default: '{}',
    description: 'Extra slot characters, or overrides of 0, a and *.',
  },
  {
    name: 'gogMaskValue',
    type: "'raw' | 'formatted'",
    default: "'raw'",
    description:
      'What the form gets, and how a value written in is read: the slot characters alone, or the text as shown.',
  },
];

const API_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogMaskChange',
    type: 'GogMaskState',
    description:
      'Every conformed value, as { display, raw, complete, slots }: for an input with no form.',
  },
];

const API_FUNCTIONS: readonly ApiRow[] = [
  {
    name: 'formatMask(value, mask, tokens?)',
    description: 'Formats a raw value with no control at all, in a table cell or on the server.',
  },
  {
    name: 'compileMask(mask, tokens?)',
    description:
      'Parses a pattern, or an array of them, into the GogCompiledMask the functions below take.',
  },
  {
    name: 'conformMask(compiled, text, fromRaw?)',
    description:
      'Fits text to a compiled mask and returns { display, raw, complete, slots }. Pass fromRaw for a value without its literals.',
  },
  {
    name: 'gogMaskValidator(compiled, kind)',
    description:
      'The validator the directive adds, for a control of your own. Both arguments are functions: the compiled mask, and raw or formatted.',
  },
  {
    name: 'GOG_MASK_DEFAULT_TOKENS',
    description: 'The built-in slot characters: 0, a and *.',
  },
];

const PATTERN_ROWS: readonly { char: string; accepts: string }[] = [
  { char: '0', accepts: 'A digit.' },
  { char: 'a', accepts: 'A letter, in any script.' },
  { char: '*', accepts: 'A letter or a digit.' },
  { char: '\\x', accepts: 'The literal x. So \\0 is a zero, not a slot.' },
  { char: 'anything else', accepts: 'Itself: a literal, inserted as the user types.' },
];

@Component({
  selector: 'app-mask-doc-page',
  imports: [
    GogScrollComponent,
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './mask-doc-page.html',
  styleUrl: './mask-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly apiFunctions = API_FUNCTIONS;
  protected readonly patternRows = PATTERN_ROWS;

  protected readonly sources = MASK_EXAMPLES;
  protected readonly examples = {
    overview: MaskOverviewExample,
    patterns: MaskPatternsExample,
    forms: MaskFormsExample,
    length: MaskLengthExample,
    tokens: MaskTokensExample,
    format: MaskFormatExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogMaskDirective } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogMaskDirective],',
    '})',
    '```',
  ].join('\n');
}
