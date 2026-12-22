import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogTooltipDirective, GogTooltipPosition } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogTooltipDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipPositionsExample {
  protected readonly positions: GogTooltipPosition[] = ['auto', 'top', 'bottom', 'left', 'right'];
}
