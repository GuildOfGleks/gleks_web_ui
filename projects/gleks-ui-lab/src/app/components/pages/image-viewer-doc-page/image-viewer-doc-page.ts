import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { IMAGE_VIEWER_EXAMPLES } from '../../../examples/image-viewer/sources.generated';
import { ImageViewerOverviewExample } from '../../../examples/image-viewer/image-viewer-overview/example';
import { ImageViewerThumbnailsExample } from '../../../examples/image-viewer/image-viewer-thumbnails/example';
import { ImageViewerSingleExample } from '../../../examples/image-viewer/image-viewer-single/example';

const IMAGE_VIEWER_INPUTS: readonly ApiRow[] = [
  {
    name: 'images',
    type: 'readonly GogImage[]',
    default: '[]',
    description: '{ src, alt, caption?, thumbnail? }; one is enough.',
  },
  { name: 'open', type: 'boolean (model)', default: 'false', description: '' },
  { name: 'activeIndex', type: 'number (model)', default: '0', description: 'From 0.' },
  { name: 'loop', type: 'boolean', default: 'false', description: '' },
  {
    name: 'showThumbnails',
    type: 'boolean',
    default: 'false',
    description: 'A row of small copies.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: 'GOG_CONFIG.labels.imageViewer',
    description: 'Names the window.',
  },
];

@Component({
  selector: 'app-image-viewer-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './image-viewer-doc-page.html',
  styleUrl: './image-viewer-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageViewerDocPage {
  protected readonly imageViewerInputs = IMAGE_VIEWER_INPUTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'image-viewer')?.tokens ?? [];

  protected readonly sources = IMAGE_VIEWER_EXAMPLES;
  protected readonly examples = {
    overview: ImageViewerOverviewExample,
    thumbnails: ImageViewerThumbnailsExample,
    single: ImageViewerSingleExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogImageViewerComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogImageViewerComponent],\n})\n```";
}
