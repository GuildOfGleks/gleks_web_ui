import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogAvatarComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAvatarComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AvatarInitialsExample {
  protected readonly names = [
    'Ada King Lovelace',
    'grace hopper',
    'Plato',
    'Émilie du Châtelet',
    '🦊 Fox',
  ];
}
