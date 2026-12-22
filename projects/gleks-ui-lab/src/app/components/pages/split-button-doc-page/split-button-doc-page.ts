import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { SPLIT_BUTTON_EXAMPLES } from '../../../examples/split-button/sources.generated';
import { SplitButtonOverviewExample } from '../../../examples/split-button/split-button-overview/example';
import { SplitButtonVariantsExample } from '../../../examples/split-button/split-button-variants/example';
import { SplitButtonSizesExample } from '../../../examples/split-button/split-button-sizes/example';
import { SplitButtonJoinedExample } from '../../../examples/split-button/split-button-joined/example';
import { SplitButtonStatesExample } from '../../../examples/split-button/split-button-states/example';

const SPLIT_BUTTON_INPUTS: readonly ApiRow[] = [
  {
    name: 'menu',
    type: 'GogMenuComponent',
    default: 'required',
    description: 'Opens under the small button and grows towards the main one.',
  },
  { name: 'variant', type: 'GogVariant', default: "'primary'", description: 'As on gog-button.' },
  { name: 'severity', type: 'GogSeverity', default: "'accent'", description: 'As on gog-button.' },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'md'",
    description: 'Unset, GOG_CONFIG.control.size.',
  },
  { name: 'disabled', type: 'boolean', default: 'false', description: 'Both buttons.' },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'A spinner on the main one, and neither answers.',
  },
  { name: 'fullWidth', type: 'boolean', default: 'false', description: '' },
  { name: 'joined', type: 'boolean', default: 'false', description: 'No gap between the two.' },
  {
    name: 'type',
    type: "'button' | 'submit' | 'reset'",
    default: "'button'",
    description: "The main button's.",
  },
  {
    name: 'ariaLabel',
    type: 'string | null',
    default: 'null',
    description: "The main button's name, when its content is not one.",
  },
  {
    name: 'menuLabel',
    type: 'string',
    default: "'More options'",
    description: "The second button's name. Unset, GOG_CONFIG.labels.splitButtonMenu.",
  },
];

const SPLIT_BUTTON_OUTPUTS: readonly ApiRow[] = [
  { name: 'gogClick', type: 'void', description: 'The main button was pressed.' },
];

@Component({
  selector: 'app-split-button-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './split-button-doc-page.html',
  styleUrl: './split-button-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonDocPage {
  protected readonly splitButtonInputs = SPLIT_BUTTON_INPUTS;
  protected readonly splitButtonOutputs = SPLIT_BUTTON_OUTPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'split-button')?.tokens ?? [];

  protected readonly sources = SPLIT_BUTTON_EXAMPLES;
  protected readonly examples = {
    overview: SplitButtonOverviewExample,
    variants: SplitButtonVariantsExample,
    sizes: SplitButtonSizesExample,
    joined: SplitButtonJoinedExample,
    states: SplitButtonStatesExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogSplitButtonComponent, GogMenuComponent, GogMenuItemDirective } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogSplitButtonComponent, GogMenuComponent, GogMenuItemDirective],\n})\n```";
}
