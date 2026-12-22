import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogBadgeDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogBadgeDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeZeroExample {
  protected readonly count = signal(3);
  protected readonly hidden = signal(false);

  protected add(): void {
    this.count.update((value) => value + 1);
  }

  protected remove(): void {
    this.count.update((value) => Math.max(0, value - 1));
  }
}
