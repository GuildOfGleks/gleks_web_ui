import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogNumberfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogNumberfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldSteppingExample {
  protected readonly quantity = signal<number | null>(3);
}
