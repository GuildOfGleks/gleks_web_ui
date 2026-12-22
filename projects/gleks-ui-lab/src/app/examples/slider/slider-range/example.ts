import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSliderComponent, type GogSliderRange } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSliderComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderRangeExample {
  protected readonly price = signal<GogSliderRange>({ start: 40, end: 120 });
  protected readonly changes = signal(0);
}
