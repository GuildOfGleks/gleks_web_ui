import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogNavGroupComponent, GogNavItemDirective, GogNavMenuComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogNavGroupComponent, GogNavItemDirective, GogNavMenuComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NavMenuOpenExample {
  protected readonly open = signal(true);
}
