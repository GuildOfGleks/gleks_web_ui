import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogDropdownOption,
  GogPanelHeaderDirective,
  GogPanelComponent,
  GogSelectComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPanelHeaderDirective, GogPanelComponent, GogSelectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelOverlayExample {
  protected readonly timezones: GogDropdownOption[] = [
    { id: 'utc', name: 'UTC' },
    { id: 'cet', name: 'Central European Time' },
    { id: 'eet', name: 'Eastern European Time' },
    { id: 'pst', name: 'Pacific Standard Time' },
  ];

  protected readonly plain = signal<string | number | null>(null);
  protected readonly inCollapsible = signal<string | number | null>(null);

  protected readonly regionalOpen = signal(true);
}
