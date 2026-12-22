import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { type GogSeverity } from '@guildofgleks/ui';
import { GogSchedulerComponent, type GogSchedulerEventChange } from '@guildofgleks/ui/scheduler';

interface Room {
  readonly id: string;
  readonly name: string;
}

interface Booking {
  readonly title: string;
  /** One room, several, or none yet. */
  readonly room: string | readonly string[] | null;
  readonly start: Date | string;
  readonly end: Date | string;
  readonly allDay?: boolean;
  readonly variant?: GogSeverity;
}

const ROOMS: readonly Room[] = [
  { id: 'atrium', name: 'Atrium' },
  { id: 'loft', name: 'Loft' },
  { id: 'ops', name: 'Ops room' },
];

const BOOKINGS: readonly Booking[] = [
  {
    title: 'Standup',
    room: 'atrium',
    start: '2026-10-14T09:00:00Z',
    end: '2026-10-14T09:30:00Z',
  },
  {
    title: 'Design review',
    room: 'loft',
    start: '2026-10-14T10:00:00Z',
    end: '2026-10-14T11:30:00Z',
    variant: 'info',
  },
  {
    title: 'All hands',
    room: ['atrium', 'loft'],
    start: '2026-10-14T13:00:00Z',
    end: '2026-10-14T14:00:00Z',
  },
  {
    title: 'Interview',
    room: null,
    start: '2026-10-14T15:00:00Z',
    end: '2026-10-14T16:00:00Z',
    variant: 'danger',
  },
  {
    title: 'Repainting',
    room: 'ops',
    start: '2026-10-15T00:00:00Z',
    end: '2026-10-19T00:00:00Z',
    allDay: true,
  },
];

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerResourcesExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');
  protected readonly rooms = ROOMS;
  protected readonly bookings = signal(BOOKINGS);
  protected readonly last = signal('nothing moved yet');

  /** Moves the booking, and in its list of rooms puts the new one where the old one was. */
  protected change(change: GogSchedulerEventChange<Booking, Room>): void {
    const { event, start, end, resource, previousResource } = change;
    this.bookings.update((list) =>
      list.map((booking) => {
        if (booking !== event) return booking;
        if (resource === undefined) return { ...booking, start, end };
        const rooms = [booking.room ?? []].flat().filter((id) => id !== previousResource?.id);
        return { ...booking, start, end, room: resource ? [...rooms, resource.id] : rooms };
      }),
    );
    this.last.set(
      `${event.title}: ${previousResource?.name ?? 'no room'} → ${resource?.name ?? 'no room'}`,
    );
  }
}
