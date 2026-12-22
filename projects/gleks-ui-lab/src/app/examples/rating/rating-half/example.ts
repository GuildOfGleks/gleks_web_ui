import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogRatingComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogRatingComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingHalfExample {
  protected readonly score = signal<number | null>(3.5);
}
