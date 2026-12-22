import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonOverviewExample {
  protected readonly last = signal('none yet');
}
