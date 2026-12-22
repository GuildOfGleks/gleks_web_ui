import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCalendarComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogCalendarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarLocaleExample {}
