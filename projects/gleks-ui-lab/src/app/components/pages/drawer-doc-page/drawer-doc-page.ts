import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { DRAWER_EXAMPLES } from '../../../examples/drawer/sources.generated';
import { DrawerOverviewExample } from '../../../examples/drawer/drawer-overview/example';
import { DrawerSidesExample } from '../../../examples/drawer/drawer-sides/example';
import { DrawerFooterExample } from '../../../examples/drawer/drawer-footer/example';
import { DrawerModelessExample } from '../../../examples/drawer/drawer-modeless/example';

const DRAWER_INPUTS: readonly ApiRow[] = [
  {
    name: 'open',
    type: 'boolean (model)',
    default: 'false',
    description: 'Whether it is open, two-way.',
  },
  {
    name: 'side',
    type: "'start' | 'end' | 'top' | 'bottom'",
    default: "'end'",
    description: 'The edge it slides in from; start and end follow the text direction.',
  },
  {
    name: 'title',
    type: 'string | undefined',
    default: 'undefined',
    description: "The heading, and the dialog's name.",
  },
  {
    name: 'ariaLabelledBy',
    type: 'string | undefined',
    default: 'undefined',
    description: 'The id of a heading in the content; wins over title. One of the two is needed.',
  },
  {
    name: 'width',
    type: 'string | undefined',
    default: '--gog-drawer-width',
    description: 'For the start and the end only.',
  },
  {
    name: 'height',
    type: 'string | undefined',
    default: '--gog-drawer-height',
    description: "For the top and the bottom only; unset, the content's own.",
  },
  {
    name: 'modal',
    type: 'boolean',
    default: 'true',
    description: 'Off, the page beside it stays usable.',
  },
  {
    name: 'closable',
    type: 'boolean',
    default: 'true',
    description: 'Off, neither the button, Escape nor the backdrop closes it.',
  },
  {
    name: 'closeOnEscape',
    type: 'boolean | undefined',
    default: 'undefined',
    description: 'Unset, it follows closable.',
  },
  {
    name: 'closeOnBackdrop',
    type: 'boolean | undefined',
    default: 'undefined',
    description: 'Unset, it follows closable. Off for a form.',
  },
  { name: 'closeIconName', type: 'GogIconName | undefined', default: "'close'", description: '' },
  {
    name: 'closeAriaLabel',
    type: 'string | undefined',
    default: "'Close dialog'",
    description: 'Unset, GOG_CONFIG.labels.closeDialog.',
  },
];

const DRAWER_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogDrawerFooter',
    type: '—',
    description: 'A row on an element of your own that stays in sight while the content scrolls.',
  },
];

@Component({
  selector: 'app-drawer-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './drawer-doc-page.html',
  styleUrl: './drawer-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerDocPage {
  protected readonly drawerInputs = DRAWER_INPUTS;
  protected readonly drawerSlots = DRAWER_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'drawer')?.tokens ?? [];

  protected readonly sources = DRAWER_EXAMPLES;
  protected readonly examples = {
    overview: DrawerOverviewExample,
    sides: DrawerSidesExample,
    footer: DrawerFooterExample,
    modeless: DrawerModelessExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogDrawerComponent, GogDrawerFooterDirective } from '@guildofgleks/ui/drawer';\n\n@Component({\n  // ...\n  imports: [GogDrawerComponent, GogDrawerFooterDirective],\n})\n```";
}
