import { ChangeDetectionStrategy, Component } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import { GogSchedulerEventDirective, GogSchedulerComponent } from '@guildofgleks/ui/scheduler';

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
  imports: [GogSchedulerEventDirective, GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerTemplateExample {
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
      title: 'Release',
      room: 'Ops',
      start: '2026-10-15T14:00:00Z',
      end: '2026-10-15T16:00:00Z',
      variant: 'success',
    },
    {
      title: 'Incident review',
      room: 'Ops',
      start: '2026-10-16T15:00:00Z',
      end: '2026-10-16T16:00:00Z',
      variant: 'danger',
    },
  ];
}
