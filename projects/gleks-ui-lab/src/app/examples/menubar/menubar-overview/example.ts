import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogIconComponent,
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogMenubarComponent,
  GogMenubarItemDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogIconComponent,
    GogMenuComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
    GogMenubarComponent,
    GogMenubarItemDirective,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenubarOverviewExample {
  protected readonly last = signal('none yet');
}
