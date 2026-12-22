import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogDialogComponent } from '@guildofgleks/ui/dialog';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogDialogComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogMaximizableExample {
  protected readonly open = signal(false);
  protected readonly maximized = signal(false);
}
