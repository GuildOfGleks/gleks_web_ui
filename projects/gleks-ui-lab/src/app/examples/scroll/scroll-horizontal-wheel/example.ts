import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChipComponent, GogScrollComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogChipComponent, GogScrollComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollHorizontalWheelExample {
  protected readonly items = Array.from({ length: 20 }, (_, i) => `Column ${i + 1}`);
}
