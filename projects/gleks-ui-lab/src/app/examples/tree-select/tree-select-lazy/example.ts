import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogTreeSelectComponent } from '@guildofgleks/ui';

interface Folder {
  id: string;
  name: string;
  leaf?: boolean;
}

@Component({
  selector: 'app-example',
  imports: [GogTreeSelectComponent, JsonPipe],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeSelectLazyExample {
  protected readonly file = signal<string | null>('docs/b');
  protected readonly nameFile = (key: unknown): string => `File ${key}`;
  protected readonly folders: readonly Folder[] = [
    { id: 'docs', name: 'Documents' },
    { id: 'broken', name: 'Offline disk (fails)' },
    { id: 'readme', name: 'readme.md', leaf: true },
  ];
  protected readonly failed = signal('nothing');

  /** Stands in for a request; a promise or an observable will do. */
  protected readonly load = (folder: Folder): Promise<Folder[]> =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        if (folder.id === 'broken') reject(new Error('no connection'));
        else {
          resolve([
            { id: `${folder.id}/a`, name: 'Reports' },
            { id: `${folder.id}/b`, name: 'budget.xlsx', leaf: true },
          ]);
        }
      }, 900),
    );
}
