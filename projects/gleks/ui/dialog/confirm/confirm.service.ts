import { DOCUMENT } from '@angular/common';
import {
  afterNextRender,
  ApplicationRef,
  createComponent,
  inject,
  Injectable,
  Injector,
} from '@angular/core';

import { GOG_CONFIG, type GogIconName, type GogSeverity } from '@guildofgleks/ui/shared';

import { DialogService } from '../dialog.service';
import { DIALOG_DATA, DIALOG_REF } from '../dialog.tokens';
import { ConfirmPopoverComponent } from './confirm-popover.component';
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
  /**
   * Asks beside this element, in a popover, instead of in a dialog: the click event that led here,
   * or the element itself. A press elsewhere and the element leaving the page are a "no". If it has
   * already left by the time the question opens, as a menu's item does, the dialog asks instead.
   */
  anchor?: Event | HTMLElement;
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
 * Opens through `DialogService`, so it needs the same one `<gog-dynamic-dialog />` in the app. With an
 * `anchor` it is a popover beside that element, and needs nothing.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly dialogs = inject(DialogService);
  private readonly globalConfig = inject(GOG_CONFIG);
  private readonly appRef = inject(ApplicationRef);
  private readonly injector = inject(Injector);
  private readonly view = inject(DOCUMENT).defaultView;
  private static count = 0;
  /** Answers "no" to the question now open beside an element: there is one at a time. */
  private dismissAnchored: (() => void) | null = null;
  /** The same for the questions open in a dialog. */
  private readonly dismissals = new Set<() => void>();

  /** `true` once confirmed, and `action` done; `false` for cancelling or closing in any way. */
  async ask(options: ConfirmOptions): Promise<boolean> {
    // At once: an event forgets its `currentTarget` as soon as its handlers have run.
    const anchor = this.elementOf(options.anchor);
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
    if (anchor) {
      // After a render, in which a menu or a list may take its pressed item away.
      await new Promise<void>((resolve) =>
        afterNextRender({ read: () => resolve() }, { injector: this.injector }),
      );
      if (anchor.isConnected) return this.askBeside(anchor, data);
    }
    const handle = this.dialogs.open<boolean, ConfirmPromptData>({
      title: options.title,
      component: ConfirmPromptComponent,
      role: 'alertdialog',
      ariaDescribedBy: descriptionId,
      data,
    });
    const dismiss = () => handle.close(false);
    this.dismissals.add(dismiss);
    const answer = await handle.afterClosed;
    this.dismissals.delete(dismiss);
    return answer === true;
  }

  /** Answers "no" to every question now open, for the app itself to take one back. */
  dismiss(): void {
    this.dismissAnchored?.();
    for (const dismiss of [...this.dismissals]) dismiss();
  }

  private askBeside(anchor: HTMLElement, data: ConfirmPromptData): Promise<boolean> {
    this.dismissAnchored?.();
    return new Promise((resolve) => {
      let answered = false;
      const close = (result?: unknown) => {
        if (answered) return;
        answered = true;
        if (this.dismissAnchored === dismiss) this.dismissAnchored = null;
        const popover = created.instance.popover();
        popover.held.set(false);
        popover.close();
        created.destroy();
        resolve(result === true);
      };
      const created = createComponent(ConfirmPopoverComponent, {
        environmentInjector: this.appRef.injector,
        elementInjector: Injector.create({
          parent: this.injector,
          providers: [
            {
              provide: DIALOG_DATA,
              useValue: {
                ...data,
                compact: true,
                holdOpen: (held: boolean) => created.instance.popover().held.set(held),
              } satisfies ConfirmPromptData,
            },
            { provide: DIALOG_REF, useValue: { close } },
          ],
        }),
      });
      // One whose action is running is left to finish: its answer is already given.
      const dismiss = () => created.instance.popover().close(false);
      this.dismissAnchored = dismiss;
      this.appRef.attachView(created.hostView);
      created.changeDetectorRef.detectChanges();
      created.instance.popover().open(anchor);
    });
  }

  private elementOf(anchor: Event | HTMLElement | undefined): HTMLElement | null {
    const view = this.view;
    if (!view || !anchor) return null;
    const candidates =
      anchor instanceof view.Event ? [anchor.currentTarget, anchor.target] : [anchor];
    return candidates.find((candidate) => candidate instanceof view.HTMLElement) ?? null;
  }
}
