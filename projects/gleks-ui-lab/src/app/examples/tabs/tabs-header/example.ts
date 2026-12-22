import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogTabHeaderDirective,
  GogTabComponent,
  GogTabsComponent,
  GogTagComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabHeaderDirective, GogTabComponent, GogTabsComponent, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsHeaderExample {}
