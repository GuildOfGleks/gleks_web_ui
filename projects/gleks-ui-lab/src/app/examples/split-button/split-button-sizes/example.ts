import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogMenuComponent,
  GogMenuItemDirective,
  type GogSize,
  GogSplitButtonComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
}
