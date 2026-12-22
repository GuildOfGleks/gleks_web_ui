import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonDirective, GogImageViewerComponent } from '@guildofgleks/ui';

import { DEMO_PHOTOS } from '../../doc/demo-photos';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-image-viewer-page',
  imports: [GogButtonDirective, GogImageViewerComponent, DocPage, DocSection],
  templateUrl: './image-viewer-page.html',
  styleUrl: './image-viewer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ImageViewerPage {
  protected readonly photos = DEMO_PHOTOS;
  protected readonly index = signal(0);
  protected readonly gallery = signal(false);
  protected readonly single = signal(false);
  protected readonly failed = signal(false);
  protected readonly one = [DEMO_PHOTOS[2]];
  protected readonly broken = [{ src: 'data:image/png;base64,AA==', alt: 'A file that is gone' }];

  protected view(index: number): void {
    this.index.set(index);
    this.gallery.set(true);
  }
}
