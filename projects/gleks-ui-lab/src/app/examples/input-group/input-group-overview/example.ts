import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogInputGroupComponent,
  GogInputfieldComponent,
  GogSelectComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogInputGroupComponent, GogInputfieldComponent, GogSelectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupOverviewExample {
  protected readonly codes = ['+380', '+49', '+1'];
  protected readonly code = signal<string | null>('+380');
}
