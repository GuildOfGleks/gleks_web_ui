import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogDatepickerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerTimeZoneExample {
  protected readonly value = signal<Date | null>(new Date('2026-10-14T13:00:00Z'));
}
