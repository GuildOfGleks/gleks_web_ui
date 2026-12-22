import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  PopoverComponent,
  type GogDropdownDirection,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonDirective, GogPopoverTriggerDirective, PopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverDirectionExample {
  protected readonly directions: readonly GogDropdownDirection[] = ['auto', 'down', 'up'];
}
