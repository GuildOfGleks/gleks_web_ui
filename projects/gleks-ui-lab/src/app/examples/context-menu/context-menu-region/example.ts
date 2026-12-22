import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogContextMenuComponent,
  GogContextMenuTriggerDirective,
  GogMenuItemDirective,
  GogPanelComponent,
  GogToggleComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogContextMenuComponent,
    GogContextMenuTriggerDirective,
    GogMenuItemDirective,
    GogPanelComponent,
    GogToggleComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuRegionExample {
  protected readonly disabled = signal(false);
  protected readonly last = signal('—');
}
