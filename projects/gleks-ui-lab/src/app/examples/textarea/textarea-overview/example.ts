import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogTextareaComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTextareaComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextareaOverviewExample {
  protected readonly bio = signal('');
  protected readonly changes = signal(0);
}
