import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChipComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogChipComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipWidthExample {}
