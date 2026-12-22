import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogBadgeComponent, type GogBadgeVariant, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogBadgeComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BadgeInlineSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly variants: readonly GogBadgeVariant[] = [
    'danger',
    'success',
    'warning',
    'info',
    'neutral',
  ];
}
