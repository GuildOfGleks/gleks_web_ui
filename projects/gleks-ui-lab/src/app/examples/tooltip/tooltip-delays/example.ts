import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogTooltipDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogTooltipDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipDelaysExample {}
