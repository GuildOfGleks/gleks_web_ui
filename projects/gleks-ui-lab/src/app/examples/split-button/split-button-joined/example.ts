import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonJoinedExample {}
