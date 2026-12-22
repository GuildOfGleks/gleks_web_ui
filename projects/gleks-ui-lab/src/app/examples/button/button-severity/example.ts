import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogSeverity, GogVariant } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonSeverityExample {
  protected readonly variants: readonly GogVariant[] = ['primary', 'secondary', 'outline', 'ghost'];
  protected readonly severities: readonly GogSeverity[] = ['success', 'danger', 'warning', 'info'];
}
