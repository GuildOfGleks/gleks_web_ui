import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  contentChild,
  Directive,
  effect,
  input,
  model,
  untracked,
} from '@angular/core';

import { GogDialogBase } from './dialog-base';
import type { DialogConfig, DialogHandle } from './dialog.service';

/** The dialog's row of buttons, on your own element: it stays in sight while the content scrolls. */
@Directive({
  selector: '[gogDialogFooter]',
  host: { class: 'gog-dialog__footer' },
})
export class GogDialogFooterDirective {}

/**
 * A dialog written in the template that owns it, opened and closed by `[(open)]`:
 *
 * ```html
 * <gog-dialog [(open)]="editing" title="Edit project">
 *   <app-project-form [project]="project()" />
 *   <div gogDialogFooter><gog-button (gogClick)="save()">Save</gog-button></div>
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
  template: `
    <ng-template #content><ng-content /></ng-template>
    <ng-template #footer><ng-content select="[gogDialogFooter]" /></ng-template>
  `,
  styles: `
    :host {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDialogComponent extends GogDialogBase {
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

  protected override readonly footerSlot = contentChild(GogDialogFooterDirective);

  constructor() {
    super();
    effect(() => {
      const maximized = this.maximized();
      untracked(() => this.handle?.setMaximized(maximized));
    });
  }

  protected override options(): Partial<DialogConfig> {
    return {
      draggable: this.draggable(),
      maximizable: this.maximizable(),
      maximized: this.maximized(),
      role: this.role(),
      width: this.width(),
      maxWidth: this.maxWidth(),
      height: this.height(),
    };
  }

  protected override opened(handle: DialogHandle<unknown>): () => void {
    const following = effect(
      () => {
        const maximized = handle.maximized();
        untracked(() => this.maximized.set(maximized));
      },
      { injector: this.injector },
    );
    return () => following.destroy();
  }
}
