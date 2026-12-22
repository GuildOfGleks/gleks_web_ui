import { ChangeDetectionStrategy, Component } from '@angular/core';
import { formatMask } from '@guildofgleks/ui';
import { GogColumn, GogColumnBodyDirective, GogTableComponent } from '@guildofgleks/ui/table';

@Component({
  selector: 'app-example',
  imports: [GogColumn, GogColumnBodyDirective, GogTableComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskFormatExample {
  protected readonly contacts = [
    { name: 'Ada', phone: '380501234567' },
    { name: 'Grace', phone: '380671112233' },
    { name: 'Linus', phone: '3804412' },
  ];

  protected phone(raw: string): string {
    return formatMask(raw, '+00 (000) 000-00-00');
  }
}
