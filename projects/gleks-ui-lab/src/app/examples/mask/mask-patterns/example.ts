import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogMaskDirective, type GogMask } from '@guildofgleks/ui';

interface PatternDemo {
  readonly label: string;
  readonly mask: GogMask;
  readonly placeholder: string;
}

@Component({
  selector: 'app-example',
  imports: [GogMaskDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskPatternsExample {
  protected readonly patterns: readonly PatternDemo[] = [
    { label: 'Date', mask: '00/00/0000', placeholder: '07/11/2026' },
    { label: 'Postcode', mask: 'a0a 0a0', placeholder: 'K1A 0B1' },
    { label: 'Serial number', mask: '**-****', placeholder: 'A7-90XC' },
    { label: 'Order, with a literal 0', mask: 'N\\0-0000', placeholder: 'N0-1234' },
  ];
}
