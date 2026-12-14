import { DOCUMENT } from '@angular/common';
import { Injectable, TemplateRef, inject, isDevMode, signal, Type } from '@angular/core';
import { GogIconName } from '@guildofgleks/ui/shared';

export interface DialogConfig<TData = unknown> {
  title?: string;
  component: Type<unknown>;
  data?: TData;
  modal?: boolean;
  closable?: boolean;
  draggable?: boolean;
  closeIconName?: GogIconName;
  closeIconTemplate?: TemplateRef<unknown> | null;
  width?: string;
  maxWidth?: string;
  /**
   * Id of the element inside `component` that names the dialog — its own heading, when the dialog
   * has no `title` to show. Wins over `title`. A dialog with neither has no accessible name, and
   * dev mode warns. For `GogConfirmationDialogComponent`, pass the same id as `data.titleId`.
   */
  ariaLabelledBy?: string;
  /** ARIA role for the dialog panel. Use 'alertdialog' for confirmation prompts. Default: 'dialog' */
  role?: 'dialog' | 'alertdialog';
  /**
   * Accessible name for the close button. Unset, falls back to `GOG_CONFIG.labels.closeDialog`,
   * then to `'Close dialog'`.
   */
  closeAriaLabel?: string;
  /** z-index of the dialog backdrop. Dropdowns inside get zIndex+10. Default: 1000 */
  zIndex?: number;
}

export interface DialogHandle<TResult = unknown> {
  close(result?: TResult): void;
  readonly afterClosed: Promise<TResult | undefined>;
}

export interface OpenDialog {
  id: number;
  zIndex: number;
  offsetX: number;
  offsetY: number;
  config: DialogConfig;
  resolve: (result: unknown) => void;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly document = inject(DOCUMENT);
  readonly dialogs = signal<OpenDialog[]>([]);
  private nextId = 0;
  private nextZIndex = 1000;
  private modalDialogCount = 0;
  private bodyOverflowBeforeLock: string | null = null;
  private focusedBeforeOpen: HTMLElement | null = null;

  /**
   * `TData` is checked at this call site only — `data` here must match `TData`, but the dialog
   * component you pass as `component` still receives it via `inject(DIALOG_DATA)`, an
   * `InjectionToken<unknown>` shared by every dialog, so it still casts on injection
   * (`inject<TData>(DIALOG_DATA)`). Angular's DI has no way to carry a per-call-site type
   * through a single token, so this checks the half of the round trip that can be: what you
   * pass in must match what you declared, even though what the component reads back is still
   * on trust.
   */
  open<TResult = unknown, TData = unknown>(config: DialogConfig<TData>): DialogHandle<TResult> {
    if (isDevMode() && !config.title && !config.ariaLabelledBy) {
      console.warn(
        '[gog-dialog] A dialog opened with neither `title` nor `ariaLabelledBy` has no accessible ' +
          'name. Pass `title`, or `ariaLabelledBy` with the id of a heading inside the component.',
      );
    }
    const id = ++this.nextId;
    const zIndex = config.zIndex ?? this.nextZIndex++;
    this.nextZIndex = Math.max(this.nextZIndex, zIndex + 1);

    let resolveAfterClosed!: (result: TResult | undefined) => void;

    const afterClosed = new Promise<TResult | undefined>((resolve) => {
      resolveAfterClosed = resolve;
    });

    const dialog: OpenDialog = {
      id,
      zIndex,
      offsetX: 0,
      offsetY: 0,
      config,
      resolve: (result) => resolveAfterClosed(result as TResult | undefined),
    };

    if (config.modal !== false && this.modalDialogCount === 0) {
      this.focusedBeforeOpen =
        this.document.activeElement instanceof HTMLElement ? this.document.activeElement : null;
      this.lockBodyScroll();
    }

    if (config.modal !== false) {
      this.modalDialogCount += 1;
    }

    this.dialogs.update((list) => [...list, dialog]);

    return {
      close: (result?: TResult) => this.close(dialog, result),
      afterClosed,
    };
  }

  close(dialog: OpenDialog, result?: unknown): void {
    if (!this.dialogs().some((entry) => entry.id === dialog.id)) return;

    dialog.resolve(result);
    this.dialogs.update((list) => list.filter((entry) => entry.id !== dialog.id));

    if (dialog.config.modal !== false) {
      this.modalDialogCount = Math.max(0, this.modalDialogCount - 1);
    }

    if (this.modalDialogCount === 0) {
      this.unlockBodyScroll();
    }

    if (this.dialogs().length === 0) {
      this.restoreFocus();
    }
  }

  closeAll(result?: unknown): void {
    const dialogs = this.dialogs();
    dialogs.forEach((dialog) => dialog.resolve(result));
    this.dialogs.set([]);
    this.modalDialogCount = 0;
    this.unlockBodyScroll();
    this.restoreFocus();
  }

  updatePosition(dialogId: number, offsetX: number, offsetY: number): void {
    this.dialogs.update((list) =>
      list.map((dialog) => (dialog.id === dialogId ? { ...dialog, offsetX, offsetY } : dialog)),
    );
  }

  private lockBodyScroll(): void {
    if (this.bodyOverflowBeforeLock !== null) return;
    this.bodyOverflowBeforeLock = this.document.body.style.overflow;
    this.document.body.style.overflow = 'hidden';
  }

  private unlockBodyScroll(): void {
    if (this.bodyOverflowBeforeLock === null) return;
    this.document.body.style.overflow = this.bodyOverflowBeforeLock;
    this.bodyOverflowBeforeLock = null;
  }

  private restoreFocus(): void {
    const element = this.focusedBeforeOpen;
    this.focusedBeforeOpen = null;
    if (!element || !this.document.contains(element)) return;
    element.focus({ preventScroll: true });
  }
}
