import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogCheckboxComponent, GogSelectComponent } from '@guildofgleks/ui';
import { GogDrawerComponent, GogDrawerFooterDirective } from '@guildofgleks/ui/drawer';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogCheckboxComponent,
    GogDrawerComponent,
    GogDrawerFooterDirective,
    GogSelectComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DrawerFooterExample {
  protected readonly open = signal(false);
  protected readonly city = signal<string | null>(null);
  protected readonly cities = ['Kyiv', 'Lviv', 'Odesa'];
  protected readonly statuses = Array.from({ length: 24 }, (_, i) => `Status ${i + 1}`);
}
