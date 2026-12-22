import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { MENUBAR_EXAMPLES } from '../../../examples/menubar/sources.generated';
import { MenubarOverviewExample } from '../../../examples/menubar/menubar-overview/example';
import { MenubarFoldedExample } from '../../../examples/menubar/menubar-folded/example';
import { MenubarLinksExample } from '../../../examples/menubar/menubar-links/example';

const MENUBAR_INPUTS: readonly ApiRow[] = [
  {
    name: 'ariaLabel',
    type: 'string',
    default: "''",
    description: 'Names the bar; give it always.',
  },
];

const MENUBAR_DIRECTIVES: readonly ApiRow[] = [
  {
    name: 'gogMenubarItem',
    type: 'button, a',
    description:
      'An entry of the bar. Takes ripple; with gogMenuTrigger beside it, it opens a menu.',
  },
];

const MENUBAR_METHODS: readonly ApiRow[] = [
  { name: 'collapsed', description: 'A signal: whether the bar is folded.' },
];

@Component({
  selector: 'app-menubar-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './menubar-doc-page.html',
  styleUrl: './menubar-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenubarDocPage {
  protected readonly menubarInputs = MENUBAR_INPUTS;
  protected readonly menubarDirectives = MENUBAR_DIRECTIVES;
  protected readonly menubarMethods = MENUBAR_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'menubar')?.tokens ?? [];

  protected readonly sources = MENUBAR_EXAMPLES;
  protected readonly examples = {
    overview: MenubarOverviewExample,
    folded: MenubarFoldedExample,
    links: MenubarLinksExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogMenubarComponent, GogMenubarItemDirective, GogMenuComponent, GogMenuItemDirective, GogMenuTriggerDirective } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogMenubarComponent, GogMenubarItemDirective, GogMenuComponent, GogMenuItemDirective, GogMenuTriggerDirective],\n})\n```";
}
