import { type Observable, Subject } from 'rxjs';

import type { DialogHandle } from '@guildofgleks/ui/dialog';

/* eslint-disable @typescript-eslint/no-explicit-any -- as in `DynamicDialogConfig`. */

/** PrimeNG's handle on an open dialog, for the one who opened it and for the content, which injects it. */
export class DynamicDialogRef<_ComponentType = any> {
  private readonly closed = new Subject<any>();
  private readonly destroyed = new Subject<any>();
  private handle: DialogHandle<any> | null = null;

  /**
   * Emits once, however the dialog was closed, then completes: the result given to `close()`, or
   * `undefined`. A microtask after the call, where PrimeNG emitted inside it.
   */
  readonly onClose: Observable<any> = this.closed.asObservable();
  readonly onDestroy: Observable<any> = this.destroyed.asObservable();

  close(result?: any): void {
    this.handle?.close(result);
  }

  destroy(): void {
    this.close();
  }

  /** Called by `DialogService`. */
  attach(handle: DialogHandle<any>): void {
    this.handle = handle;
    void handle.afterClosed.then((result) => {
      this.closed.next(result);
      this.closed.complete();
      this.destroyed.next(null);
      this.destroyed.complete();
    });
  }
}
