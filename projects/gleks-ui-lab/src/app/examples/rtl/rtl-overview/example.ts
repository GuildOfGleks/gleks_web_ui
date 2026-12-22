import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogButtonToggleGroupComponent,
  GogCheckboxComponent,
  GogTooltipDirective,
  GogInputfieldComponent,
  GogPanelComponent,
  GogProgressbarComponent,
  GogSelectComponent,
  GogSliderComponent,
  GogTagComponent,
  type GogDropdownOption,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonToggleGroupComponent,
    GogInputfieldComponent,
    GogSelectComponent,
    GogCheckboxComponent,
    GogSliderComponent,
    GogProgressbarComponent,
    GogTagComponent,
    GogButtonComponent,
    GogTooltipDirective,
    GogPanelComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RtlOverviewExample {
  protected readonly directions: GogDropdownOption[] = [
    { id: 'ltr', name: 'dir="ltr"' },
    { id: 'rtl', name: 'dir="rtl"' },
  ];

  protected readonly dir = signal('rtl');

  protected readonly branches: GogDropdownOption[] = [
    { id: 'main', name: 'main' },
    { id: 'next', name: 'next' },
    { id: 'v21', name: 'v21' },
  ];

  protected readonly query = signal('');
  protected readonly branch = signal<string | null>('main');
  protected readonly notify = signal(true);
  protected readonly progress = signal(65);
}
