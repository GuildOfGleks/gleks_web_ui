import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogButtonComponent,
  GogDescriptionComponent,
  GogDescriptionsComponent,
  GogTagComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogDescriptionComponent, GogDescriptionsComponent, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsContentExample {
  protected readonly contract = { status: 'Active', before: null, leave: 0 };
}
