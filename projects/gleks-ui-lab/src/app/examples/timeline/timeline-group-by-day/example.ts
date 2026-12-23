import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTimelineComponent, type GogIconName, type GogSeverity } from '@guildofgleks/ui';

interface OrderEvent {
  readonly title: string;
  readonly date?: string;
  readonly description?: string;
  readonly variant?: GogSeverity;
  readonly icon?: GogIconName;
}

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineGroupByDayExample {
  protected readonly order: readonly OrderEvent[] = [
    { title: 'Order placed', date: '2026-12-21T08:12:00Z', description: 'Three items, €148.00' },
    { title: 'Payment received', date: '2026-12-21T08:13:00Z', variant: 'success', icon: 'check' },
    {
      title: 'Label rejected by the carrier',
      date: '2026-12-22T13:40:00Z',
      description: 'The address has no postcode, so the parcel waits at the warehouse.',
      variant: 'danger',
      icon: 'close',
    },
    { title: 'Address corrected', date: '2026-12-22T16:05:00Z', variant: 'info', icon: 'info' },
    { title: 'Sent', date: '2026-12-23T07:30:00Z' },
  ];
}
