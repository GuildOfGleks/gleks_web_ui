import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSplitterComponent, GogSplitterPaneComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSplitterComponent, GogSplitterPaneComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterNestedExample {}
