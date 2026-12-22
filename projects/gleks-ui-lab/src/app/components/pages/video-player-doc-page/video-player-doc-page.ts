import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { VIDEO_PLAYER_EXAMPLES } from '../../../examples/video-player/sources.generated';
import { VideoPlayerOverviewExample } from '../../../examples/video-player/video-player-overview/example';
import { VideoPlayerQualityExample } from '../../../examples/video-player/video-player-quality/example';
import { VideoPlayerNativeExample } from '../../../examples/video-player/video-player-native/example';
import { VideoPlayerCodeExample } from '../../../examples/video-player/video-player-code/example';

const VIDEO_PLAYER_INPUTS: readonly ApiRow[] = [
  {
    name: 'src',
    type: 'string | undefined',
    default: 'undefined',
    description: 'Or <source> elements inside.',
  },
  {
    name: 'qualities',
    type: 'readonly GogVideoQuality[]',
    default: '[]',
    description: '{ label, src? } copies to choose from; the first one plays.',
  },
  {
    name: 'quality',
    type: 'string | undefined (model)',
    default: 'undefined',
    description: 'The label that plays; unset is the first.',
  },
  {
    name: 'poster',
    type: 'string | undefined',
    default: 'undefined',
    description: 'The picture before it plays.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the player; dev mode warns without it.',
  },
  {
    name: 'playbackRates',
    type: 'readonly number[]',
    default: '[0.5, 0.75, 1, 1.25, 1.5, 2]',
    description: 'One or none hides the choice.',
  },
  {
    name: 'preload',
    type: "'none' | 'metadata' | 'auto'",
    default: "'metadata'",
    description: 'Native.',
  },
  { name: 'loop', type: 'boolean', default: 'false', description: 'Native.' },
  { name: 'muted', type: 'boolean', default: 'false', description: 'Native.' },
  {
    name: 'autoplay',
    type: 'boolean',
    default: 'false',
    description: 'Native; browsers allow it only with muted.',
  },
  {
    name: 'crossorigin',
    type: "'anonymous' | 'use-credentials' | undefined",
    default: 'undefined',
    description: 'Native; for a track of another origin.',
  },
];

const VIDEO_PLAYER_OUTPUTS: readonly ApiRow[] = [
  { name: 'gogPlay', type: 'void', description: 'It started playing.' },
  { name: 'gogPause', type: 'void', description: 'It was paused.' },
  { name: 'gogEnded', type: 'void', description: 'It played to the end.' },
];

const VIDEO_PLAYER_METHODS: readonly ApiRow[] = [
  { name: 'play()', description: 'Plays.' },
  { name: 'pause()', description: 'Pauses.' },
  { name: 'media', description: 'The native video element, for everything else.' },
];

@Component({
  selector: 'app-video-player-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './video-player-doc-page.html',
  styleUrl: './video-player-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerDocPage {
  protected readonly videoPlayerInputs = VIDEO_PLAYER_INPUTS;
  protected readonly videoPlayerOutputs = VIDEO_PLAYER_OUTPUTS;
  protected readonly videoPlayerMethods = VIDEO_PLAYER_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'video-player')?.tokens ?? [];

  protected readonly sources = VIDEO_PLAYER_EXAMPLES;
  protected readonly examples = {
    overview: VideoPlayerOverviewExample,
    quality: VideoPlayerQualityExample,
    native: VideoPlayerNativeExample,
    code: VideoPlayerCodeExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogVideoPlayerComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogVideoPlayerComponent],\n})\n```";
}
