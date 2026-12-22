import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogAccordionComponent,
  GogAccordionContentDirective,
  GogAccordionItem,
  GogToggleComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAccordionComponent, GogAccordionContentDirective, GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionMultiExample {
  protected readonly items: GogAccordionItem[] = [
    { id: 'billing', title: 'Billing', body: 'Update your card or billing address.' },
    { id: 'notifications', title: 'Notifications', body: 'Choose which emails you receive.' },
    { id: 'security', title: 'Security', body: 'Manage two-factor authentication and sessions.' },
  ];
  protected readonly multi = signal(false);
  protected readonly openIds = signal<ReadonlySet<string | number>>(new Set());
  protected readonly openList = computed(() => [...this.openIds()].join(', ') || 'none');
}
