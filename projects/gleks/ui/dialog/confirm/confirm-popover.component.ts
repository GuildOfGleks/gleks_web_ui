import { ChangeDetectionStrategy, Component, inject, type OnInit, viewChild } from '@angular/core';

import { GogPopoverComponent } from '@guildofgleks/ui/popover';

import { DIALOG_DATA, DIALOG_REF } from '../dialog.tokens';
import { ConfirmPromptComponent, type ConfirmPromptData } from './confirm-prompt.component';

/** What `ConfirmService` creates for a question with an `anchor`: the same prompt, in a popover. */
@Component({
  selector: 'gog-confirm-popover',
  imports: [ConfirmPromptComponent, GogPopoverComponent],
  templateUrl: './confirm-popover.component.html',
  styleUrl: './confirm-popover.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmPopoverComponent implements OnInit {
  protected readonly data = inject(DIALOG_DATA) as ConfirmPromptData;
  protected readonly ref = inject(DIALOG_REF);
  readonly popover = viewChild.required(GogPopoverComponent);

  protected titleId = '';

  ngOnInit(): void {
    const popover = this.popover();
    this.titleId = `${popover.popoverId}-title`;
    popover.panelRole.set('alertdialog');
    popover.panelDescribedBy.set(this.data.descriptionId ?? null);
  }
}
