import { ChangeDetectionStrategy, Component, ErrorHandler, inject, signal } from '@angular/core';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import type { GogSeverity } from '@guildofgleks/ui/shared';

import { DIALOG_DATA, DIALOG_REF } from '../dialog.tokens';
import type { ConfirmOptions } from './confirm.service';

/** The options with every default filled in, and the way to keep the dialog from being closed. */
export interface ConfirmPromptData extends ConfirmOptions {
  confirmText: string;
  cancelText: string;
  severity: GogSeverity;
  descriptionId: string | undefined;
  /** Smaller buttons, for the popover. */
  compact?: boolean;
  holdOpen: (held: boolean) => void;
}

/** What `ConfirmService` opens. The question is the dialog's own title, so it is not repeated here. */
@Component({
  selector: 'gog-confirm-prompt',
  imports: [GogButtonComponent, GogIconComponent],
  templateUrl: './confirm-prompt.component.html',
  styleUrl: './confirm-prompt.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { '[class]': "'gog-confirm-prompt--' + data.severity" },
})
export class ConfirmPromptComponent {
  protected readonly data = inject(DIALOG_DATA) as ConfirmPromptData;
  private readonly ref = inject(DIALOG_REF);
  private readonly errors = inject(ErrorHandler);

  protected readonly running = signal(false);

  protected cancel(): void {
    this.ref.close(false);
  }

  protected async confirm(): Promise<void> {
    if (this.running()) return;
    if (!this.data.action) {
      this.ref.close(true);
      return;
    }
    this.hold(true);
    try {
      await settled(this.data.action());
      this.ref.close(true);
    } catch (error) {
      this.hold(false);
      this.errors.handleError(error);
    }
  }

  /** While the action runs there is no answer to give: it can be neither stopped nor taken back. */
  private hold(held: boolean): void {
    this.running.set(held);
    this.data.holdOpen(held);
  }
}

function settled(result: ReturnType<NonNullable<ConfirmOptions['action']>>): unknown {
  if (!result || !('subscribe' in result)) return result;
  return new Promise<void>((resolve, reject) =>
    result.subscribe({ error: reject, complete: resolve }),
  );
}
