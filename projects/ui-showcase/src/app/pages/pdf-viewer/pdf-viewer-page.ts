import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogPdfViewerComponent, type GogPdfZoom } from '@guildofgleks/ui/pdf-viewer';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';
import { demoPdf } from './demo-pdf';

@Component({
  selector: 'app-pdf-viewer-page',
  imports: [GogButtonComponent, GogPdfViewerComponent, DocPage, DocSection],
  templateUrl: './pdf-viewer-page.html',
  styleUrl: './pdf-viewer-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PdfViewerPage {
  protected readonly contract = demoPdf(40);
  protected readonly locked = 'demo-locked.pdf';
  protected readonly broken = new TextEncoder().encode('This is a letter, and not a PDF.');
  protected readonly page = signal(1);
  protected readonly zoom = signal<GogPdfZoom>('width');
  protected readonly rotation = signal(0);
  protected readonly count = signal(0);
  protected readonly missing = signal('');
  protected readonly failed = signal('');
}
