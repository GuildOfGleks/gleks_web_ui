import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogInputfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogInputfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputfieldOverviewExample {
  protected readonly name = signal('');
  protected readonly changes = signal(0);
}
