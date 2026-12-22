import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, GogTooltipDirective, GogToggleComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogTooltipDirective, GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TooltipDismissExample {
  protected readonly muted = signal(false);
}
