import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogCheckboxComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxBindingExample {
  protected readonly subscribed = signal(false);
  protected readonly changes = signal(0);
}
