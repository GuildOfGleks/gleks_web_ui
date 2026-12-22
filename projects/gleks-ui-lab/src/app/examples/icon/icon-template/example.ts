import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconTemplateExample {}
