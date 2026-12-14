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
 * What `gog-dialog-window` hands the outlet: a component that stamps the window's own template.
 * Internal — the outlet only ever renders components, so a template travels inside one.
 */
@Component({
  selector: 'gog-dialog-window-content',
  imports: [NgTemplateOutlet],
  template: `<ng-container [ngTemplateOutlet]="template" />`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDialogWindowContentComponent {
  protected readonly template = inject<TemplateRef<unknown>>(DIALOG_DATA);
}

/**
 * A dialog written in the template that owns it, opened and closed by `[(open)]`:
 *
 * ```html
 * <gog-dialog-window [(open)]="editing" title="Edit project">
 *   <app-project-form [project]="project()" (saved)="editing.set(false)" />
 * </gog-dialog-window>
 * ```
 *
 * It renders through the same `<gog-dialog />` outlet as `DialogService.open()` — stacking, focus
 * trap, Escape, scroll lock and focus return are that one implementation. The content belongs to
 * this template: its bindings, its injector (a lazy route's services resolve) and its change
 * detection are the declaring component's. The options are read when the dialog opens.
 */
@Component({
  selector: 'gog-dialog-window',
  template: `<ng-template #content><ng-content /></ng-template>`,
  styles: `
    :host {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDialogWindowComponent {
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
  /** Whether the header drags the dialog. */
  readonly draggable = input(true, { transform: booleanAttribute });
  readonly role = input<'dialog' | 'alertdialog'>('dialog');
  readonly width = input<string | undefined>(undefined);
  readonly maxWidth = input<string | undefined>(undefined);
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
    inject(DestroyRef).onDestroy(() => this.hide());
  }

  private show(template: TemplateRef<unknown>): void {
    if (this.handle) return;
    const handle = this.dialogs.open({
      component: GogDialogWindowContentComponent,
      data: template,
      injector: this.injector,
      title: this.title(),
      ariaLabelledBy: this.ariaLabelledBy(),
      modal: this.modal(),
      closable: this.closable(),
      draggable: this.draggable(),
      role: this.role(),
      width: this.width(),
      maxWidth: this.maxWidth(),
      closeIconName: this.closeIconName(),
      closeAriaLabel: this.closeAriaLabel(),
    });
    this.handle = handle;
    void handle.afterClosed.then(() => {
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
