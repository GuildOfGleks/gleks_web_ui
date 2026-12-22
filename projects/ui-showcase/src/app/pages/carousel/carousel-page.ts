import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogCarouselComponent,
  GogCarouselItemDirective,
  GogImageViewerComponent,
  GogToggleComponent,
} from '@guildofgleks/ui';

import { DEMO_PHOTOS } from '../../doc/demo-photos';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-carousel-page',
  imports: [
    GogCarouselComponent,
    GogCarouselItemDirective,
    GogImageViewerComponent,
    GogToggleComponent,
    DocPage,
    DocSection,
  ],
  templateUrl: './carousel-page.html',
  styleUrl: './carousel-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarouselPage {
  protected readonly photos = DEMO_PHOTOS;
  protected readonly index = signal(0);
  protected readonly loop = signal(false);
  protected readonly viewed = signal(1);
  protected readonly viewing = signal(false);
  protected readonly rooms = [
    { name: 'Room 12', beds: 2, price: 48 },
    { name: 'Room 14', beds: 1, price: 36 },
    { name: 'Room 21', beds: 3, price: 64 },
    { name: 'Room 22', beds: 2, price: 52 },
    { name: 'Room 30', beds: 4, price: 80 },
  ];
}
