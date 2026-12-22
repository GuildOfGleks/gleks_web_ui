import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { SPLITTER_EXAMPLES } from '../../../examples/splitter/sources.generated';
import { SplitterOverviewExample } from '../../../examples/splitter/splitter-overview/example';
import { SplitterNestedExample } from '../../../examples/splitter/splitter-nested/example';
import { SplitterThreeExample } from '../../../examples/splitter/splitter-three/example';

const SPLITTER_INPUTS: readonly ApiRow[] = [
  {
    name: 'orientation (gog-splitter)',
    type: 'GogOrientation',
    default: "'horizontal'",
    description: "Panes side by side, or 'vertical', one under another.",
  },
  {
    name: 'sizes (gog-splitter)',
    type: 'readonly number[] (model)',
    default: '[]',
    description: 'Percent per pane, in order; empty is equal.',
  },
  {
    name: 'minSize (gog-splitter-pane)',
    type: 'string',
    default: "''",
    description: 'Any CSS length, along the splitter.',
  },
  {
    name: 'maxSize (gog-splitter-pane)',
    type: 'string',
    default: "''",
    description: 'Any CSS length, along the splitter.',
  },
  {
    name: 'ariaLabel (gog-splitter-pane)',
    type: 'string',
    default: "''",
    description: 'Names the pane and the handle after it.',
  },
];

@Component({
  selector: 'app-splitter-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './splitter-doc-page.html',
  styleUrl: './splitter-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterDocPage {
  protected readonly splitterInputs = SPLITTER_INPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'splitter')?.tokens ?? [];

  protected readonly sources = SPLITTER_EXAMPLES;
  protected readonly examples = {
    overview: SplitterOverviewExample,
    nested: SplitterNestedExample,
    three: SplitterThreeExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogSplitterComponent, GogSplitterPaneComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogSplitterComponent, GogSplitterPaneComponent],\n})\n```";
}
