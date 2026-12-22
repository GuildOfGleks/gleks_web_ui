import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogSchedulerComponent,
  type GogSchedulerEventChange,
  type GogSchedulerEventClick,
  type GogSchedulerSlot,
} from '@guildofgleks/ui/scheduler';

interface Booking {
  readonly title: string;
  readonly start: Date;
  readonly end: Date;
  readonly allDay?: boolean;
}

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerEditingExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');
  protected readonly last = signal('No edits yet');

  protected readonly bookings = signal<readonly Booking[]>([
    {
      title: 'Design review',
      start: new Date('2026-10-14T10:00:00Z'),
      end: new Date('2026-10-14T11:30:00Z'),
    },
    {
      title: 'Release',
      start: new Date('2026-10-15T14:00:00Z'),
      end: new Date('2026-10-15T16:00:00Z'),
    },
  ]);

  protected create({ start, end, allDay }: GogSchedulerSlot): void {
    this.bookings.update((list) => [...list, { title: 'New event', start, end, allDay }]);
    this.last.set('gogEventCreate');
  }

  protected remove({ event }: GogSchedulerEventClick<Booking>): void {
    this.bookings.update((list) => list.filter((booking) => booking !== event));
    this.last.set(`gogEventDelete: ${event.title}`);
  }

  protected change({ event, change, start, end }: GogSchedulerEventChange<Booking>): void {
    this.bookings.update((list) =>
      list.map((booking) => (booking === event ? { ...booking, start, end } : booking)),
    );
    this.last.set(`gogEventChange (${change}): ${event.title}`);
  }
}
