import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogAlertComponent, GogAlertIconDirective, GogIconComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAlertComponent, GogAlertIconDirective, GogIconComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AlertIconsExample {}
