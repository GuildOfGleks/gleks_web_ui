import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  Injectable,
  Injector,
  PLATFORM_ID,
  StaticProvider,
  TemplateRef,
  inject,
  isDevMode,
  type Signal,
  signal,
  Type,
  type WritableSignal,
} from '@angular/core';
import { GogIconName, resolveNumberToken } from '@guildofgleks/ui/shared';

/** `--gog-dialog-z` at the default `--gog-z-base` of 0, for a server render or an unstyled page. */
const DEFAULT_DIALOG_Z = 1000;

/** The edge of the window a drawer is at. `start` and `end` follow the text direction. */
export type GogDrawerSide = 'start' | 'end' | 'top' | 'bottom';

export interface DialogConfig<TData = unknown> {
  title?: string;
  component: Type<unknown>;
  data?: TData;
  /** Inputs of `component`, set once when the dialog opens. */
  inputs?: Record<string, unknown>;
  modal?: boolean;
  /** Whether the header has a close button. `false` also turns off Escape and the backdrop. */
  closable?: boolean;
  /** Whether Escape closes the dialog. Unset, it does when `closable` is not `false`. */
  closeOnEscape?: boolean;
  /**
   * Whether a press on the backdrop closes a modal dialog. Unset, it does when `closable` is not
   * `false`. Turn it off for a form, where a stray press would lose what was typed.
   */
  closeOnBackdrop?: boolean;
  draggable?: boolean;
  /** Whether the header has a button that makes the dialog fill the window, and puts it back. */
  maximizable?: boolean;
  /** Whether it opens filling the window. Needs no `maximizable`: without it, it stays that way. */
  maximized?: boolean;
  closeIconName?: GogIconName;
  closeIconTemplate?: TemplateRef<unknown> | null;
  width?: string;
  maxWidth?: string;
  /** Unset, as tall as the content. Never taller than `--gog-dialog-max-height`. */
  height?: string;
  /**
   * Makes it a drawer: a panel along this edge of the window, that slides in and out. It takes its
   * `width` at `start` and `end` and its `height` at `top` and `bottom`, and is not dragged or maximized.
   */
  side?: GogDrawerSide;
  /** Internal, for the declarative dialogs: what stays under the content while it scrolls. */
  footer?: Signal<TemplateRef<unknown> | null>;
  /**
   * Id of the element inside `component` that names the dialog — its own heading, when the dialog
   * has no `title` to show. Wins over `title`. A dialog with neither has no accessible name, and
   * dev mode warns. For `GogConfirmationDialogComponent`, pass the same id as `data.titleId`.
   */
  ariaLabelledBy?: string;
  /** Id of the element inside `component` that describes the dialog. An `alertdialog` should have one. */
  ariaDescribedBy?: string;
  /** ARIA role for the dialog panel. Use 'alertdialog' for confirmation prompts. Default: 'dialog' */
  role?: 'dialog' | 'alertdialog';
  /**
   * Accessible name for the close button. Unset, falls back to `GOG_CONFIG.labels.closeDialog`,
   * then to `'Close dialog'`.
   */
  closeAriaLabel?: string;
  /**
   * z-index of the dialog backdrop, absolute. Dropdowns inside get zIndex+10, tooltips +20.
   * Unset, the dialog stacks one above the last one opened, counting from `--gog-dialog-z` —
   * `calc(var(--gog-z-base) + 1000)`, so 1000 for the first dialog unless the app moved the base.
   */
  zIndex?: number;
  /**
   * Parent of the injector `component` is created in. Unset, it is the `<gog-dynamic-dialog />` outlet's,
   * which sits at the app root — so content opened from a lazy route cannot inject what that route
   * provides. Pass `inject(Injector)` from the opener to give the content the opener's scope.
   */
  injector?: Injector;
  /**
   * Extra providers for `component`'s injector. `DIALOG_DATA` and `DIALOG_REF` are provided after
   * these and always win, so the dialog's own contract cannot be replaced by accident.
   */
  providers?: StaticProvider[];
}

export interface DialogHandle<TResult = unknown> {
  close(result?: TResult): void;
  /** Whether the dialog fills the window. */
  readonly maximized: Signal<boolean>;
  setMaximized(maximized: boolean): void;
  readonly afterClosed: Promise<TResult | undefined>;
}

export interface OpenDialog {
  id: number;
  zIndex: number;
  offsetX: number;
  offsetY: number;
  /** One signal for as long as the dialog is open: the entry around it is copied on every move. */
  maximized: WritableSignal<boolean>;
  config: DialogConfig;
  resolve: (result: unknown) => void;
}

@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly document = inject(DOCUMENT);
  readonly dialogs = signal<OpenDialog[]>([]);
  private nextId = 0;
  private readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  /** How many stacking steps above `--gog-dialog-z` the next dialog opens. */
  private nextStackStep = 0;
  private modalDialogCount = 0;
  private bodyOverflowBeforeLock: string | null = null;
  private focusedBeforeOpen: HTMLElement | null = null;
  private outlets = 0;
  private warnedNoOutlet = false;

  /**
   * Called by `<gog-dynamic-dialog />`; returns the call that detaches it. Internal — it exists so
   * `open()` can say, in dev mode, that nothing will render the dialog it just opened.
   */
  registerOutlet(): () => void {
    this.outlets += 1;
    return () => {
      this.outlets = Math.max(0, this.outlets - 1);
    };
  }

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
    this.warnIfNoOutlet();
    if (isDevMode() && !config.title && !config.ariaLabelledBy) {
      console.warn(
        '[gog-dialog] A dialog opened with neither `title` nor `ariaLabelledBy` has no accessible ' +
          'name. Pass `title`, or `ariaLabelledBy` with the id of a heading inside the component.',
      );
    }
    const id = ++this.nextId;
    // Read on every open rather than once: the base is a token, so an app may set it after
    // bootstrap (a theme switch, a micro-frontend shell) and the next dialog should follow it.
    const base = this.dialogZBase();
    const zIndex = config.zIndex ?? base + this.nextStackStep++;
    this.nextStackStep = Math.max(this.nextStackStep, zIndex - base + 1);

    let resolveAfterClosed!: (result: TResult | undefined) => void;

    const afterClosed = new Promise<TResult | undefined>((resolve) => {
      resolveAfterClosed = resolve;
    });

    const dialog: OpenDialog = {
      id,
      zIndex,
      offsetX: 0,
      offsetY: 0,
      maximized: signal(!config.side && (config.maximized ?? false)),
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
      maximized: dialog.maximized.asReadonly(),
      setMaximized: (maximized) => dialog.maximized.set(maximized && !config.side),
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

  /** Internal, for `ConfirmService`: whether the dialog opened with `data` can be closed by its reader. */
  setClosable(data: unknown, closable: boolean): void {
    this.dialogs.update((list) =>
      list.map((dialog) =>
        dialog.config.data === data
          ? { ...dialog, config: { ...dialog.config, closable } }
          : dialog,
      ),
    );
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

  /**
   * Where the dialog layer starts: `--gog-dialog-z`, which follows `--gog-z-base` like every
   * other overlay layer. Read off `<body>`, where an app's base on `:root` has been inherited and
   * where the measuring probe can be appended.
   */
  /**
   * Checked a microtask later, so an outlet created in the same pass as the opener still counts.
   * Until 21.21.0 the outlet was `<gog-dialog />`, a name that now means a declarative dialog —
   * an app that kept the old tag has no outlet, and nothing else would say so.
   */
  private warnIfNoOutlet(): void {
    if (!isDevMode() || !this.isBrowser || this.warnedNoOutlet) return;
    queueMicrotask(() => {
      if (this.outlets > 0 || this.warnedNoOutlet) return;
      this.warnedNoOutlet = true;
      console.warn(
        '[gog-dynamic-dialog] A dialog was opened, but no <gog-dynamic-dialog /> outlet is in the ' +
          'page, so nothing renders it. Place <gog-dynamic-dialog /> once in the root component. ' +
          'Before 21.21.0 the outlet was <gog-dialog />, which is now the declarative dialog.',
      );
    });
  }

  private dialogZBase(): number {
    const body = this.document.body;
    if (!this.isBrowser || !body) return DEFAULT_DIALOG_Z;
    return resolveNumberToken(body, '--gog-dialog-z', DEFAULT_DIALOG_Z);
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
