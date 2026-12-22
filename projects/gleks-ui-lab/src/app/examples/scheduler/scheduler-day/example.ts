import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import { GogSchedulerComponent } from '@guildofgleks/ui/scheduler';

interface Booking {
  readonly title: string;
  readonly room: string;
  readonly start: string;
  readonly end: string;
  readonly allDay?: boolean;
  readonly variant?: GogSeverity;
}

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerDayExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');

  protected readonly bookings: readonly Booking[] = [
    {
      title: 'Standup',
      room: 'Atrium',
      start: '2026-10-14T09:00:00Z',
      end: '2026-10-14T09:30:00Z',
    },
    {
      title: 'Design review',
      room: 'Loft',
      start: '2026-10-14T10:00:00Z',
      end: '2026-10-14T11:30:00Z',
      variant: 'info',
    },
    {
      title: 'Hiring panel',
      room: 'Loft',
      start: '2026-10-14T11:00:00Z',
      end: '2026-10-14T12:00:00Z',
      variant: 'warning',
    },
  ];
}
