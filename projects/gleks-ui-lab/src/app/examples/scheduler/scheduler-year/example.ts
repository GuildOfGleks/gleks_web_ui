import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import { GogSchedulerComponent } from '@guildofgleks/ui/scheduler';

interface Booking {
  readonly title: string;
  readonly start: Date | string;
  readonly end: Date | string;
  readonly allDay?: boolean;
  readonly variant?: GogSeverity;
}

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerYearExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');
  protected readonly bookings: readonly Booking[] = [
    { title: 'Kick-off', start: '2026-02-03T09:00:00Z', end: '2026-02-03T10:00:00Z' },
    { title: 'Audit', start: '2026-05-11T00:00:00Z', end: '2026-05-16T00:00:00Z', allDay: true },
    { title: 'Design review', start: '2026-10-14T10:00:00Z', end: '2026-10-14T11:30:00Z' },
    { title: 'Release', start: '2026-10-15T14:00:00Z', end: '2026-10-15T16:00:00Z' },
  ];
}
