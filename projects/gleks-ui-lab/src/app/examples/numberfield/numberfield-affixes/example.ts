import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogInputAddonStartDirective, GogNumberfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogInputAddonStartDirective, GogNumberfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldAffixesExample {}
