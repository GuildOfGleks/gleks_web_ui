import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogCheckboxComponent,
  GogPanelFooterDirective,
  GogPanelHeaderDirective,
  GogPanelComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogCheckboxComponent,
    GogPanelFooterDirective,
    GogPanelHeaderDirective,
    GogPanelComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelCollapsibleExample {
  protected readonly notificationsOpen = signal(true);
  protected readonly securityOpen = signal(false);
  protected readonly billingOpen = signal(true);

  protected readonly emailDigest = signal(true);
  protected readonly pushAlerts = signal(false);
}
