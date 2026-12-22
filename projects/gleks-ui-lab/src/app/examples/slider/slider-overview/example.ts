import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSliderComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSliderComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderOverviewExample {
  protected readonly volume = signal(40);
  protected readonly changes = signal(0);
}
