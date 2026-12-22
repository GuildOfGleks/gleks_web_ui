import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogPopoverComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogPopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverSharedExample {
  protected readonly orders = [
    { id: 1041, client: 'Atlas Ltd', total: 1240 },
    { id: 1042, client: 'Borealis', total: 310 },
    { id: 1043, client: 'Cedar & Co', total: 980 },
  ];
  protected readonly current = signal(this.orders[0]);
}
