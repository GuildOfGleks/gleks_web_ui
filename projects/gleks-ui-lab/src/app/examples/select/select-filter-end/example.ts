import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogDropdownFilterEndDirective,
  GogIconComponent,
  GogSelectComponent,
} from '@guildofgleks/ui';

const CITIES = ['Bergen', 'Kyiv', 'Lisbon', 'Lviv', 'Oslo', 'Porto', 'Rijeka', 'Zagreb'];

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogDropdownFilterEndDirective,
    GogIconComponent,
    GogSelectComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectFilterEndExample {
  protected readonly reversed = signal(false);
  protected readonly cities = computed(() => (this.reversed() ? [...CITIES].reverse() : CITIES));
  protected readonly value = signal<string | null>(null);
}
