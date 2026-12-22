import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogRatingComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogRatingComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingReadonlyExample {
  protected readonly values: readonly (number | null)[] = [0, 1.2, 2.5, 3.7, 4.3, 5, null];
}
