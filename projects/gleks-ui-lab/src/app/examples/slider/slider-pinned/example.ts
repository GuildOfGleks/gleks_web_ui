import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSliderComponent, type GogSliderRange } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSliderComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderPinnedExample {
  protected readonly floorPinned = signal<GogSliderRange>({ start: 20, end: 60 });
  protected readonly ceilingPinned = signal<GogSliderRange>({ start: 20, end: 60 });
}
