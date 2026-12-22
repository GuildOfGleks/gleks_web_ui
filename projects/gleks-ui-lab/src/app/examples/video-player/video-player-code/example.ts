import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogVideoPlayerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogVideoPlayerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerCodeExample {}
