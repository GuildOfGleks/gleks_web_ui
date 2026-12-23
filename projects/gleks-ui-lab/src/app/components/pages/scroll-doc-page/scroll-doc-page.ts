import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { SCROLL_EXAMPLES } from '../../../examples/scroll/sources.generated';
import { ScrollAxisExample } from '../../../examples/scroll/scroll-axis/example';
import { ScrollHorizontalWheelExample } from '../../../examples/scroll/scroll-horizontal-wheel/example';
import { ScrollMethodsExample } from '../../../examples/scroll/scroll-methods/example';
import { ScrollOverscrollExample } from '../../../examples/scroll/scroll-overscroll/example';
import { ScrollOverviewExample } from '../../../examples/scroll/scroll-overview/example';
import { ScrollReachExample } from '../../../examples/scroll/scroll-reach/example';
import { ScrollShowTrackExample } from '../../../examples/scroll/scroll-show-track/example';
import { ScrollStatesExample } from '../../../examples/scroll/scroll-states/example';

const API_INPUTS: readonly ApiRow[] = [
  {
    name: 'axis',
    type: "'vertical' | 'horizontal' | 'both'",
    default: "'vertical'",
    description:
      'Which axes get an overlay thumb. Native scrolling on the other axis is unaffected.',
  },
  {
    name: 'size',
    type: "'normal' | 'thin' | undefined",
    default: 'undefined',
    description: "Unset, falls back to GOG_CONFIG.scroll.size, then to 'normal'.",
  },
  {
    name: 'autoHide',
    type: 'boolean | undefined',
    default: 'undefined',
    description:
      'Fades the thumb out after hideDelay ms of inactivity; false keeps it always visible. Unset, falls back to GOG_CONFIG.scroll.autoHide, then to true.',
  },
  {
    name: 'hideDelay',
    type: 'number | undefined',
    default: 'undefined',
    description: 'Unset, falls back to GOG_CONFIG.scroll.hideDelay, then to 800.',
  },
  {
    name: 'reachThreshold',
    type: 'number',
    default: '0',
    description:
      'Pixel distance from an edge that still counts as "reached" for gogReachStart/gogReachEnd.',
  },
  {
    name: 'focusable',
    type: 'boolean',
    default: 'true',
    description:
      'Renders the viewport as its own tab stop (tabindex="0", role="region") while its content overflows. Since 21.15.0 the stop, the role and ariaLabel follow the measured overflow, so a frame with nothing to scroll is not a stop, and they come back when the content grows; on the server, before any measurement, it is a stop. Turn off when nesting inside a component that already owns focus/keyboard handling.',
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description:
      'Names the viewport while it is a scrolling region (focusable, and its content overflows). A scrolling region with no name warns in dev mode (since 21.19.0); a gog-table passes its own ariaLabel here.',
  },
  {
    name: 'fill',
    type: 'boolean',
    default: 'false',
    description:
      'Gives the content the viewport’s height, so a child with height: 100% fills it. Taller content still scrolls.',
    since: '21.23.0',
  },
  {
    name: 'horizontalWheel',
    type: 'boolean | undefined',
    default: 'undefined',
    description:
      'Turns a vertical wheel into horizontal scrolling on a region that has nothing to scroll vertically. Only acts while there is room left in that direction — at the content’s end the event is left alone and the page takes it — and never touches a horizontal delta (trackpad, Shift+wheel) or a pinch-zoom. Unset, falls back to GOG_CONFIG.scroll.horizontalWheel, then to false.',
    since: '21.9.0',
  },
  {
    name: 'showTrack',
    type: 'boolean | undefined',
    default: 'undefined',
    description:
      'Whether the overlay thumb and track render at all. Scrolling itself is unaffected either way — this is purely the visual affordance. Unset, falls back to GOG_CONFIG.scroll.showTrack, then to true.',
    since: '21.3.1',
  },
  {
    name: 'overscrollBehavior',
    type: "'auto' | 'contain' | 'none' | undefined",
    default: 'undefined',
    description:
      "What happens when a scroll gesture reaches this instance's edge. Unset, falls back to GOG_CONFIG.scroll.overscrollBehavior, then to 'auto' — chains to the next scrollable ancestor.",
  },
];

const API_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogScroll',
    type: 'GogScrollMetrics',
    description:
      'Emits scrollTop/scrollLeft/scrollHeight/scrollWidth/clientHeight/clientWidth on every scroll/resize.',
  },
  {
    name: 'gogReachStart',
    type: 'GogScrollDirection',
    description: 'Fires once when that axis crosses back within reachThreshold of its start edge.',
  },
  {
    name: 'gogReachEnd',
    type: 'GogScrollDirection',
    description:
      "Fires once when that axis crosses within reachThreshold of its end edge. GogScrollDirection is 'vertical' | 'horizontal', exported since 21.15.0.",
  },
];

const API_METHODS: readonly ApiRow[] = [
  {
    name: 'scrollTo(options: ScrollToOptions)',
    description: "Forwards to the viewport's native Element.scrollTo.",
  },
  { name: "scrollToTop(behavior = 'smooth')", description: 'Scrolls to the top.' },
  { name: "scrollToBottom(behavior = 'smooth')", description: 'Scrolls to the bottom.' },
  { name: "scrollToLeft(behavior = 'smooth')", description: 'Scrolls to the left edge.' },
  { name: "scrollToRight(behavior = 'smooth')", description: 'Scrolls to the right edge.' },
];

@Component({
  selector: 'app-scroll-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './scroll-doc-page.html',
  styleUrl: './scroll-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly apiMethods = API_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'scroll')?.tokens ?? [];

  protected readonly sources = SCROLL_EXAMPLES;
  protected readonly examples = {
    overview: ScrollOverviewExample,
    states: ScrollStatesExample,
    axis: ScrollAxisExample,
    showTrack: ScrollShowTrackExample,
    horizontalWheel: ScrollHorizontalWheelExample,
    overscroll: ScrollOverscrollExample,
    reach: ScrollReachExample,
    methods: ScrollMethodsExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogScrollComponent } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogScrollComponent],',
    '})',
    '```',
  ].join('\n');
}
