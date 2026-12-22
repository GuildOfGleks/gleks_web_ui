import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogVideoPlayerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogVideoPlayerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerOverviewExample {}
