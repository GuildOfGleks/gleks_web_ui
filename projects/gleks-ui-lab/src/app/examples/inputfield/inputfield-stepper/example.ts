import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogInputfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogInputfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputfieldStepperExample {}
