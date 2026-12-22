import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogEmptyStateComponent,
  GogEmptyStateActionsDirective,
  GogButtonComponent,
  GogCardComponent,
  GogInputfieldComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogCardComponent,
    GogEmptyStateComponent,
    GogEmptyStateActionsDirective,
    GogInputfieldComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateSearchExample {
  private readonly invoices = ['INV-1041 Acme', 'INV-1042 Globex', 'INV-1043 Initech'];
  protected readonly query = signal('');
  protected readonly matches = computed(() => {
    const query = this.query().trim().toLowerCase();
    return this.invoices.filter((invoice) => invoice.toLowerCase().includes(query));
  });
}
