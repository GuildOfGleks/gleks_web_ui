import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogEmptyStateComponent,
  GogEmptyStateMediaDirective,
  GogCardComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCardComponent, GogEmptyStateComponent, GogEmptyStateMediaDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateMediaExample {}
