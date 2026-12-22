import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogCheckboxComponent, GogCheckboxIconDirective, GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent, GogCheckboxIconDirective, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxIconExample {
  protected readonly starred = signal(true);
}
