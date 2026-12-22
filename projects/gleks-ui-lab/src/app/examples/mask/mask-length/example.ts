import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogMaskDirective, type GogMaskState } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMaskDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskLengthExample {
  protected readonly cardMask = ['0000 0000 0000 0000', '0000 0000 0000 0000 000'];
  protected readonly card = signal<GogMaskState | null>(null);
}
