import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  GogPopoverComponent,
  type GogDropdownDirection,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonDirective, GogPopoverTriggerDirective, GogPopoverComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverDirectionExample {
  protected readonly directions: readonly GogDropdownDirection[] = ['auto', 'down', 'up'];
}
