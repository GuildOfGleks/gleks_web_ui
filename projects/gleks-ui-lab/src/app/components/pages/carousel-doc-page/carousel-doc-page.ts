import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { CAROUSEL_EXAMPLES } from '../../../examples/carousel/sources.generated';
import { CarouselOverviewExample } from '../../../examples/carousel/carousel-overview/example';
import { CarouselLoopExample } from '../../../examples/carousel/carousel-loop/example';
import { CarouselAutoplayExample } from '../../../examples/carousel/carousel-autoplay/example';
import { CarouselPeekExample } from '../../../examples/carousel/carousel-peek/example';
import { CarouselTemplateExample } from '../../../examples/carousel/carousel-template/example';
import { CarouselViewerExample } from '../../../examples/carousel/carousel-viewer/example';

const CAROUSEL_INPUTS: readonly ApiRow[] = [
  {
    name: 'items',
    type: 'readonly T[]',
    default: '[]',
    description: 'Without a template, photos: GogImage.',
  },
  {
    name: 'activeIndex',
    type: 'number (model)',
    default: '0',
    description: 'The first slide in view, from 0.',
  },
  {
    name: 'itemsPerView',
    type: 'number',
    default: '1',
    description: '1.2 shows the edge of the next one.',
  },
  {
    name: 'loop',
    type: 'boolean',
    default: 'false',
    description: 'An endless row; activeIndex starts over.',
  },
  {
    name: 'autoplayInterval',
    type: 'number',
    default: '0',
    description: 'Milliseconds between slides; 0 never moves by itself.',
  },
  {
    name: 'clickable',
    type: 'boolean',
    default: 'false',
    description: 'Makes every slide a button; the template must then hold no buttons or links.',
  },
  { name: 'showArrows', type: 'boolean', default: 'true', description: '' },
  { name: 'indicator', type: "'dots' | 'counter' | 'none'", default: "'dots'", description: '' },
  { name: 'ariaLabel', type: 'string', default: "''", description: 'Names the region.' },
];

const CAROUSEL_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogItemClick',
    type: '{ item, index }',
    description: 'A slide was pressed, with clickable.',
  },
];

const CAROUSEL_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogCarouselItem',
    type: '$implicit: T, index, active',
    description:
      'A slide, on an ng-template. Bind gogCarouselItemTypeOf to the same items to type it.',
  },
];

@Component({
  selector: 'app-carousel-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './carousel-doc-page.html',
  styleUrl: './carousel-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarouselDocPage {
  protected readonly carouselInputs = CAROUSEL_INPUTS;
  protected readonly carouselOutputs = CAROUSEL_OUTPUTS;
  protected readonly carouselSlots = CAROUSEL_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'carousel')?.tokens ?? [];

  protected readonly sources = CAROUSEL_EXAMPLES;
  protected readonly examples = {
    overview: CarouselOverviewExample,
    loop: CarouselLoopExample,
    autoplay: CarouselAutoplayExample,
    peek: CarouselPeekExample,
    template: CarouselTemplateExample,
    viewer: CarouselViewerExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogCarouselComponent, GogCarouselItemDirective } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogCarouselComponent, GogCarouselItemDirective],\n})\n```";
}
