import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogRatingComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogRatingComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RatingStatesExample {}
