import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogAutocompleteComponent,
  GogAutocompleteFooterDirective,
  GogButtonComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAutocompleteComponent, GogAutocompleteFooterDirective, GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AutocompleteComboExample {
  protected readonly cities = signal<readonly string[]>(['Dnipro', 'Kharkiv', 'Kyiv', 'Lviv']);
  protected readonly city = signal<string | null>(null);

  protected add(name: string): void {
    this.cities.update((list) => [...list, name]);
    this.city.set(name);
  }
}
