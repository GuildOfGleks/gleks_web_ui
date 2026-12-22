import { InjectionToken, type Signal } from '@angular/core';

export const DIALOG_DATA = new InjectionToken<unknown>('DIALOG_DATA');
export interface DialogRef<TResult = unknown> {
  close(result?: TResult): void;
  /** Whether the dialog fills the window, for content that is drawn another way when it does. */
  readonly maximized: Signal<boolean>;
  setMaximized(maximized: boolean): void;
}

export const DIALOG_REF = new InjectionToken<DialogRef<unknown>>('DIALOG_REF');
