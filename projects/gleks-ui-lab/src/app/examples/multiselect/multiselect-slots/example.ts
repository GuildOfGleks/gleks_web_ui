import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogMultiselectComponent,
  GogDropdownChevronDirective,
  GogMultiselectClearIconDirective,
  GogIconComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogMultiselectComponent,
    GogDropdownChevronDirective,
    GogMultiselectClearIconDirective,
    GogIconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MultiselectSlotsExample {
  protected readonly frameworks = [
    { id: 'angular', name: 'Angular' },
    { id: 'react', name: 'React' },
    { id: 'vue', name: 'Vue' },
    { id: 'svelte', name: 'Svelte' },
  ];
}
