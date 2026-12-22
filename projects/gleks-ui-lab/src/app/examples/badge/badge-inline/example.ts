import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogBadgeComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogBadgeComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeInlineExample {}
