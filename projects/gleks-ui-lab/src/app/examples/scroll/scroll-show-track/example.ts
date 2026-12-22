import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogScrollComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogScrollComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollShowTrackExample {
  protected readonly items = Array.from({ length: 30 }, (_, i) => `Row ${i + 1}`);
}
