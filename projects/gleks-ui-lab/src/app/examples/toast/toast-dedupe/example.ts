import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GogButtonComponent, ToastService } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastDedupeExample {
  private readonly toasts = inject(ToastService);

  private count = 0;

  protected save(): void {
    this.count += 1;
    // The message changes every time, so the default key would differ: name one.
    this.toasts.info(`Saving draft… (${this.count})`, { dedupeKey: 'draft' });
  }
}
