import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogDrawerComponent } from '@guildofgleks/ui/drawer';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogDrawerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerModelessExample {
  protected readonly open = signal(false);
}
