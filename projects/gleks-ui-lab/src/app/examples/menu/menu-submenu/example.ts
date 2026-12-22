import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogMenuComponent, GogMenuItemDirective, GogMenuTriggerDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuSubmenuExample {
  protected readonly last = signal('none yet');
}
