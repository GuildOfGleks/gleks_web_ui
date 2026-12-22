import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogVariant } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonPressExample {
  protected readonly variants: readonly GogVariant[] = ['primary', 'secondary', 'outline', 'ghost'];
}
