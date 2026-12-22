import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSchedulerComponent } from '@guildofgleks/ui/scheduler';

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerTimeZoneExample {
  protected readonly date = new Date('2026-10-14T13:00:00Z');
  protected readonly bookings = [
    { title: 'Global sync', start: '2026-10-14T13:00:00Z', end: '2026-10-14T14:00:00Z' },
  ];
}
