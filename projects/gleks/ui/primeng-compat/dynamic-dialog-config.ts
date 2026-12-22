import type { Type } from '@angular/core';

/* eslint-disable @typescript-eslint/no-explicit-any -- PrimeNG's own defaults: `unknown` here would
   stop every `inject(DynamicDialogConfig).data.x` in an app from compiling. */

/**
 * PrimeNG's dialog options, and the token its content injects them by. As there, a dialog has no close
 * button and no dimmed page unless `closable` and `modal` ask for them.
 */
export class DynamicDialogConfig<DataType = any, InputValuesType extends object = any> {
  data?: DataType;
  inputValues?: InputValuesType;
  header?: string;
  showHeader?: boolean;
  ariaLabelledBy?: string;
  closeAriaLabel?: string;
  width?: string;
  height?: string;
  /** Read for `width`, `maxWidth` and `height`. */
  style?: Record<string, any> | null;
  closable?: boolean;
  closeOnEscape?: boolean;
  dismissableMask?: boolean;
  modal?: boolean;
  draggable?: boolean;
  maximizable?: boolean;
  /** Opens even while this service has the same component open. */
  duplicate?: boolean;

  // Accepted so that the app compiles; they have no effect.
  footer?: string;
  templates?: Record<string, Type<any> | undefined>;
  position?: string;
  resizable?: boolean;
  breakpoints?: any;
  contentStyle?: Record<string, any> | null;
  styleClass?: string;
  maskStyleClass?: string;
  transitionOptions?: string;
  focusOnShow?: boolean;
  focusTrap?: boolean;
  baseZIndex?: number;
  autoZIndex?: boolean;
  keepInViewport?: boolean;
  minX?: number;
  minY?: number;
  maximizeIcon?: string;
  minimizeIcon?: string;
  rtl?: boolean;
  appendTo?: any;
  pt?: any;
  unstyled?: boolean;
}
