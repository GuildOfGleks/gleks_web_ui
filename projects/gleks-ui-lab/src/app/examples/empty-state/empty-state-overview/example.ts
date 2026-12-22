import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogEmptyStateComponent,
  GogEmptyStateActionsDirective,
  GogButtonComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogEmptyStateComponent, GogEmptyStateActionsDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateOverviewExample {}
