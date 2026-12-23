import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import {
  GogDescriptionComponent,
  GogDescriptionsComponent,
  GogPanelComponent,
  GogPanelHeaderDirective,
  GogToggleComponent,
} from '@guildofgleks/ui';

const EMPLOYEE = {
  name: 'Mila Horvat',
  department: 'Finance and administration',
  hired: '14 March 2019',
  email: 'm.horvat@gleks.example',
};

@Component({
  selector: 'app-example',
  imports: [
    GogDescriptionComponent,
    GogDescriptionsComponent,
    GogPanelComponent,
    GogPanelHeaderDirective,
    GogToggleComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsLoadingExample {
  protected readonly loading = signal(true);
  /** Nothing until the server has answered, as on a real page. */
  protected readonly person = computed(() => (this.loading() ? undefined : EMPLOYEE));
}
