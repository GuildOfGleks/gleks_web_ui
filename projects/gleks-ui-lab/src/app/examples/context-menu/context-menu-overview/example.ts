import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogContextMenuTriggerDirective,
  GogMenuItemDirective,
  GogButtonDirective,
  GogIconComponent,
  type GogIconName,
} from '@guildofgleks/ui';

interface FileRow {
  readonly name: string;
  readonly icon: GogIconName;
  readonly pinned: boolean;
}

@Component({
  selector: 'app-example',
  imports: [
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogContextMenuTriggerDirective,
    GogMenuItemDirective,
    GogButtonDirective,
    GogIconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ContextMenuOverviewExample {
  protected readonly files = signal<readonly FileRow[]>([
    { name: 'report.pdf', icon: 'file-text', pinned: false },
    { name: 'photos', icon: 'folder', pinned: true },
    { name: 'budget.xlsx', icon: 'file', pinned: false },
  ]);
  protected readonly last = signal('—');

  /** The file under the pointer, or `null` to leave the browser's own menu. */
  protected readonly fileAt = (target: HTMLElement): FileRow | null => {
    const name = target.closest<HTMLElement>('[data-file]')?.dataset['file'];
    return this.files().find((file) => file.name === name) ?? null;
  };

  protected togglePin(file: FileRow): void {
    this.files.update((files) =>
      files.map((item) => (item.name === file.name ? { ...item, pinned: !item.pinned } : item)),
    );
    this.last.set(`${file.pinned ? 'Unpinned' : 'Pinned'} ${file.name}`);
  }
}
