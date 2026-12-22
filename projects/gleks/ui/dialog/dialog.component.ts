import { NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  effect,
  inject,
  Injector,
  input,
  model,
  type TemplateRef,
  untracked,
  viewChild,
} from '@angular/core';
import { GogIconName } from '@guildofgleks/ui/shared';

import { type DialogHandle, DialogService } from './dialog.service';
import { DIALOG_DATA } from './dialog.tokens';

/**
 * What `gog-dialog` hands the outlet: a component that stamps the window's own template.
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
 * A dialog written in the template that owns it, opened and closed by `[(open)]`:
 *
 * ```html
 * <gog-dialog [(open)]="editing" title="Edit project">
 *   <app-project-form [project]="project()" (saved)="editing.set(false)" />
 * </gog-dialog>
 * ```
 *
 * It renders through the same `<gog-dynamic-dialog />` outlet as `DialogService.open()` — stacking, focus
 * trap, Escape, scroll lock and focus return are that one implementation. The content belongs to
 * this template: its bindings, its injector (a lazy route's services resolve) and its change
 * detection are the declaring component's. The options are read when the dialog opens.
 */
@Component({
  selector: 'gog-dialog',
  template: `<ng-template #content><ng-content /></ng-template>`,
  styles: `
    :host {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDialogComponent {
  private readonly dialogs = inject(DialogService);
  private readonly injector = inject(Injector);

  /** Whether the dialog is open. Two-way: Escape, the close button and the backdrop set it `false`. */
  readonly open = model(false);
  /** Heading shown in the dialog's header, and the dialog's accessible name. */
  readonly title = input<string | undefined>(undefined);
  /** Id of a heading inside the content that names the dialog; wins over `title`. */
  readonly ariaLabelledBy = input<string | undefined>(undefined);
  /** `false` leaves the page usable: no dim, no focus trap, no scroll lock. */
  readonly modal = input(true, { transform: booleanAttribute });
  /** Whether the header shows a close button. */
  readonly closable = input(true, { transform: booleanAttribute });
  /** Whether Escape closes the dialog. Unset, it does when `closable`. */
  readonly closeOnEscape = input<boolean | undefined>(undefined);
  /**
   * Whether a press on the backdrop closes a modal dialog. Unset, it does when `closable`. Turn it
   * off for a form, where a stray press would lose what was typed.
   */
  readonly closeOnBackdrop = input<boolean | undefined>(undefined);
  /** Whether the header drags the dialog. */
  readonly draggable = input(true, { transform: booleanAttribute });
  /** Whether the header has a button that makes the dialog fill the window, and puts it back. */
  readonly maximizable = input(false, { transform: booleanAttribute });
  /**
   * Whether the dialog fills the window. Two-way, and followed while it is open; closing leaves it as
   * it is, so the dialog opens again the way it was left.
   */
  readonly maximized = model(false);
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  readonly width = input<string | undefined>(undefined);
  readonly maxWidth = input<string | undefined>(undefined);
  /** Unset, as tall as the content. */
  readonly height = input<string | undefined>(undefined);
  readonly closeIconName = input<GogIconName | undefined>(undefined);
  /** Accessible name of the close button; `GOG_CONFIG.labels.closeDialog` when unset. */
  readonly closeAriaLabel = input<string | undefined>(undefined);

  private readonly content = viewChild<TemplateRef<unknown>>('content');
  private handle: DialogHandle<unknown> | null = null;

  constructor() {
    effect(() => {
      const template = this.content();
      const open = this.open();
      if (!template) return;
      untracked(() => (open ? this.show(template) : this.hide()));
    });
    effect(() => {
      const maximized = this.maximized();
      untracked(() => this.handle?.setMaximized(maximized));
    });
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  private show(template: TemplateRef<unknown>): void {
    if (this.handle) return;
    const handle = this.dialogs.open({
      component: GogDialogContentComponent,
      data: template,
      injector: this.injector,
      title: this.title(),
      ariaLabelledBy: this.ariaLabelledBy(),
      modal: this.modal(),
      closable: this.closable(),
      closeOnEscape: this.closeOnEscape(),
      closeOnBackdrop: this.closeOnBackdrop(),
      draggable: this.draggable(),
      maximizable: this.maximizable(),
      maximized: this.maximized(),
      role: this.role(),
      width: this.width(),
      maxWidth: this.maxWidth(),
      height: this.height(),
      closeIconName: this.closeIconName(),
      closeAriaLabel: this.closeAriaLabel(),
    });
    this.handle = handle;
    const following = effect(
      () => {
        const maximized = handle.maximized();
        untracked(() => this.maximized.set(maximized));
      },
      { injector: this.injector },
    );
    void handle.afterClosed.then(() => {
      following.destroy();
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
