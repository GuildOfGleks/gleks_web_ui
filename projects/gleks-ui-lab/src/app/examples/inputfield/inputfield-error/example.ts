import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogInputfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogInputfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputfieldErrorExample {
  protected readonly username = signal('');
}
