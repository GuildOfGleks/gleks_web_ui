import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { GogNavGroupComponent, GogNavItemDirective, GogNavMenuComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    RouterLink,
    RouterLinkActive,
    GogNavGroupComponent,
    GogNavItemDirective,
    GogNavMenuComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMenuRouterExample {}
