import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogTabContentDirective,
  GogInputfieldComponent,
  GogTabComponent,
  GogTabsComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTabContentDirective, GogInputfieldComponent, GogTabComponent, GogTabsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TabsLazyExample {}
