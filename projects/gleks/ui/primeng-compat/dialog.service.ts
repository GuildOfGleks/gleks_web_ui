import { effect, inject, Injectable, Injector, type Type, untracked } from '@angular/core';

import { DialogService as GogDialogService } from '@guildofgleks/ui/dialog';

import { DynamicDialogConfig } from './dynamic-dialog-config';
import { DynamicDialogRef } from './dynamic-dialog-ref';
import { warnIgnored } from './ignored';

/* eslint-disable @typescript-eslint/no-explicit-any -- as in `DynamicDialogConfig`. */

/**
 * PrimeNG's `DialogService` over this library's. Needs the app's one `<gog-dynamic-dialog />`. The
 * content injects `DynamicDialogConfig` and `DynamicDialogRef` from this entry point, and whatever the
 * injector this service was created in provides.
 */
@Injectable({ providedIn: 'root' })
export class DialogService {
  private readonly dialogs = inject(GogDialogService);
  private readonly injector = inject(Injector);
  private readonly opened = new Map<DynamicDialogRef, Type<unknown>>();

  /** `null` when this service already has the component open and `duplicate` is not set. */
  open<T, DataType = any, InputValuesType extends object = any>(
    componentType: Type<T>,
    config: DynamicDialogConfig<DataType, InputValuesType>,
  ): DynamicDialogRef<T> | null {
    if (!config.duplicate && [...this.opened.values()].includes(componentType)) return null;
    warnIgnored('DialogService', config, ['footer', 'templates', 'position']);

    const ref = new DynamicDialogRef<T>();
    const { style } = config;
    const header = config.showHeader !== false;
    const closable = config.closable === true;
    const handle = this.dialogs.open({
      component: componentType,
      title: header ? config.header : undefined,
      inputs: config.inputValues as Record<string, unknown> | undefined,
      ariaLabelledBy: config.ariaLabelledBy,
      closeAriaLabel: config.closeAriaLabel,
      width: config.width ?? style?.['width'],
      maxWidth: style?.['maxWidth'] ?? style?.['max-width'],
      height: config.height ?? style?.['height'],
      modal: config.modal === true,
      closable: header && closable,
      closeOnEscape: closable && config.closeOnEscape !== false,
      closeOnBackdrop: closable && config.dismissableMask === true,
      draggable: config.draggable,
      maximizable: header && config.maximizable === true,
      injector: this.injector,
      providers: [
        { provide: DynamicDialogConfig, useValue: config },
        { provide: DynamicDialogRef, useValue: ref },
      ],
    });
    this.opened.set(ref, componentType);
    let before = false;
    const following = effect(
      () => {
        const maximized = handle.maximized();
        if (maximized !== before) untracked(() => ref.maximize({ maximized }));
        before = maximized;
      },
      { injector: this.injector },
    );
    void handle.afterClosed.then(() => {
      following.destroy();
      this.opened.delete(ref);
    });
    ref.attach(handle);
    return ref;
  }
}
