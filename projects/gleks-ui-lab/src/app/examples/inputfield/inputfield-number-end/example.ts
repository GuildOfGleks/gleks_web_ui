import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogInputfieldComponent, GogInputAddonEndDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogInputfieldComponent, GogInputAddonEndDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputfieldNumberEndExample {}
