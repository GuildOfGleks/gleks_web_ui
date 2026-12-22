import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonOverviewExample {
  protected readonly clicks = signal(0);

  protected onClick(): void {
    this.clicks.update((count) => count + 1);
  }
}
