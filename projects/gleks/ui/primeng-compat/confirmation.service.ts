import { type EventEmitter, inject, Injectable } from '@angular/core';

import { ConfirmService } from '@guildofgleks/ui/dialog';
import type { GogIconName, GogSeverity } from '@guildofgleks/ui/shared';

import { warn, warnIgnored } from './ignored';

/** What `reject` is called with. A dismissal is not told apart from the reject button: always `REJECT`. */
export enum ConfirmEventType {
  ACCEPT,
  REJECT,
  CANCEL,
}

interface ButtonProps {
  label?: string;
  severity?: string | null;
  [name: string]: unknown;
}

/** PrimeNG's confirmation. */
export interface Confirmation {
  /** The question, or what it is about when there is no `header`. Plain text: HTML is not rendered. */
  message?: string;
  header?: string;
  /** A `GogIconName`. A PrimeIcons class (`pi pi-trash`) draws nothing. */
  icon?: string;
  // PrimeNG types these as `Function`, so whatever an app passes has to fit.
  accept?: (...args: never[]) => unknown;
  reject?: (type: ConfirmEventType) => unknown;
  acceptEvent?: EventEmitter<unknown>;
  rejectEvent?: EventEmitter<unknown>;
  acceptLabel?: string;
  rejectLabel?: string;
  /** Asks beside this element, as `p-confirmPopup` did. Leave it out for a dialog. */
  target?: EventTarget | null;
  /** Read for the severity: `p-button-danger`. */
  acceptButtonStyleClass?: string;
  /** Read for `label` and `severity`. */
  acceptButtonProps?: ButtonProps | null;
  /** Read for `label`. */
  rejectButtonProps?: ButtonProps | null;

  // Accepted so that the app compiles; they have no effect.
  key?: string;
  position?: string;
  acceptVisible?: boolean;
  rejectVisible?: boolean;
  acceptIcon?: string;
  rejectIcon?: string;
  rejectButtonStyleClass?: string;
  closeButtonProps?: unknown;
  closable?: boolean;
  closeOnEscape?: boolean;
  dismissableMask?: boolean;
  blockScroll?: boolean;
  defaultFocus?: string;
  modal?: boolean;
}

const SEVERITIES: Readonly<Record<string, GogSeverity>> = {
  danger: 'danger',
  success: 'success',
  info: 'info',
  help: 'info',
  warn: 'warning',
  warning: 'warning',
};

/**
 * PrimeNG's `ConfirmationService` over `ConfirmService`. Needs the app's one `<gog-dynamic-dialog />`,
 * and no `<p-confirmDialog>` or `<p-confirmPopup>`.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmationService {
  private readonly confirmations = inject(ConfirmService);
  /** Questions `close()` took back: neither callback runs for them. */
  private open = new Set<Confirmation>();

  confirm(confirmation: Confirmation): this {
    warnIgnored('ConfirmationService', confirmation, ['position']);
    for (const name of ['acceptVisible', 'rejectVisible'] as const) {
      if (confirmation[name] === false) {
        warn('ConfirmationService', name, 'cannot hide a button here: the question has both');
      }
    }
    this.open.add(confirmation);
    void this.ask(confirmation);
    return this;
  }

  /** Takes back what is being asked. Neither `accept` nor `reject` is called. */
  close(): this {
    this.open = new Set();
    this.confirmations.dismiss();
    return this;
  }

  private async ask(confirmation: Confirmation): Promise<void> {
    const { header, message, icon, target } = confirmation;
    const accepted = await this.confirmations.ask({
      title: header || message || '',
      description: header ? message : undefined,
      confirmText: confirmation.acceptButtonProps?.label ?? confirmation.acceptLabel,
      cancelText: confirmation.rejectButtonProps?.label ?? confirmation.rejectLabel,
      severity: severityOf(confirmation),
      icon: icon && !/(^|\s)pi(\s|-)/.test(icon) ? (icon as GogIconName) : undefined,
      anchor: target instanceof HTMLElement ? target : undefined,
    });
    if (!this.open.delete(confirmation)) return;
    if (accepted) {
      confirmation.accept?.();
      confirmation.acceptEvent?.emit();
    } else {
      confirmation.reject?.(ConfirmEventType.REJECT);
      confirmation.rejectEvent?.emit(ConfirmEventType.REJECT);
    }
  }
}

function severityOf({ acceptButtonProps, acceptButtonStyleClass }: Confirmation) {
  const named =
    acceptButtonProps?.severity ??
    /p-button-(danger|success|info|help|warning|warn)\b/.exec(acceptButtonStyleClass ?? '')?.[1];
  return SEVERITIES[named ?? ''];
}
