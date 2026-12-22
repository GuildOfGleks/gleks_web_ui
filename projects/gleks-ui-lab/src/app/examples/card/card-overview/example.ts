import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCardComponent, GogCardHeaderDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCardComponent, GogCardHeaderDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardOverviewExample {}
