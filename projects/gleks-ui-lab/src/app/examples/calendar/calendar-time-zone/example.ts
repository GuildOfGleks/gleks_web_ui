import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { CalendarComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [CalendarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarTimeZoneExample {
  protected readonly value = signal<Date | null>(new Date('2026-10-14T20:00:00Z'));
}
