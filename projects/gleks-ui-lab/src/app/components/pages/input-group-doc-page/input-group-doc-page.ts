import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { INPUT_GROUP_EXAMPLES } from '../../../examples/input-group/sources.generated';
import { InputGroupOverviewExample } from '../../../examples/input-group/input-group-overview/example';
import { InputGroupContentExample } from '../../../examples/input-group/input-group-content/example';
import { InputGroupWidthExample } from '../../../examples/input-group/input-group-width/example';
import { InputGroupSizesExample } from '../../../examples/input-group/input-group-sizes/example';
import { InputGroupLabelsExample } from '../../../examples/input-group/input-group-labels/example';

const INPUT_GROUP_INPUTS: readonly ApiRow[] = [
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Makes the row a role="group" with this name.',
  },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'md'",
    description: 'For everything inside with no size of its own. Unset, GOG_CONFIG.control.size.',
  },
];

const INPUT_GROUP_DIRECTIVES: readonly ApiRow[] = [
  {
    name: 'gogInputGroupText',
    type: 'Any element',
    description: 'Text in the row, as tall as the fields beside it.',
  },
];

@Component({
  selector: 'app-input-group-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './input-group-doc-page.html',
  styleUrl: './input-group-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupDocPage {
  protected readonly inputGroupInputs = INPUT_GROUP_INPUTS;
  protected readonly inputGroupDirectives = INPUT_GROUP_DIRECTIVES;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'input-group')?.tokens ?? [];

  protected readonly sources = INPUT_GROUP_EXAMPLES;
  protected readonly examples = {
    overview: InputGroupOverviewExample,
    content: InputGroupContentExample,
    width: InputGroupWidthExample,
    sizes: InputGroupSizesExample,
    labels: InputGroupLabelsExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogInputGroupComponent, GogInputGroupTextDirective } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogInputGroupComponent, GogInputGroupTextDirective],\n})\n```";
}
