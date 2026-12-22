import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogDrawerComponent, type GogDrawerSide } from '@guildofgleks/ui/drawer';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogDrawerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerSidesExample {
  protected readonly sides: readonly GogDrawerSide[] = ['start', 'end', 'top', 'bottom'];
  protected readonly side = signal<GogDrawerSide>('end');
  protected readonly open = signal(false);

  protected show(side: GogDrawerSide): void {
    this.side.set(side);
    this.open.set(true);
  }
}
