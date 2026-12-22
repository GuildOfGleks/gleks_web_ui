import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSelectComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSelectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectStringsExample {
  protected readonly city = signal<string | null>('Lviv');
  protected readonly rows = signal<number | null>(25);
}
