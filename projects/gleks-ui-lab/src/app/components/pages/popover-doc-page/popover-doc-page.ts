import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { POPOVER_EXAMPLES } from '../../../examples/popover/sources.generated';
import { PopoverOverviewExample } from '../../../examples/popover/popover-overview/example';
import { PopoverFormExample } from '../../../examples/popover/popover-form/example';
import { PopoverHeadingExample } from '../../../examples/popover/popover-heading/example';
import { PopoverDirectionExample } from '../../../examples/popover/popover-direction/example';
import { PopoverEventsExample } from '../../../examples/popover/popover-events/example';
import { PopoverSharedExample } from '../../../examples/popover/popover-shared/example';

const API_INPUTS: readonly ApiRow[] = [
  {
    name: 'direction',
    type: "'auto' | 'up' | 'down'",
    default: "'auto'",
    description:
      "'auto' drops the panel down whenever it fits and flips it up only when there is no room below.",
  },
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: "The panel's accessible name. Give it this or ariaLabelledby.",
  },
  {
    name: 'ariaLabelledby',
    type: 'string',
    default: "''",
    description: 'The id of a heading inside the panel that names it.',
  },
];

const API_OUTPUTS: readonly ApiRow[] = [
  { name: 'gogOpened', type: 'void', description: 'The panel opened.' },
  {
    name: 'gogClosed',
    type: 'void',
    description:
      'The panel closed, whatever closed it: Escape, a press outside, focus leaving it, or close().',
  },
];

const API_METHODS: readonly ApiRow[] = [
  {
    name: 'open(trigger: HTMLElement | Event)',
    description: 'Opens the panel anchored to that element.',
  },
  {
    name: 'close(restoreFocus?: boolean)',
    description: 'Closes it, and says whether focus goes back to the trigger.',
  },
  {
    name: 'toggle(trigger: HTMLElement | Event)',
    description: 'What the trigger directive calls.',
  },
  {
    name: 'isOpenFrom(trigger: HTMLElement)',
    description: 'Whether trigger is the element the popover is open from.',
  },
  { name: 'isOpen', description: 'A signal, true while the panel is rendered.' },
];

const API_DIRECTIVES: readonly ApiRow[] = [
  {
    name: '[gogPopoverTrigger]',
    type: 'your own button',
    description:
      'Takes the popover to open: <gog-popover #details> plus [gogPopoverTrigger]="details". Required. Writes aria-haspopup="dialog", aria-expanded and, while open, aria-controls.',
  },
];

@Component({
  selector: 'app-popover-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './popover-doc-page.html',
  styleUrl: './popover-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly apiMethods = API_METHODS;
  protected readonly apiDirectives = API_DIRECTIVES;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'popover')?.tokens ?? [];

  protected readonly sources = POPOVER_EXAMPLES;
  protected readonly examples = {
    overview: PopoverOverviewExample,
    form: PopoverFormExample,
    heading: PopoverHeadingExample,
    direction: PopoverDirectionExample,
    events: PopoverEventsExample,
    shared: PopoverSharedExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    "import { GogPopoverTriggerDirective, GogPopoverComponent } from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [GogPopoverComponent, GogPopoverTriggerDirective],',
    '})',
    '```',
  ].join('\n');
}
