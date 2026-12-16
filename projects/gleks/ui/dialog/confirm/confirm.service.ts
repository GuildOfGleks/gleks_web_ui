import { inject, Injectable } from '@angular/core';

import { GOG_CONFIG, type GogIconName, type GogSeverity } from '@guildofgleks/ui/shared';

import { DialogService } from '../dialog.service';
import { ConfirmPromptComponent, type ConfirmPromptData } from './confirm-prompt.component';

/** Anything with an RxJS `subscribe`, so that an `HttpClient` call can be returned as it is. */
export interface ConfirmSubscribable {
  subscribe(observer: { error: (error: unknown) => void; complete: () => void }): unknown;
}

/** What `ConfirmService.ask()` takes. Only `title`, the question itself, is required. */
export interface ConfirmOptions {
  title: string;
  /** What the answer will do, under the question. */
  description?: string;
  /** Unset, `GOG_CONFIG.labels.confirm`, then `'Confirm'`. Better a verb: "Delete". */
  confirmText?: string;
  /** Unset, `GOG_CONFIG.labels.cancel`, then `'Cancel'`. */
  cancelText?: string;
  /**
   * Colours the confirming button and the icon. `'danger'` also opens with the focus on the
   * cancelling button, so that an Enter pressed out of habit destroys nothing.
   */
  severity?: GogSeverity;
  icon?: GogIconName;
  /**
   * Runs once the reader confirms, with the dialog still open and its button loading; the dialog
   * closes when the promise or the observable completes. If it fails the dialog stays, so the reader
   * can try again or cancel, and the error goes to Angular's `ErrorHandler`: show your own message
   * inside the function.
   */
  action?: () => void | PromiseLike<unknown> | ConfirmSubscribable;
}

/**
 * Asks a yes-or-no question and waits for the answer:
 *
 * ```ts
 * private readonly confirm = inject(ConfirmService);
 *
 * if (await this.confirm.ask({ title: 'Delete the order?', severity: 'danger' })) this.remove();
 * ```
 *
 * Opens through `DialogService`, so it needs the same one `<gog-dynamic-dialog />` in the app.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialogs = inject(DialogService);
  private readonly globalConfig = inject(GOG_CONFIG);
  private static count = 0;

  /** `true` once confirmed, and `action` done; `false` for cancelling or closing in any way. */
  async ask(options: ConfirmOptions): Promise<boolean> {
    const labels = this.globalConfig.labels;
    const descriptionId = options.description
      ? `gog-confirm-description-${++ConfirmService.count}`
      : undefined;
    const data: ConfirmPromptData = {
      ...options,
      confirmText: options.confirmText ?? labels?.confirm ?? 'Confirm',
      cancelText: options.cancelText ?? labels?.cancel ?? 'Cancel',
      severity: options.severity ?? 'accent',
      descriptionId,
      holdOpen: (held) => this.dialogs.setClosable(data, !held),
    };
    const { afterClosed } = this.dialogs.open<boolean, ConfirmPromptData>({
      title: options.title,
      component: ConfirmPromptComponent,
      role: 'alertdialog',
      ariaDescribedBy: descriptionId,
      data,
    });
    return (await afterClosed) === true;
  }
}
