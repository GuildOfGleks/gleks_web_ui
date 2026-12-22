import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  IconComponent,
  PopoverComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonDirective, GogPopoverTriggerDirective, IconComponent, PopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverOverviewExample {}
