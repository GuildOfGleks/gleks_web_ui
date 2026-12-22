import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  GogIconComponent,
  GogPopoverComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonDirective, GogPopoverTriggerDirective, GogIconComponent, GogPopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverOverviewExample {}
