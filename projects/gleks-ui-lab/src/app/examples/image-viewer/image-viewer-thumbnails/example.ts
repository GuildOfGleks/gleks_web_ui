import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, type GogImage, GogImageViewerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogImageViewerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageViewerThumbnailsExample {
  protected readonly photos: readonly GogImage[] = [
    { src: 'media/dunes.svg', alt: 'Dunes at noon', caption: 'Dunes at noon' },
    { src: 'media/lake.svg', alt: 'A lake before rain', caption: 'A lake before rain' },
    { src: 'media/hills.svg', alt: 'Hills in spring', caption: 'Hills in spring' },
    { src: 'media/coast.svg', alt: 'The coast at dusk', caption: 'The coast at dusk' },
    { src: 'media/pines.svg', alt: 'Pines in the snow', caption: 'Pines in the snow' },
  ];
  protected readonly open = signal(false);
}
