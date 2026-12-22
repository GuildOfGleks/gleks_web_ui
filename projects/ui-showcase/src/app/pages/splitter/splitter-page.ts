import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSplitterComponent, GogSplitterPaneComponent } from '@guildofgleks/ui';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-splitter-page',
  imports: [JsonPipe, GogSplitterComponent, GogSplitterPaneComponent, DocPage, DocSection],
  templateUrl: './splitter-page.html',
  styleUrl: './splitter-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitterPage {
  protected readonly sizes = signal<readonly number[]>([30, 70]);
  protected readonly letters = Array.from({ length: 14 }, (_, i) => `Letter ${i + 1}`);
}
