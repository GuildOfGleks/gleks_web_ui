import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ContextMenuComponent,
  GogContextMenuContentDirective,
  GogMenuItemDirective,
  GogButtonDirective,
  IconComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    ContextMenuComponent,
    GogContextMenuContentDirective,
    GogMenuItemDirective,
    GogButtonDirective,
    IconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuOpenAtExample {
  protected readonly last = signal('—');
}
