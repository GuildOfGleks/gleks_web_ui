import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSize, GogSpinnerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSpinnerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SpinnerSizesExample {
  protected readonly sizes: GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
