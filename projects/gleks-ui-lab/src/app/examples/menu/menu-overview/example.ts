import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogIconComponent,
  GogMenuComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogMenuComponent,
    GogMenuTriggerDirective,
    GogMenuItemDirective,
    GogIconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuOverviewExample {
  protected readonly lastAction = signal('—');
  protected readonly closes = signal(0);

  protected run(action: string): void {
    this.lastAction.set(action);
  }
}
