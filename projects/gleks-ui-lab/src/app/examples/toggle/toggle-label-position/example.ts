import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogToggleComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleLabelPositionExample {}
