import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonDirective,
  GogPopoverTriggerDirective,
  GogIconComponent,
  GogInputfieldComponent,
  GogPopoverComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonDirective,
    GogPopoverTriggerDirective,
    GogIconComponent,
    GogInputfieldComponent,
    GogPopoverComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PopoverFormExample {
  protected readonly note = signal('Leave at the door');
}
