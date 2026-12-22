import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { GogSchedulerComponent, type GogSchedulerRange } from '@guildofgleks/ui/scheduler';

interface Booking {
  readonly title: string;
  readonly start: Date;
  readonly end: Date;
}

const HOUR = 60 * 60 * 1000;

@Component({
  selector: 'app-example',
  imports: [GogSchedulerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SchedulerLoadingExample {
  protected readonly date = new Date('2026-10-14T12:00:00Z');
  protected readonly bookings = signal<readonly Booking[]>([]);
  protected readonly loading = signal(false);

  private timer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Stands in for a request: every period gets its events 900ms after it is drawn. */
  protected load(range: GogSchedulerRange): void {
    clearTimeout(this.timer);
    this.loading.set(true);
    this.timer = setTimeout(() => {
      const at = (day: number, hour: number) =>
        new Date(range.start.getTime() + (day * 24 + hour) * HOUR);
      this.bookings.set([
        { title: 'Standup', start: at(1, 9), end: at(1, 10) },
        { title: 'Planning', start: at(2, 11), end: at(2, 13) },
        { title: 'Retro', start: at(5, 15), end: at(5, 16) },
      ]);
      this.loading.set(false);
    }, 900);
  }
}
