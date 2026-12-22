import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogCollapsibleComponent,
  GogCollapsibleContentDirective,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogCollapsibleComponent, GogCollapsibleContentDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CollapsibleExternalExample {
  protected readonly open = signal(false);
}
