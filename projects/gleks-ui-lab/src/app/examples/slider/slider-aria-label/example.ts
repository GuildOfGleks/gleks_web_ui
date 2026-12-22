import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSliderComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSliderComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SliderAriaLabelExample {}
