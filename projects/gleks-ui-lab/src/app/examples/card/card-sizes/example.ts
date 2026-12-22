import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCardComponent, GogCardHeaderDirective, GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCardComponent, GogCardHeaderDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CardSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
