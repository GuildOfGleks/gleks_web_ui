import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSize } from '@guildofgleks/ui';
import { GogCalendarComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogCalendarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CalendarSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
