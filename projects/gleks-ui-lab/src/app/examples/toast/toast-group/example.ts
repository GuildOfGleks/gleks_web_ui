import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { GogButtonComponent, ToastService } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToastGroupExample {
  protected readonly toasts = inject(ToastService);

  protected upload(): void {
    for (const file of ['a.png', 'b.png']) {
      this.toasts.success(`${file} uploaded`, { group: 'upload', isSticky: true });
    }
    this.toasts.error('It is over 10 MB.', {
      title: 'c.png was not uploaded',
      group: 'upload',
      isSticky: true,
    });
  }

  protected other(): void {
    this.toasts.info('A new version is available.', { isSticky: true });
  }
}
