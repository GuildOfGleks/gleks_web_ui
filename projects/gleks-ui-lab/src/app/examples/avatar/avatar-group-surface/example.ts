import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogAvatarComponent,
  GogAvatarGroupComponent,
  GogCardComponent,
  GogCardHeaderDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAvatarComponent, GogAvatarGroupComponent, GogCardComponent, GogCardHeaderDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarGroupSurfaceExample {
  protected readonly people = ['Ana Petrova', 'Jonas Berg', 'Lea Novak', 'Tomas Ruiz'];
}
