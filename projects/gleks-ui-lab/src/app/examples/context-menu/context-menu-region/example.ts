import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  ContextMenuComponent,
  GogContextMenuTriggerDirective,
  GogMenuItemDirective,
  PanelComponent,
  ToggleComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    ContextMenuComponent,
    GogContextMenuTriggerDirective,
    GogMenuItemDirective,
    PanelComponent,
    ToggleComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuRegionExample {
  protected readonly disabled = signal(false);
  protected readonly last = signal('—');
}
