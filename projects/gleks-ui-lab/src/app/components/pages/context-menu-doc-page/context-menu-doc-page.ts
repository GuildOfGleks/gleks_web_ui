import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { CONTEXT_MENU_EXAMPLES } from '../../../examples/context-menu/sources.generated';
import { ContextMenuOverviewExample } from '../../../examples/context-menu/context-menu-overview/example';
import { ContextMenuRegionExample } from '../../../examples/context-menu/context-menu-region/example';
import { ContextMenuOpenAtExample } from '../../../examples/context-menu/context-menu-open-at/example';

const API_INPUTS: readonly ApiRow[] = [
  { name: 'ariaLabel', type: 'string', default: "''", description: 'Names the menu.' },
];

const API_OUTPUTS: readonly ApiRow[] = [
  {
    name: 'gogOpened',
    type: 'T | null',
    description: 'The menu opened; carries the data it was handed.',
  },
  { name: 'gogClosed', type: 'void', description: 'The menu closed, whatever closed it.' },
];

const API_METHODS: readonly ApiRow[] = [
  {
    name: 'openAt({ x, y }, source, data?)',
    description: 'Opens at a viewport point. Focus returns to source on close.',
  },
  { name: 'openFor(element, data?)', description: 'Opens under an element, as the keyboard does.' },
  { name: 'close()', description: 'Closes the menu.' },
  { name: 'data', description: 'A signal: what the open menu was handed.' },
  { name: 'isOpen', description: 'A signal, true while the menu is rendered.' },
];

const TRIGGER_INPUTS: readonly ApiRow[] = [
  {
    name: 'gogContextMenu',
    type: 'GogContextMenuComponent<T>',
    default: 'required',
    description: 'The menu this region opens.',
  },
  {
    name: 'gogContextMenuData',
    type: 'T | null',
    default: 'null',
    description: 'One value for the whole region.',
  },
  {
    name: 'gogContextMenuResolve',
    type: '((target: HTMLElement) => T | null | undefined) | null',
    default: 'null',
    description:
      "Works the data out from the element that was clicked. Returning null or undefined leaves the browser's own menu there.",
  },
  {
    name: 'gogContextMenuDisabled',
    type: 'boolean',
    default: 'false',
    description: "Leaves the browser's own menu everywhere, and turns the long press off.",
  },
];

const API_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogContextMenuContent',
    type: '$implicit: T',
    description:
      'The items, handed the data as let-item. Type it with [gogContextMenuContentTypeOf]. Items that do not depend on the data can sit straight between the tags instead.',
  },
];

@Component({
  selector: 'app-context-menu-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './context-menu-doc-page.html',
  styleUrl: './context-menu-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuDocPage {
  protected readonly apiInputs = API_INPUTS;
  protected readonly apiOutputs = API_OUTPUTS;
  protected readonly apiMethods = API_METHODS;
  protected readonly triggerInputs = TRIGGER_INPUTS;
  protected readonly apiSlots = API_SLOTS;

  protected readonly sources = CONTEXT_MENU_EXAMPLES;
  protected readonly examples = {
    overview: ContextMenuOverviewExample,
    region: ContextMenuRegionExample,
    openAt: ContextMenuOpenAtExample,
  };

  protected readonly importSnippet = [
    '```typescript',
    'import {',
    '  GogContextMenuComponent,',
    '  GogContextMenuContentDirective,',
    '  GogContextMenuTriggerDirective,',
    '  GogMenuItemDirective,',
    "} from '@guildofgleks/ui';",
    '',
    '@Component({',
    '  // ...',
    '  imports: [',
    '    GogContextMenuComponent,',
    '    GogContextMenuContentDirective,',
    '    GogContextMenuTriggerDirective,',
    '    GogMenuItemDirective,',
    '  ],',
    '})',
    '```',
  ].join('\n');
}
