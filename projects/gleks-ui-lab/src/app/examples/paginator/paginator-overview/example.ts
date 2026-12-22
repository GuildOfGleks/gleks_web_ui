import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogPaginatorComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPaginatorComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginatorOverviewExample {
  protected readonly page = signal(1);
}
