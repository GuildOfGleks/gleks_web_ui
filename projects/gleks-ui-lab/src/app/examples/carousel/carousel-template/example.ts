import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCardComponent, GogCarouselComponent, GogCarouselItemDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCardComponent, GogCarouselComponent, GogCarouselItemDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CarouselTemplateExample {
  protected readonly rooms = [
    { name: 'Room 12', beds: 2, price: 48 },
    { name: 'Room 14', beds: 1, price: 36 },
    { name: 'Room 21', beds: 3, price: 64 },
    { name: 'Room 22', beds: 2, price: 52 },
    { name: 'Room 30', beds: 4, price: 80 },
  ];
}
