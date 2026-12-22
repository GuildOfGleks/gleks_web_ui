import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonDirective,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogIconComponent,
  GogMenuComponent,
} from '@guildofgleks/ui';
import { GogColumn, GogColumnBodyDirective, GogTableComponent } from '@guildofgleks/ui/table';

interface DocumentRow {
  readonly id: number;
  readonly name: string;
  readonly owner: string;
}

@Component({
  selector: 'app-example',
  imports: [
    GogTableComponent,
    GogColumn,
    GogColumnBodyDirective,
    GogButtonDirective,
    GogMenuComponent,
    GogMenuTriggerDirective,
    GogMenuItemDirective,
    GogIconComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenuRowActionsExample {
  protected readonly documents: readonly DocumentRow[] = [
    { id: 1, name: 'Q3 roadmap', owner: 'Ada' },
    { id: 2, name: 'Design tokens', owner: 'Grace' },
    { id: 3, name: 'Release notes', owner: 'Linus' },
  ];

  protected readonly lastAction = signal('—');

  protected run(action: string): void {
    this.lastAction.set(action);
  }
}
