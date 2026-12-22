import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogPicklistComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPicklistComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PicklistStringsExample {
  protected readonly cities = ['Dnipro', 'Kharkiv', 'Kyiv', 'Lviv', 'Odesa'];
}
