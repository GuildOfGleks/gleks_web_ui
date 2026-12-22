import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  ElementRef,
  effect,
  inject,
  Injector,
} from '@angular/core';
import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import { DIALOG_DATA, DIALOG_REF } from './dialog.tokens';
import { GOG_CONFIG, resolveConfigured } from '@guildofgleks/ui/shared';
import { DialogService, OpenDialog } from './dialog.service';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';

/** Built-in default, used when neither `DialogConfig` nor `GOG_CONFIG.labels` supplies one. */
const DEFAULT_CLOSE_LABEL = 'Close dialog';
const DEFAULT_MAXIMIZE_LABEL = 'Maximize dialog';
const DEFAULT_RESTORE_LABEL = 'Restore dialog size';

/**
 * The single outlet every dialog renders into — `DialogService.open(...)` and every
 * `<gog-dialog>` alike. Place one, typically in the root component's template. PrimeNG's name for
 * the same thing is `p-dynamicDialog`; this was `gog-dialog` until 21.21.0.
 *
 * **Place it at the root, not inside a section.** The backdrop is `position: fixed`, which
 * covers the viewport only while no ancestor establishes a containing block — `contain`,
 * `transform`, `filter`, `backdrop-filter` or `will-change` above it retargets the backdrop to
 * that element's box, and `gog-scroll` sets `contain: layout style`. Nested inside one, a modal
 * dims the scroller and leaves the rest of the page live. See README's "Overlays and the
 * viewport".
 */
@Component({
  selector: 'gog-dynamic-dialog',
  imports: [NgComponentOutlet, NgTemplateOutlet, GogIconComponent, GogScrollComponent],
  templateUrl: './dynamic-dialog.component.html',
  styleUrl: './dynamic-dialog.component.scss',
  /*
   * The one component here that is not `OnPush`: what it renders is the app's own content, created in
   * this view. Content that keeps its state in plain fields is checked only when this view is, so
   * under `OnPush` a request's answer stayed invisible until the next press inside the dialog.
   */
  changeDetection: ChangeDetectionStrategy.Default,
})
export class GogDynamicDialogComponent {
  protected readonly dialogService = inject(DialogService);
  private readonly globalConfig = inject(GOG_CONFIG);
  private readonly parentInjector = inject(Injector);
  private readonly host = inject(ElementRef<HTMLElement>);

  /**
   * By the dialog's `resolve`, which is its own for as long as it is open. The entry itself is copied
   * on every move, and a new injector would create the content again, losing what was typed in it.
   */
  private readonly injectorCache = new WeakMap<OpenDialog['resolve'], Injector>();
  private focusedDialogId: number | null = null;
  private readonly backdropPress = new Set<number>();
  private readonly focusableSelector = [
    'a[href]',
    'button:not([disabled])',
    'input:not([disabled]):not([type="hidden"])',
    'select:not([disabled])',
    'textarea:not([disabled])',
    '[contenteditable="true"]',
    '[tabindex]:not([tabindex="-1"])',
  ].join(',');

  constructor() {
    inject(DestroyRef).onDestroy(this.dialogService.registerOutlet());
    effect(() => {
      const dialogs = this.dialogService.dialogs();
      const openIds = new Set(dialogs.map((dialog) => dialog.id));
      for (const dialogId of this.backdropPress) {
        if (!openIds.has(dialogId)) {
          this.backdropPress.delete(dialogId);
        }
      }
      // Only another dialog on top takes the focus; one that moved or changed leaves it where it is.
      const topId = dialogs.at(-1)?.id ?? null;
      if (topId === this.focusedDialogId) return;
      this.focusedDialogId = topId;
      if (topId === null) return;
      queueMicrotask(() => this.focusTopDialog());
    });
  }

  protected getInjector(dialog: OpenDialog): Injector {
    if (!this.injectorCache.has(dialog.resolve)) {
      this.injectorCache.set(
        dialog.resolve,
        Injector.create({
          parent: dialog.config.injector ?? this.parentInjector,
          providers: [
            ...(dialog.config.providers ?? []),
            { provide: DIALOG_DATA, useValue: dialog.config.data },
            {
              provide: DIALOG_REF,
              useValue: {
                close: (result?: unknown) => this.dialogService.close(dialog, result),
                maximized: dialog.maximized.asReadonly(),
                setMaximized: (maximized: boolean) => dialog.maximized.set(maximized),
              },
            },
          ],
        }),
      );
    }
    return this.injectorCache.get(dialog.resolve)!;
  }

  /** Per-dialog config → `GOG_CONFIG.labels` → the built-in English default. */
  protected closeLabel(dialog: OpenDialog): string {
    return resolveConfigured(
      dialog.config.closeAriaLabel,
      this.globalConfig.labels?.closeDialog,
      DEFAULT_CLOSE_LABEL,
    );
  }

  /** Names what a press does next, so the state needs no `aria-pressed` beside it. */
  protected maximizeLabel(dialog: OpenDialog): string {
    const labels = this.globalConfig.labels;
    return dialog.maximized()
      ? (labels?.restoreDialog ?? DEFAULT_RESTORE_LABEL)
      : (labels?.maximizeDialog ?? DEFAULT_MAXIMIZE_LABEL);
  }

  protected hasHeader(dialog: OpenDialog): boolean {
    const { config } = dialog;
    return !!config.title || config.closable !== false || this.isMaximizable(dialog);
  }

  protected isMaximizable({ config }: OpenDialog): boolean {
    return !!config.maximizable && !config.side;
  }

  /** `null` leaves a size to the stylesheet: a drawer's token, or the whole window. */
  protected panelWidth(dialog: OpenDialog): string | null {
    const { side, width } = dialog.config;
    if (dialog.maximized() || side === 'top' || side === 'bottom') return null;
    return width ?? (side ? null : 'auto');
  }

  protected panelHeight(dialog: OpenDialog): string | null {
    const { side, height } = dialog.config;
    if (dialog.maximized() || side === 'start' || side === 'end') return null;
    return height ?? null;
  }

  protected panelMaxWidth(dialog: OpenDialog): string | null {
    const { side, maxWidth } = dialog.config;
    return dialog.maximized() || side ? null : (maxWidth ?? '90vw');
  }

  /** `ariaLabelledBy` when given, else the shown title's id, else nothing. */
  protected labelledBy(dialog: OpenDialog): string | null {
    return dialog.config.ariaLabelledBy ?? (dialog.config.title ? this.getTitleId(dialog) : null);
  }

  protected getTitleId(dialog: OpenDialog): string {
    return `gog-dialog-title-${dialog.id}`;
  }

  protected close(dialog: OpenDialog): void {
    this.backdropPress.delete(dialog.id);
    this.dialogService.close(dialog, undefined);
  }

  protected panelZ(dialog: OpenDialog): number {
    return dialog.zIndex;
  }

  /** A press outside closes a modal dialog only; outside a non-modal one the page is live. */
  protected onBackdropPointerDown(event: PointerEvent, dialog: OpenDialog): void {
    if (dialog.config.modal === false || !closes(dialog.config.closeOnBackdrop, dialog)) return;
    if (event.target === event.currentTarget) {
      this.backdropPress.add(dialog.id);
    }
  }

  protected onBackdropPointerUp(event: PointerEvent, dialog: OpenDialog): void {
    const shouldClose = this.backdropPress.has(dialog.id) && event.target === event.currentTarget;
    this.backdropPress.delete(dialog.id);
    if (shouldClose) {
      this.close(dialog);
    }
  }

  protected onPanelKeydown(event: KeyboardEvent, dialog: OpenDialog, panel: HTMLElement): void {
    if (event.key === 'Escape') {
      // A control inside that already answered Escape — an open dropdown closing its list — has
      // prevented it; closing the dialog as well would spend one key press on two things.
      if (event.defaultPrevented) return;
      event.preventDefault();
      if (closes(dialog.config.closeOnEscape, dialog)) this.close(dialog);
      return;
    }

    if (dialog.config.modal === false || event.key !== 'Tab') return;

    const focusables = this.getFocusableElements(panel);
    if (focusables.length === 0) {
      event.preventDefault();
      panel.focus({ preventScroll: true });
      return;
    }

    const currentIndex = focusables.indexOf(this.dialogDocument.activeElement as HTMLElement);
    const lastIndex = focusables.length - 1;
    const nextIndex = event.shiftKey
      ? currentIndex <= 0
        ? lastIndex
        : currentIndex - 1
      : currentIndex === -1 || currentIndex === lastIndex
        ? 0
        : currentIndex + 1;

    event.preventDefault();
    focusables[nextIndex].focus({ preventScroll: true });
  }

  protected startDrag(event: PointerEvent, dialog: OpenDialog): void {
    if (!this.isDraggable(dialog)) return;
    if (event.button !== 0) return;
    if ((event.target as HTMLElement | null)?.closest('button')) return;

    const startX = event.clientX;
    const startY = event.clientY;
    const initialX = dialog.offsetX;
    const initialY = dialog.offsetY;

    const move = (moveEvent: PointerEvent) => {
      this.dialogService.updatePosition(
        dialog.id,
        initialX + (moveEvent.clientX - startX),
        initialY + (moveEvent.clientY - startY),
      );
    };

    const stop = () => {
      this.dialogDocument.removeEventListener('pointermove', move);
      this.dialogDocument.removeEventListener('pointerup', stop);
      this.dialogDocument.removeEventListener('pointercancel', stop);
    };

    this.dialogDocument.addEventListener('pointermove', move);
    this.dialogDocument.addEventListener('pointerup', stop);
    this.dialogDocument.addEventListener('pointercancel', stop);
    event.preventDefault();
  }

  protected trackDialog(_: number, entry: OpenDialog): number {
    return entry.id;
  }

  protected isDraggable(dialog: OpenDialog): boolean {
    const { draggable, side } = dialog.config;
    return draggable !== false && !side && !dialog.maximized() && this.hasHeader(dialog);
  }

  private get dialogDocument(): Document {
    return this.host.nativeElement.ownerDocument;
  }

  private focusTopDialog(): void {
    const dialogs = this.dialogService.dialogs();
    const topDialog = dialogs[dialogs.length - 1];
    if (!topDialog) return;

    const panel = (this.host.nativeElement as HTMLElement).querySelector(
      `[data-dialog-id="${topDialog.id}"]`,
    ) as HTMLElement | null;
    if (!panel) return;

    const focusables = this.getFocusableElements(panel);
    const preferred = focusables.find((element) => element.closest('[data-gog-initial-focus]'));
    (preferred ?? focusables[0] ?? panel).focus({ preventScroll: true });
  }

  private getFocusableElements(panel: HTMLElement): HTMLElement[] {
    return Array.from(panel.querySelectorAll<HTMLElement>(this.focusableSelector)).filter(
      (element) =>
        !element.hasAttribute('disabled') && element.tabIndex !== -1 && this.isVisible(element),
    );
  }

  private isVisible(element: HTMLElement): boolean {
    const rect = element.getBoundingClientRect();
    return rect.width > 0 && rect.height > 0;
  }
}

/** One way of closing: its own setting, or else whether the dialog can be closed at all. */
function closes(setting: boolean | undefined, dialog: OpenDialog): boolean {
  return setting ?? dialog.config.closable !== false;
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogDynamicDialogComponent`. Removed in 22.0.0. */
export const DialogComponent = GogDynamicDialogComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogDynamicDialogComponent`. Removed in 22.0.0. */
export type DialogComponent = GogDynamicDialogComponent;
