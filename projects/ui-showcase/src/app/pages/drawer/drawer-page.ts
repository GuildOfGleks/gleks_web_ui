import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonDirective, GogCheckboxComponent, GogSelectComponent } from '@guildofgleks/ui';
import { GogDialogComponent } from '@guildofgleks/ui/dialog';
import {
  GogDrawerComponent,
  GogDrawerFooterDirective,
  type GogDrawerSide,
} from '@guildofgleks/ui/drawer';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-drawer-page',
  imports: [
    GogButtonDirective,
    GogCheckboxComponent,
    GogDialogComponent,
    GogDrawerComponent,
    GogDrawerFooterDirective,
    GogSelectComponent,
    DocPage,
    DocSection,
  ],
  templateUrl: './drawer-page.html',
  styleUrl: './drawer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerPage {
  protected readonly sides: readonly GogDrawerSide[] = ['start', 'end', 'top', 'bottom'];
  protected readonly side = signal<GogDrawerSide>('end');
  protected readonly sideOpen = signal(false);

  protected readonly filtering = signal(false);
  protected readonly city = signal<string | null>(null);
  protected readonly cities = ['Kyiv', 'Lviv', 'Odesa'];
  protected readonly statuses = Array.from({ length: 24 }, (_, i) => `Status ${i + 1}`);
  protected readonly confirming = signal(false);

  protected readonly notesOpen = signal(false);

  protected show(side: GogDrawerSide): void {
    this.side.set(side);
    this.sideOpen.set(true);
  }
}
