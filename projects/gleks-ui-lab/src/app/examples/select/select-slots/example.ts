import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogDropdownChevronDirective,
  GogIconComponent,
  GogSelectComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDropdownChevronDirective, GogIconComponent, GogSelectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectSlotsExample {
  protected readonly sortOrders = [
    { id: 'newest', name: 'Newest first' },
    { id: 'oldest', name: 'Oldest first' },
  ];
  protected readonly frameworks = [
    { id: 'angular', name: 'Angular' },
    { id: 'react', name: 'React' },
    { id: 'vue', name: 'Vue' },
    { id: 'svelte', name: 'Svelte' },
  ];
}
