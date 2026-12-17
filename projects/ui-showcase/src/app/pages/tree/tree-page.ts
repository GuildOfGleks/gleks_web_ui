import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogBadgeComponent,
  GogButtonComponent,
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogContextMenuTriggerDirective,
  type GogIconName,
  GogMenuItemDirective,
  type GogSize,
  GogTreeComponent,
  GogTreeNodeDirective,
  type GogTreeSelectionMode,
  GogToggleComponent,
} from '@guildofgleks/ui';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

interface Department {
  id: number;
  name: string;
  people: number;
  disabled?: boolean;
  children?: Department[];
}

interface Folder {
  id: string;
  name: string;
  leaf?: boolean;
}

@Component({
  selector: 'app-tree-page',
  imports: [
    GogBadgeComponent,
    GogButtonComponent,
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogContextMenuTriggerDirective,
    GogMenuItemDirective,
    GogToggleComponent,
    GogTreeComponent,
    GogTreeNodeDirective,
    DocPage,
    DocSection,
  ],
  templateUrl: './tree-page.html',
  styleUrl: './tree-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreePage {
  protected readonly modes: readonly GogTreeSelectionMode[] = [
    'none',
    'single',
    'multiple',
    'checkbox',
  ];
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];

  protected readonly departments: readonly Department[] = [
    {
      id: 1,
      name: 'Engineering',
      people: 42,
      children: [
        { id: 11, name: 'Frontend', people: 14 },
        {
          id: 12,
          name: 'Backend',
          people: 20,
          children: [
            { id: 121, name: 'Payments', people: 8 },
            { id: 122, name: 'Search', people: 12 },
          ],
        },
        { id: 13, name: 'Mobile (closed)', people: 0, disabled: true },
      ],
    },
    {
      id: 2,
      name: 'Sales',
      people: 17,
      children: [
        { id: 21, name: 'North', people: 9 },
        { id: 22, name: 'South', people: 8 },
      ],
    },
    { id: 3, name: 'Support', people: 6 },
  ];
  protected readonly guides = signal(true);
  protected readonly open = signal<readonly number[]>([1, 2]);
  protected readonly chosen = signal<readonly number[]>([11]);
  protected readonly checked = signal<readonly number[]>([2, 121]);

  protected readonly folders: readonly Folder[] = [
    { id: 'docs', name: 'Documents' },
    { id: 'empty', name: 'Empty folder' },
    { id: 'broken', name: 'Offline disk (fails)' },
    { id: 'readme', name: 'readme.md', leaf: true },
  ];
  protected readonly iconOf = (folder: Folder): GogIconName => (folder.leaf ? 'file' : 'folder');
  protected readonly loadError = signal('');
  /** Stands in for a request. */
  protected readonly load = (folder: Folder): Promise<Folder[]> =>
    new Promise((resolve, reject) =>
      setTimeout(() => {
        if (folder.id === 'broken') reject(new Error('no connection'));
        else if (folder.id === 'empty') resolve([]);
        else {
          resolve([
            { id: `${folder.id}/a`, name: 'Reports' },
            { id: `${folder.id}/b`, name: 'budget.xlsx', leaf: true },
          ]);
        }
      }, 900),
    );

  protected readonly lastAction = signal('none yet');
}
