import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { DatepickerComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [DatepickerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerTimeZoneExample {
  protected readonly value = signal<Date | null>(new Date('2026-10-14T13:00:00Z'));
}
