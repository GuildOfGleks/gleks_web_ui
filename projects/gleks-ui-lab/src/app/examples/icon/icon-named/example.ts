import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogButtonComponent, GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class IconNamedExample {}
