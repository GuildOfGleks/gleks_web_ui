import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogCheckboxComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxFullWidthExample {}
