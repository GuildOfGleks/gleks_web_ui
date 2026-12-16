import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  type GogFloatLabelVariant,
  type GogSize,
  GogTreeNodeDirective,
  GogTreeSelectComponent,
} from '@guildofgleks/ui';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

interface Department {
  id: number;
  name: string;
  disabled?: boolean;
  children?: Department[];
}

interface Folder {
  id: string;
  name: string;
  leaf?: boolean;
}

@Component({
  selector: 'app-tree-select-page',
  imports: [JsonPipe, GogTreeNodeDirective, GogTreeSelectComponent, DocPage, DocSection],
  templateUrl: './tree-select-page.html',
  styleUrl: './tree-select-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeSelectPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly floats: readonly GogFloatLabelVariant[] = ['in', 'on', 'over'];

  protected readonly departments: readonly Department[] = [
    {
      id: 1,
      name: 'Engineering',
      children: [
        { id: 11, name: 'Frontend' },
        {
          id: 12,
          name: 'Backend',
          children: [
            { id: 121, name: 'Payments' },
            { id: 122, name: 'Search' },
          ],
        },
        { id: 13, name: 'Mobile (closed)', disabled: true },
      ],
    },
    {
      id: 2,
      name: 'Sales',
      children: [
        { id: 21, name: 'North' },
        { id: 22, name: 'South' },
      ],
    },
    { id: 3, name: 'Support' },
  ];
  protected readonly one = signal<number | null>(122);
  protected readonly several = signal<number[]>([11, 3]);
  protected readonly checked = signal<number[]>([2, 121, 3]);
  protected readonly leaves = signal<number[]>([]);

  protected readonly folders: readonly Folder[] = [
    { id: 'docs', name: 'Documents' },
    { id: 'broken', name: 'Offline disk (fails)' },
    { id: 'readme', name: 'readme.md', leaf: true },
  ];
  protected readonly file = signal<string | null>('docs/b');
  protected readonly nameFile = (key: unknown): string => `File ${key}`;
  protected readonly loadError = signal('');
  /** Stands in for a request. */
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
