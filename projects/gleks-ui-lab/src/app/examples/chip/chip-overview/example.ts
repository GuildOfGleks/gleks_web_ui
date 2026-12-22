import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogChipComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogChipComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipOverviewExample {
  protected readonly lastClicked = signal('nothing yet');
}
