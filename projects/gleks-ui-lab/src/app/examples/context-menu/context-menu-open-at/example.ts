import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogMenuItemDirective,
  GogButtonDirective,
  GogIconComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogMenuItemDirective,
    GogButtonDirective,
    GogIconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuOpenAtExample {
  protected readonly last = signal('—');
}
