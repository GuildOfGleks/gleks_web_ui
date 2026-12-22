import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonComponent,
  GogInputGroupComponent,
  GogInputfieldComponent,
  type GogSize,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogInputGroupComponent, GogInputfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
}
