import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogInputfieldComponent } from '@guildofgleks/ui';
import { GogDialogComponent, GogDialogFooterDirective } from '@guildofgleks/ui/dialog';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogDialogComponent,
    GogDialogFooterDirective,
    GogInputfieldComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogWindowExample {
  protected readonly open = signal(false);
  protected readonly name = signal('Atlas');
}
