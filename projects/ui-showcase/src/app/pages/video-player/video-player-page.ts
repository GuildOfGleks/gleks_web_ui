import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogVideoPlayerComponent } from '@guildofgleks/ui';

import { DEMO_PHOTOS } from '../../doc/demo-photos';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-video-player-page',
  imports: [GogVideoPlayerComponent, DocPage, DocSection],
  templateUrl: './video-player-page.html',
  styleUrl: './video-player-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerPage {
  protected readonly poster = DEMO_PHOTOS[3].src;
  protected readonly last = signal('none');
}
