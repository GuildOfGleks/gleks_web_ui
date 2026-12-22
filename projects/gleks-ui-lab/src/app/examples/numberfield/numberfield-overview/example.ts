import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogNumberfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogNumberfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldOverviewExample {
  protected readonly amount = signal<number | null>(1234.5);
}
