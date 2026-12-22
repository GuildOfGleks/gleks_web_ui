import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogCalendarComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogCalendarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarMultipleExample {
  protected readonly october = new Date(2026, 9, 1);
  protected readonly days = signal<readonly Date[]>([
    new Date(2026, 9, 6),
    new Date(2026, 9, 8),
    new Date(2026, 9, 15),
  ]);
}
