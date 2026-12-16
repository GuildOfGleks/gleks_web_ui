import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogMenuComponent,
  GogMenuItemDirective,
  type GogSeverity,
  type GogSize,
  GogSplitButtonComponent,
  type GogVariant,
} from '@guildofgleks/ui';

import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-split-button-page',
  imports: [
    GogMenuComponent,
    GogMenuItemDirective,
    GogSplitButtonComponent,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
  ],
  templateUrl: './split-button-page.html',
  styleUrl: './split-button-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonPage {
  protected readonly variants: readonly GogVariant[] = ['primary', 'secondary', 'outline', 'ghost'];
  protected readonly states = ['default', 'danger', 'loading', 'disabled'] as const;
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];

  protected readonly saving = signal(false);
  protected readonly lastAction = signal('none yet');

  protected severityOf(state: string): GogSeverity {
    return state === 'danger' ? 'danger' : 'accent';
  }

  protected save(how: string): void {
    this.saving.set(true);
    setTimeout(() => {
      this.saving.set(false);
      this.lastAction.set(how);
    }, 1200);
  }
}
