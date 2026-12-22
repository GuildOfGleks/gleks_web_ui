import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogDialogComponent, GogDialogFooterDirective } from '@guildofgleks/ui/dialog';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogDialogComponent, GogDialogFooterDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogFooterExample {
  protected readonly open = signal(false);
  protected readonly terms = Array.from({ length: 30 }, (_, i) => `${i + 1}. One more term.`);
}
