import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import {
  GogSchedulerComponent,
  type GogSchedulerEventClick,
  type GogSchedulerRange,
  type GogSchedulerSlot,
  type GogSchedulerView,
} from '@guildofgleks/ui/scheduler';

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
export class SchedulerOverviewExample {
  protected readonly view = signal<GogSchedulerView>('week');
  protected readonly date = signal<Date | null>(new Date('2026-10-14T12:00:00Z'));
  protected readonly last = signal('—');

  protected readonly bookings: readonly Booking[] = [
    {
      title: 'Offsite',
      room: 'Lakeside',
      start: '2026-10-12T00:00:00Z',
      end: '2026-10-14T00:00:00Z',
      allDay: true,
    },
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

  protected onEvent(click: GogSchedulerEventClick<Booking>): void {
    this.last.set(`gogEventClick: ${click.event.title}`);
  }

  protected onSlot(slot: GogSchedulerSlot): void {
    this.last.set(`gogSlotClick: ${slot.start.toISOString()}`);
  }

  protected onRange(range: GogSchedulerRange): void {
    this.last.set(`gogRangeChange: ${range.view} from ${range.start.toISOString()}`);
  }
}
