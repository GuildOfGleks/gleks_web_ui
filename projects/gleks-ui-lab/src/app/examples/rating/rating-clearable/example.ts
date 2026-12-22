import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogRatingComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogRatingComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingClearableExample {
  protected readonly outOfTen = signal<number | null>(7);
  protected readonly clearable = signal<number | null>(4);
}
