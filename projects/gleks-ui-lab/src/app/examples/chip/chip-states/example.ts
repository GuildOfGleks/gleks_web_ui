import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChipComponent, GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogChipComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipStatesExample {
  protected readonly sizes: GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
