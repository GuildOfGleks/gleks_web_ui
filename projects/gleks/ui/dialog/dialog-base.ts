import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  Directive,
  effect,
  inject,
  Injector,
  input,
  model,
  type Signal,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { GogIconName } from '@guildofgleks/ui/shared';

import { type DialogConfig, type DialogHandle, DialogService } from './dialog.service';
import { DIALOG_DATA } from './dialog.tokens';

/**
 * What a declarative dialog hands the outlet: a component that stamps the window's own template.
 * Internal — the outlet only ever renders components, so a template travels inside one.
 */
@Component({
  selector: 'gog-dialog-content',
  imports: [NgTemplateOutlet],
  template: `<ng-container [ngTemplateOutlet]="template" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDialogContentComponent {
  protected readonly template = inject<TemplateRef<unknown>>(DIALOG_DATA);
}

/**
 * What `gog-dialog` and `gog-drawer` share: `[(open)]` over `DialogService`, and the options both take.
 * A subclass has two templates in its view, `#content` and `#footer`.
 *
 * Exported because both extend it; it is not meant to be used or subclassed by consumers.
 */
@Directive()
export abstract class GogDialogBase {
  private readonly dialogs = inject(DialogService);
  protected readonly injector = inject(Injector);

  /** Whether it is open. Two-way: Escape, the close button and the backdrop set it `false`. */
  readonly open = model(false);
  /** Heading shown in the header, and the accessible name. */
  readonly title = input<string | undefined>(undefined);
  /** Id of a heading inside the content that names it; wins over `title`. */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** `false` leaves the page usable: no dim, no focus trap, no scroll lock. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Whether the header shows a close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Whether Escape closes it. Unset, it does when `closable`. */
  readonly closeOnEscape = input<boolean | undefined>(undefined);
  /**
   * Whether a press on the backdrop closes it while it is modal. Unset, it does when `closable`. Turn
   * it off for a form, where a stray press would lose what was typed.
   */
  readonly closeOnBackdrop = input<boolean | undefined>(undefined);
  readonly closeIconName = input<GogIconName | undefined>(undefined);
  /** Accessible name of the close button; `GOG_CONFIG.labels.closeDialog` when unset. */
  readonly closeAriaLabel = input<string | undefined>(undefined);

  private readonly content = viewChild<TemplateRef<unknown>>('content');
  private readonly footer = viewChild<TemplateRef<unknown>>('footer');
  /** The projected footer element's directive, if there is one now. */
  protected abstract readonly footerSlot: Signal<unknown>;
  private readonly footerTemplate = computed(() =>
    this.footerSlot() ? (this.footer() ?? null) : null,
  );
  protected handle: DialogHandle<unknown> | null = null;

  constructor() {
    effect(() => {
      const template = this.content();
      const open = this.open();
      if (!template) return;
      untracked(() => (open ? this.show(template) : this.hide()));
    });
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  /** The options that are the subclass's own, read when it opens. */
  protected abstract options(): Partial<DialogConfig>;

  /** Called with each new handle; what it returns is called once the dialog has closed. */
  protected opened(handle: DialogHandle<unknown>): () => void {
    void handle;
    return () => undefined;
  }

  private show(template: TemplateRef<unknown>): void {
    if (this.handle) return;
    const handle = this.dialogs.open({
      component: GogDialogContentComponent,
      data: template,
      footer: this.footerTemplate,
      injector: this.injector,
      title: this.title(),
      ariaLabelledBy: this.ariaLabelledBy(),
      modal: this.modal(),
      closable: this.closable(),
      closeOnEscape: this.closeOnEscape(),
      closeOnBackdrop: this.closeOnBackdrop(),
      closeIconName: this.closeIconName(),
      closeAriaLabel: this.closeAriaLabel(),
      ...this.options(),
    });
    this.handle = handle;
    const closed = this.opened(handle);
    void handle.afterClosed.then(() => {
      closed();
      // Closed by the dialog itself (Escape, close button, backdrop, closeAll): report it.
      if (this.handle !== handle) return;
      this.handle = null;
      this.open.set(false);
    });
  }

  private hide(): void {
    const handle = this.handle;
    this.handle = null;
    handle?.close();
  }
}
