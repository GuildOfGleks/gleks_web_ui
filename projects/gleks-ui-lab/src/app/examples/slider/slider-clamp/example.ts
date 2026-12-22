import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogSliderComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogSliderComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderClampExample {
  protected readonly level = signal(150);
}
