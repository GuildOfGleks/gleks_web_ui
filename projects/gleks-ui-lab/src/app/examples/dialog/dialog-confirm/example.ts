import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { ConfirmService } from '@guildofgleks/ui/dialog';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogConfirmExample {
  private readonly confirm = inject(ConfirmService);
  protected readonly answer = signal('none yet');

  protected async remove(): Promise<void> {
    const yes = await this.confirm.ask({
      title: 'Delete the order?',
      description: 'This cannot be undone.',
      confirmText: 'Delete',
      icon: 'trash',
      severity: 'danger',
    });
    this.answer.set(String(yes));
  }

  /** While `action` runs, the button is loading and the dialog cannot be closed. */
  protected async removeSlowly(): Promise<void> {
    const yes = await this.confirm.ask({
      title: 'Delete the order?',
      confirmText: 'Delete',
      severity: 'danger',
      action: () => new Promise<void>((resolve) => setTimeout(resolve, 1200)),
    });
    this.answer.set(String(yes));
  }
}
