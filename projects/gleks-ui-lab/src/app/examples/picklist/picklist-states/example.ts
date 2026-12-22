import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogPicklistComponent, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPicklistComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PicklistStatesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly cities = ['Dnipro', 'Kharkiv', 'Kyiv', 'Lviv', 'Odesa'];
}
