import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { DESCRIPTIONS_EXAMPLES } from '../../../examples/descriptions/sources.generated';
import { DescriptionsOverviewExample } from '../../../examples/descriptions/descriptions-overview/example';
import { DescriptionsColumnsExample } from '../../../examples/descriptions/descriptions-columns/example';
import { DescriptionsContentExample } from '../../../examples/descriptions/descriptions-content/example';
import { DescriptionsPositionExample } from '../../../examples/descriptions/descriptions-position/example';
import { DescriptionsSizesExample } from '../../../examples/descriptions/descriptions-sizes/example';
import { DescriptionsLoadingExample } from '../../../examples/descriptions/descriptions-loading/example';
import { DescriptionsEmptyExample } from '../../../examples/descriptions/descriptions-empty/example';

const LISTINPUTS: readonly ApiRow[] = [
  {
    name: 'columns',
    type: 'number',
    default: '1',
    description: 'The most there can be; fewer when they do not fit.',
  },
  {
    name: 'labelPosition',
    type: "'beside' | 'above'",
    default: "'beside'",
    description: "'beside' becomes 'above' by itself where there is no room.",
  },
  {
    name: 'dividers',
    type: 'boolean',
    default: 'false',
    description:
      'A line under each row. With several columns give a tag size="sm", or it stands lower than the text beside it.',
  },
  {
    name: 'loading',
    type: 'boolean',
    default: 'false',
    description: 'A placeholder for each value.',
  },
  {
    name: 'emptyText',
    type: 'string',
    default: "''",
    description: 'Shown for a missing value. Unset, a dash.',
  },
  {
    name: 'size',
    type: 'GogSize',
    default: "'md'",
    description: '',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the list, where no heading does.',
  },
];

const ITEMINPUTS: readonly ApiRow[] = [
  {
    name: 'label',
    type: 'string',
    default: 'required',
    description: 'With no colon.',
  },
  {
    name: 'value',
    type: 'string | number | null | undefined',
    default: 'not bound',
    description: 'The text. null, undefined and blank are missing; 0 is not.',
  },
  {
    name: 'wide',
    type: 'boolean',
    default: 'false',
    description: 'Takes the whole row.',
  },
];

@Component({
  selector: 'app-descriptions-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './descriptions-doc-page.html',
  styleUrl: './descriptions-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsDocPage {
  protected readonly listInputs = LISTINPUTS;
  protected readonly itemInputs = ITEMINPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'descriptions')?.tokens ?? [];

  protected readonly sources = DESCRIPTIONS_EXAMPLES;
  protected readonly examples = {
    overview: DescriptionsOverviewExample,
    columns: DescriptionsColumnsExample,
    content: DescriptionsContentExample,
    position: DescriptionsPositionExample,
    sizes: DescriptionsSizesExample,
    loading: DescriptionsLoadingExample,
    empty: DescriptionsEmptyExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogDescriptionComponent, GogDescriptionsComponent } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogDescriptionComponent, GogDescriptionsComponent],',
    '})',
    '```',
  ].join('\n');
}
