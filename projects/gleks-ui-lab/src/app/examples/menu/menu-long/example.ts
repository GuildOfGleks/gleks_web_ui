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
export class MenuLongExample {
  protected readonly branches = Array.from({ length: 24 }, (_, i) => `release/21.${i}.x`);
  protected readonly moved = signal('—');
}
