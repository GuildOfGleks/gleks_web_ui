import { ChangeDetectionStrategy, Component, viewChild } from '@angular/core';
import { GogButtonComponent, GogScrollComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogScrollComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ScrollMethodsExample {
  protected readonly scroller = viewChild<GogScrollComponent>('scrollRegion');

  protected readonly items = Array.from({ length: 30 }, (_, i) => `Row ${i + 1}`);
}
