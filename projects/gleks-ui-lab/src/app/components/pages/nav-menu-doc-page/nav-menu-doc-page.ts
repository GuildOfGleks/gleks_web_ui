import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { NAV_MENU_EXAMPLES } from '../../../examples/nav-menu/sources.generated';
import { NavMenuOverviewExample } from '../../../examples/nav-menu/nav-menu-overview/example';
import { NavMenuRouterExample } from '../../../examples/nav-menu/nav-menu-router/example';
import { NavMenuOpenExample } from '../../../examples/nav-menu/nav-menu-open/example';

const NAV_MENU_INPUTS: readonly ApiRow[] = [
  {
    name: 'ariaLabel (gog-nav-menu)',
    type: 'string',
    default: "''",
    description: 'Names the navigation; give it always.',
  },
  {
    name: 'label (gog-nav-group)',
    type: 'string',
    default: 'required',
    description: 'The heading, which opens the group.',
  },
  {
    name: 'icon (gog-nav-group)',
    type: 'GogIconName | undefined',
    default: 'undefined',
    description: 'In front of the label.',
  },
  {
    name: 'open (gog-nav-group)',
    type: 'boolean (model)',
    default: 'false',
    description: 'Two-way.',
  },
];

const NAV_MENU_DIRECTIVES: readonly ApiRow[] = [
  {
    name: 'gogNavItem',
    type: 'a, button',
    description: 'An entry. Takes ripple; put an icon or a gog-badge inside it.',
  },
];

@Component({
  selector: 'app-nav-menu-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './nav-menu-doc-page.html',
  styleUrl: './nav-menu-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMenuDocPage {
  protected readonly navMenuInputs = NAV_MENU_INPUTS;
  protected readonly navMenuDirectives = NAV_MENU_DIRECTIVES;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'nav-menu')?.tokens ?? [];

  protected readonly sources = NAV_MENU_EXAMPLES;
  protected readonly examples = {
    overview: NavMenuOverviewExample,
    router: NavMenuRouterExample,
    open: NavMenuOpenExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogNavMenuComponent, GogNavGroupComponent, GogNavItemDirective } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogNavMenuComponent, GogNavGroupComponent, GogNavItemDirective],\n})\n```";
}
