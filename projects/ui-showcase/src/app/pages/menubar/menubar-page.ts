import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogIconComponent,
  GogMenubarComponent,
  GogMenubarItemDirective,
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
} from '@guildofgleks/ui';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-menubar-page',
  imports: [
    GogIconComponent,
    GogMenubarComponent,
    GogMenubarItemDirective,
    GogMenuComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
    DocPage,
    DocSection,
  ],
  templateUrl: './menubar-page.html',
  styleUrl: './menubar-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MenubarPage {
  protected readonly width = signal(640);
  protected readonly lastAction = signal('none yet');

  protected act(action: string): void {
    this.lastAction.set(action);
  }
}
