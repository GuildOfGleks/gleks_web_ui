import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  GogPopoverComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonDirective, GogPopoverTriggerDirective, GogPopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverHeadingExample {}
