import { inject, Injectable } from '@angular/core';

import { ToastService, type ToastType } from '@guildofgleks/ui/toast';

/** PrimeNG's message. `key` groups messages for `clear(key)`; it no longer picks a container. */
export interface ToastMessageOptions {
  severity?: string;
  summary?: string;
  detail?: string;
  key?: string;
  /** Unset, `GOG_CONFIG.toast.duration`, then 4000 ms. */
  life?: number;
  sticky?: boolean;

  // Accepted so that the app compiles; they have no effect.
  id?: unknown;
  text?: unknown;
  data?: unknown;
  icon?: string;
  closeIcon?: string;
  closable?: boolean;
  styleClass?: string;
  contentStyleClass?: string;
}

const TYPES: Readonly<Record<string, ToastType>> = {
  success: 'success',
  error: 'error',
  danger: 'error',
  warn: 'warning',
  warning: 'warning',
};

/**
 * PrimeNG's `MessageService` over `ToastService`. Needs one `<gog-toast-container />` in the app, in
 * place of every `<p-toast>`.
 */
@Injectable({ providedIn: 'root' })
export class MessageService {
  private readonly toasts = inject(ToastService);

  add(message: ToastMessageOptions): void {
    const { summary, detail } = message;
    this.toasts.show({
      title: summary && detail ? summary : undefined,
      message: detail || summary || '',
      type: TYPES[message.severity ?? ''] ?? 'info',
      duration: message.life,
      isSticky: message.sticky,
      group: message.key,
    });
  }

  addAll(messages: ToastMessageOptions[]): void {
    for (const message of messages) this.add(message);
  }

  /** Without a key, every message. */
  clear(key?: string): void {
    this.toasts.dismissAll(key || undefined);
  }
}
