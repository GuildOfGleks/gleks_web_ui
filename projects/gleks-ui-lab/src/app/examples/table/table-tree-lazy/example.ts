import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogIconComponent } from '@guildofgleks/ui';
import { GogColumn, GogColumnBodyDirective, GogTableComponent } from '@guildofgleks/ui/table';

interface Folder {
  path: string;
  name: string;
  size: string;
  file?: boolean;
}

const FOLDERS: readonly Folder[] = [
  { path: 'docs', name: 'Documents', size: '' },
  { path: 'archive', name: 'Archive (fails the first time)', size: '' },
  { path: 'readme.md', name: 'readme.md', size: '2 KB', file: true },
];

@Component({
  selector: 'app-example',
  imports: [GogColumn, GogColumnBodyDirective, GogIconComponent, GogTableComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableTreeLazyExample {
  protected readonly folders = FOLDERS;
  protected readonly failed = signal('none');
  private tries = 0;

  protected readonly fetch = (folder: Folder): Promise<Folder[]> =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        if (folder.path === 'archive' && this.tries++ === 0) return reject(new Error('503'));
        resolve([
          { path: `${folder.path}/old`, name: 'Old', size: '' },
          { path: `${folder.path}/notes.txt`, name: 'notes.txt', size: '4 KB', file: true },
        ]);
      }, 600),
    );
}
