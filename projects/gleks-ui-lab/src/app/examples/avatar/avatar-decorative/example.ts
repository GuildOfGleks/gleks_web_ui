import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogAvatarComponent,
  GogButtonComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogIconComponent,
  GogMenuComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogAvatarComponent,
    GogButtonComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
    GogIconComponent,
    GogMenuComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarDecorativeExample {}
