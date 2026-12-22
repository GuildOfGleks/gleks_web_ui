import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogSplitterComponent,
  GogSplitterPaneComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogSplitterComponent, GogSplitterPaneComponent, JsonPipe],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterOverviewExample {
  protected readonly sizes = signal<readonly number[]>([30, 70]);
  protected readonly letters = Array.from({ length: 14 }, (_, i) => `Letter ${i + 1}`);
}
