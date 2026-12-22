import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogBadgeDirective, GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogBadgeDirective, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeDotExample {}
