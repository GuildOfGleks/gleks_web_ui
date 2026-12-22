import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCheckboxComponent, GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxStatesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
