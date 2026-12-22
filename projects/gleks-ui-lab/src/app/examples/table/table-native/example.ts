import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTagComponent } from '@guildofgleks/ui';
import { GogTableDirective } from '@guildofgleks/ui/table';

@Component({
  selector: 'app-example',
  imports: [GogTableDirective, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableNativeExample {}
