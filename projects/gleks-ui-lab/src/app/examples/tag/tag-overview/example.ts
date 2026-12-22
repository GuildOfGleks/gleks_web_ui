import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTagComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagOverviewExample {}
