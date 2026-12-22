import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { ConfirmService } from '@guildofgleks/ui/dialog';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogConfirmAnchorExample {
  private readonly confirm = inject(ConfirmService);
  protected readonly rows = signal(['Atlas', 'Borealis', 'Cedar']);

  protected async remove(event: Event, row: string): Promise<void> {
    if (await this.confirm.ask({ title: `Delete ${row}?`, severity: 'danger', anchor: event })) {
      this.rows.update((rows) => rows.filter((other) => other !== row));
    }
  }
}
