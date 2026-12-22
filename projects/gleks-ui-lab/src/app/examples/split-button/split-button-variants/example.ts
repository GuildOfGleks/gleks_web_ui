import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogMenuComponent,
  GogMenuItemDirective,
  GogSplitButtonComponent,
  type GogVariant,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonVariantsExample {
  protected readonly variants: readonly GogVariant[] = ['primary', 'secondary', 'outline', 'ghost'];
}
