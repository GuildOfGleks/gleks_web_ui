import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogMenubarComponent,
  GogMenubarItemDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    RouterLink,
    GogMenuComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
    GogMenubarComponent,
    GogMenubarItemDirective,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenubarLinksExample {}
