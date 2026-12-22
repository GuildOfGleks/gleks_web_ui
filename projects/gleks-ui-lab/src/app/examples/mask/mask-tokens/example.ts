import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogMaskDirective, type GogMaskTokens } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMaskDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskTokensExample {
  protected readonly tokens: GogMaskTokens = { H: /[0-9a-f]/i };
}
