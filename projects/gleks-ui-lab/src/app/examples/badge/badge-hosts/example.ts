import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogAvatarComponent,
  GogButtonComponent,
  GogBadgeDirective,
  GogButtonDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAvatarComponent, GogButtonComponent, GogBadgeDirective, GogButtonDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeHostsExample {}
