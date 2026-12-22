import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogCheckboxComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxOverviewExample {
  protected readonly agreed = signal(false);
}
