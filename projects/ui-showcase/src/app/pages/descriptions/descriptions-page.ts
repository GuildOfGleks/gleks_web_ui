import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogDescriptionComponent,
  GogDescriptionsComponent,
  GogPanelComponent,
  GogPanelHeaderDirective,
  GogTagComponent,
  type GogDescriptionsLabelPosition,
  type GogSize,
} from '@guildofgleks/ui';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

interface Employee {
  readonly name: string;
  readonly department: string;
  readonly position: string;
  readonly hired: string;
  readonly leave: number;
  readonly status: string;
  readonly phone: string | null;
  readonly email: string;
  readonly address: string;
}

@Component({
  selector: 'app-descriptions-page',
  imports: [
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
    GogButtonComponent,
    GogDescriptionComponent,
    GogDescriptionsComponent,
    GogPanelComponent,
    GogPanelHeaderDirective,
    GogTagComponent,
  ],
  templateUrl: './descriptions-page.html',
  styleUrl: './descriptions-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly positions: readonly GogDescriptionsLabelPosition[] = ['beside', 'above'];

  private readonly employee: Employee = {
    name: 'Mila Horvat',
    department: 'Finance and administration',
    position: 'Lead accountant',
    hired: '14 March 2019',
    leave: 0,
    status: 'Active',
    phone: null,
    email: 'm.horvat@gleks.example',
    address: '12 Harbour Street, third floor, entrance from the yard, Rijeka 51000, Croatia',
  };

  protected readonly loading = signal(false);
  /** As a page has it: nothing until the server has answered. */
  protected readonly person = computed(() => (this.loading() ? undefined : this.employee));
}
