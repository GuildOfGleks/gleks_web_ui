import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogToggleComponent, GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ToggleStatesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
