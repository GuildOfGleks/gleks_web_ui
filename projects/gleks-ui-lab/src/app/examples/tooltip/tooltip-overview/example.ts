import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonComponent,
  GogChipComponent,
  GogTooltipDirective,
  GogIconComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogChipComponent, GogTooltipDirective, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipOverviewExample {}
