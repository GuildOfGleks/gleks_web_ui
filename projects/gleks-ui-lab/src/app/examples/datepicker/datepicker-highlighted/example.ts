import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [GogDatepickerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DatepickerHighlightedExample {
  protected readonly october = new Date(2026, 9, 1);
  protected readonly isBusy = (date: Date): boolean => date.getDay() === 2;
}
