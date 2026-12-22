import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogVideoPlayerComponent, type GogVideoQuality } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogVideoPlayerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VideoPlayerQualityExample {
  protected readonly qualities: readonly GogVideoQuality[] = [
    { label: '360p', src: 'media/demo.webm' },
    { label: '180p', src: 'media/demo-180.webm' },
  ];
  protected readonly quality = signal<string | undefined>(undefined);
  protected readonly last = signal('none');
}
