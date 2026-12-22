import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogPaginatorComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPaginatorComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginatorStatesExample {}
