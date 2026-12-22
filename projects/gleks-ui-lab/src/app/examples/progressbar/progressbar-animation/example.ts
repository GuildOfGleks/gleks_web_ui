import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogProgressbarComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogProgressbarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ProgressbarAnimationExample {}
