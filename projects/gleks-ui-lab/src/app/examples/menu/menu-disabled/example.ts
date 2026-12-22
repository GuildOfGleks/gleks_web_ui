import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogMenuComponent,
  GogToggleComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogMenuComponent,
    GogMenuTriggerDirective,
    GogMenuItemDirective,
    GogToggleComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuDisabledExample {
  protected readonly isLocked = signal(true);
  protected readonly lastAction = signal('—');

  protected run(action: string): void {
    this.lastAction.set(action);
  }
}
