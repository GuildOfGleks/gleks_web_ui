import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { BREADCRUMBS_EXAMPLES } from '../../../examples/breadcrumbs/sources.generated';
import { BreadcrumbsOverviewExample } from '../../../examples/breadcrumbs/breadcrumbs-overview/example';
import { BreadcrumbsItemsExample } from '../../../examples/breadcrumbs/breadcrumbs-items/example';
import { BreadcrumbsItemTemplateExample } from '../../../examples/breadcrumbs/breadcrumbs-item-template/example';
import { BreadcrumbsSizesExample } from '../../../examples/breadcrumbs/breadcrumbs-sizes/example';
import { BreadcrumbsCollapseExample } from '../../../examples/breadcrumbs/breadcrumbs-collapse/example';
import { BreadcrumbsSeparatorExample } from '../../../examples/breadcrumbs/breadcrumbs-separator/example';
import { BreadcrumbsRtlExample } from '../../../examples/breadcrumbs/breadcrumbs-rtl/example';
import { BreadcrumbsNarrowExample } from '../../../examples/breadcrumbs/breadcrumbs-narrow/example';

const BREADCRUMBS_INPUTS: readonly ApiRow[] = [
  {
    name: 'items',
    type: 'readonly T[]',
    default: '[]',
    description:
      'The trail, first item to current page. When it has entries it wins over *gogBreadcrumb elements.',
    since: '21.20.0',
  },
  {
    name: 'itemLabel',
    type: 'GogOptionAccessor<T, string>',
    default: "'label'",
    description: 'A property path or a function giving the text.',
    since: '21.20.0',
  },
  {
    name: 'itemHref',
    type: 'GogOptionAccessor<T, string | null | undefined>',
    default: "'href'",
    description:
      'The link of a parent. Without one the parent is a button that only emits gogItemClick.',
    since: '21.20.0',
  },
  {
    name: 'itemIcon',
    type: 'GogOptionAccessor<T, GogIconName | null | undefined>',
    default: "'icon'",
    description: 'An icon drawn before the text.',
    since: '21.20.0',
  },
  {
    name: 'maxItems',
    type: 'number | null',
    default: 'null',
    description:
      'Past this many items the middle collapses into a … button. Unset, the trail never collapses.',
  },
  {
    name: 'itemsBefore',
    type: 'number',
    default: '1',
    description: 'Items kept before the … while collapsed.',
  },
  {
    name: 'itemsAfter',
    type: 'number',
    default: '2',
    description: 'Items kept after it — the current page and its parent.',
  },
  {
    name: 'separatorIcon',
    type: 'GogIconName',
    default: "'chevron-right'",
    description: 'Drawn between items, and mirrored under dir="rtl".',
  },
  {
    name: 'size',
    type: 'GogSize',
    default: "'md'",
    description: "'xsm' | 'sm' | 'md' | 'lg' | 'slg'.",
  },
  {
    name: 'ariaLabel',
    type: 'string | undefined',
    default: 'undefined',
    description: 'Names the landmark. Unset, GOG_CONFIG.labels.breadcrumbs, then "Breadcrumb".',
  },
];

const BREADCRUMBS_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogItemClick',
    type: 'GogBreadcrumbClick<T> — { item, index, event }',
    description: 'A parent of items was pressed. Call event.preventDefault() to navigate yourself.',
    since: '21.20.0',
  },
];

const BREADCRUMBS_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogBreadcrumbItem',
    type: '$implicit / item: T, label, current, index',
    description: 'What is drawn inside each item of items. Type it with [gogBreadcrumbItemTypeOf].',
    since: '21.20.0',
  },
];

const BREADCRUMBS_DIRECTIVES: readonly ApiRow[] = [
  {
    name: '*gogBreadcrumb',
    type: 'your <a> or <span>',
    description:
      'One item. Structural, so the trail receives a template and can stamp each item in its own <li> and leave the middle out while collapsed; the element stays yours.',
  },
];

@Component({
  selector: 'app-breadcrumbs-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './breadcrumbs-doc-page.html',
  styleUrl: './breadcrumbs-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BreadcrumbsDocPage {
  protected readonly breadcrumbsInputs = BREADCRUMBS_INPUTS;
  protected readonly breadcrumbsOutputs = BREADCRUMBS_OUTPUTS;
  protected readonly breadcrumbsSlots = BREADCRUMBS_SLOTS;
  protected readonly breadcrumbsDirectives = BREADCRUMBS_DIRECTIVES;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'breadcrumbs')?.tokens ?? [];

  protected readonly sources = BREADCRUMBS_EXAMPLES;
  protected readonly examples = {
    overview: BreadcrumbsOverviewExample,
    items: BreadcrumbsItemsExample,
    itemTemplate: BreadcrumbsItemTemplateExample,
    sizes: BreadcrumbsSizesExample,
    collapse: BreadcrumbsCollapseExample,
    separator: BreadcrumbsSeparatorExample,
    rtl: BreadcrumbsRtlExample,
    narrow: BreadcrumbsNarrowExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogBreadcrumbsComponent, GogBreadcrumbDirective } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogBreadcrumbsComponent, GogBreadcrumbDirective],',
    '})',
    '```',
  ].join('\n');
}
