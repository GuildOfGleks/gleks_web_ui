import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDividerComponent, GogIconComponent, GogTagComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDividerComponent, GogIconComponent, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DividerLabelsExample {}
