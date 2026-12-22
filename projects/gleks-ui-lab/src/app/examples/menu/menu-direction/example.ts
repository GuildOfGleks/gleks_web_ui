import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogMenuComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogMenuComponent, GogMenuTriggerDirective, GogMenuItemDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuDirectionExample {
  protected readonly picked = signal('—');
}
