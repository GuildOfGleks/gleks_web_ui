import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDividerComponent, GogIconName, GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDividerComponent, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DividerInsetExample {
  protected readonly steps: { icon: GogIconName; label: string }[] = [
    { icon: 'success', label: 'Order placed' },
    { icon: 'clock', label: 'Awaiting payment' },
    { icon: 'info', label: 'Preparing shipment' },
  ];
}
