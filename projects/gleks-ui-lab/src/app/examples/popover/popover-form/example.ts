import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  IconComponent,
  InputfieldComponent,
  PopoverComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonDirective,
    GogPopoverTriggerDirective,
    IconComponent,
    InputfieldComponent,
    PopoverComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverFormExample {
  protected readonly note = signal('Leave at the door');
}
