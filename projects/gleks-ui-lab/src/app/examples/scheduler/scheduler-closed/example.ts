import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import {
  GogSchedulerComponent,
  type GogSchedulerBlocked,
  type GogSchedulerEventChange,
  type GogSchedulerPlace,
  type GogSchedulerSlot,
  type GogSchedulerWorkingHours,
} from '@guildofgleks/ui/scheduler';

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
export class SchedulerClosedExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');
  protected readonly bookings = signal<readonly Booking[]>([
    { title: 'Standup', start: '2026-10-14T09:00:00Z', end: '2026-10-14T09:30:00Z' },
    {
      title: 'Release',
      start: '2026-10-16T14:00:00Z',
      end: '2026-10-16T16:00:00Z',
      variant: 'success',
    },
  ]);

  /** 0 is Sunday. A break would be two entries for the same days. */
  protected readonly workingHours: readonly GogSchedulerWorkingHours[] = [
    { days: [1, 2, 3, 4, 5], start: '08:00', end: '18:00' },
  ];
  protected readonly blocked: readonly GogSchedulerBlocked[] = [
    {
      start: new Date('2026-10-14T12:00:00Z'),
      end: new Date('2026-10-14T13:00:00Z'),
      label: 'Lunch',
    },
    {
      start: new Date('2026-10-15T00:00:00Z'),
      end: new Date('2026-10-16T00:00:00Z'),
      label: 'Public holiday',
    },
  ];
  protected readonly canPlace = ({ event }: GogSchedulerPlace<Booking>): boolean =>
    event?.title !== 'Release';

  protected change({ event, start, end }: GogSchedulerEventChange<Booking>): void {
    this.bookings.update((list) =>
      list.map((booking) => (booking === event ? { ...booking, start, end } : booking)),
    );
  }

  protected create({ start, end, allDay }: GogSchedulerSlot): void {
    this.bookings.update((list) => [...list, { title: 'New event', start, end, allDay }]);
  }
}
