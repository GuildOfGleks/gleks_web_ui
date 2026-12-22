import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogMenubarComponent,
  GogMenubarItemDirective,
  GogSliderComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogMenuComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
    GogMenubarComponent,
    GogMenubarItemDirective,
    GogSliderComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenubarFoldedExample {
  protected readonly width = signal(200);
  protected readonly last = signal('none yet');
}
