/*
 * `@guildofgleks/ui/primeng-compat` -- PrimeNG's services over this library's, so that an app moves by
 * changing an import (docs/primeng-compat.md). The root does not export it: `DialogService` here and
 * in `@guildofgleks/ui/dialog` are two classes, and only the import says which.
 */
export { ConfirmationService, ConfirmEventType } from './confirmation.service';
export type { Confirmation } from './confirmation.service';
export { DialogService } from './dialog.service';
export { DynamicDialogConfig } from './dynamic-dialog-config';
export { DynamicDialogRef } from './dynamic-dialog-ref';
export { MessageService } from './message.service';
export type { ToastMessageOptions } from './message.service';
