import { ChangeDetectionStrategy, Component, computed } from '@angular/core';
import { httpResource } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { LIBRARY_NPM_URL, LIBRARY_VERSION } from '../../shared/library-version';

@Component({
  selector: 'app-primeng-page',
  imports: [MarkdownComponent, RouterLink],
  templateUrl: './primeng-page.html',
  styleUrl: './primeng-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PrimengPage {
  protected readonly libraryVersion = LIBRARY_VERSION;
  protected readonly libraryNpmUrl = LIBRARY_NPM_URL;

  /** Copied out of the installed package at build time (`angular.json`), as `agents-page` does. */
  private readonly doc = httpResource.text(() => '/docs/PRIMENG.md');

  /**
   * Without the file's own H1, which the hero has. The file links to its own sections as `#name`,
   * and `<base href="/">` would resolve those against the home page.
   */
  protected readonly markdown = computed(() =>
    this.doc
      .value()
      ?.replace(/^#\s+.*\r?\n/, '')
      .replaceAll('](#', '](/general/primeng#'),
  );
  protected readonly hasContent = computed(() => this.doc.status() === 'resolved');
  protected readonly failed = computed(() => this.doc.status() === 'error');
}
