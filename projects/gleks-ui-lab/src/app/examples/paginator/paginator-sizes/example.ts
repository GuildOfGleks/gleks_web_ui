import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSize, GogPaginatorComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPaginatorComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginatorSizesExample {
  protected readonly sizes: GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
}
