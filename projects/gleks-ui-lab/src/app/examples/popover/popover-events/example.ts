import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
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
export class PopoverEventsExample {
  protected readonly log = signal<readonly string[]>([]);

  protected record(line: string): void {
    this.log.update((lines) => [line, ...lines].slice(0, 4));
  }
}
