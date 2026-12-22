import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, type GogImage, GogImageViewerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogImageViewerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageViewerSingleExample {
  protected readonly one: readonly GogImage[] = [
    { src: 'media/hills.svg', alt: 'Hills in spring' },
  ];
  protected readonly broken: readonly GogImage[] = [
    { src: 'data:image/png;base64,AA==', alt: 'A file that is gone' },
  ];
  protected readonly single = signal(false);
  protected readonly failed = signal(false);
}
