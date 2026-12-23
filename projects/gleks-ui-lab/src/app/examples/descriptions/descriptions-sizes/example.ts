import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDescriptionComponent, GogDescriptionsComponent, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDescriptionComponent, GogDescriptionsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
}
