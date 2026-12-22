import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDividerComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDividerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DividerVerticalExample {}
