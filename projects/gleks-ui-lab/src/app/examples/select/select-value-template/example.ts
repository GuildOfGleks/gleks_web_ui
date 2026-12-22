import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogDropdownOptionDirective,
  GogDropdownValueDirective,
  GogSelectComponent,
  GogTagComponent,
  type GogTagVariant,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogDropdownOptionDirective,
    GogDropdownValueDirective,
    GogSelectComponent,
    GogTagComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectValueTemplateExample {
  protected readonly statuses: readonly { id: string; name: string; variant: GogTagVariant }[] = [
    { id: 'new', name: 'New', variant: 'info' },
    { id: 'paid', name: 'Paid', variant: 'success' },
    { id: 'late', name: 'Overdue', variant: 'danger' },
  ];
  protected readonly status = signal<string | null>('paid');
}
