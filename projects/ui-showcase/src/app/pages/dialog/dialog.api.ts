import {
  GogConfirmationDialogComponent,
  GogDialogComponent,
  GogDialogFooterDirective,
  GogDynamicDialogComponent,
} from '@guildofgleks/ui/dialog';

import type { DocApi } from '../../doc/doc-api';

/**
 * The outlet and the confirmation dialog have no inputs: everything they show comes from
 * `DialogService.open(config)` or a `gog-dialog`, the declarative path to the same outlet.
 */
export const DIALOG_API: readonly DocApi[] = [
  { type: GogDynamicDialogComponent, inputs: [], outputs: [] },
  {
    type: GogDialogComponent,
    inputs: [
      { name: 'open', type: 'boolean (model)', default: 'false' },
      { name: 'title', type: 'string | undefined', default: 'undefined' },
      {
        name: 'ariaLabelledBy',
        type: 'string | undefined',
        default: 'undefined — wins over title',
      },
      { name: 'modal', type: 'boolean', default: 'true' },
      { name: 'closable', type: 'boolean', default: 'true' },
      { name: 'closeOnEscape', type: 'boolean | undefined', default: 'undefined — as closable' },
      { name: 'closeOnBackdrop', type: 'boolean | undefined', default: 'undefined — as closable' },
      { name: 'draggable', type: 'boolean', default: 'true' },
      { name: 'maximizable', type: 'boolean', default: 'false' },
      { name: 'maximized', type: 'boolean (model)', default: 'false' },
      { name: 'role', type: "'dialog' | 'alertdialog'", default: "'dialog'" },
      { name: 'width', type: 'string | undefined', default: "undefined — 'auto'" },
      { name: 'maxWidth', type: 'string | undefined', default: "undefined — '90vw'" },
      { name: 'height', type: 'string | undefined', default: 'undefined — the content’s' },
      { name: 'closeIconName', type: 'GogIconName | undefined', default: "undefined — 'close'" },
      {
        name: 'closeAriaLabel',
        type: 'string | undefined',
        default: "GOG_CONFIG.labels.closeDialog, then 'Close dialog'",
      },
    ],
    outputs: [
      { name: 'openChange', payload: 'boolean' },
      { name: 'maximizedChange', payload: 'boolean' },
    ],
  },
  { type: GogDialogFooterDirective, inputs: [], outputs: [] },
  { type: GogConfirmationDialogComponent, inputs: [], outputs: [] },
];

/** `DialogConfig`, the object `DialogService.open()` takes. Read against `dialog.service.ts`. */
export const DIALOG_CONFIG_ROWS: readonly {
  readonly name: string;
  readonly type: string;
  readonly default: string;
}[] = [
  { name: 'component', type: 'Type<unknown> (required)', default: '—' },
  { name: 'title', type: 'string', default: 'undefined — no heading, no aria-labelledby' },
  { name: 'data', type: 'TData', default: 'undefined — read with inject(DIALOG_DATA)' },
  { name: 'modal', type: 'boolean', default: 'true' },
  { name: 'inputs', type: 'Record<string, unknown>', default: 'undefined' },
  { name: 'closable', type: 'boolean', default: 'true' },
  { name: 'closeOnEscape', type: 'boolean', default: 'as closable' },
  { name: 'closeOnBackdrop', type: 'boolean', default: 'as closable' },
  { name: 'draggable', type: 'boolean', default: 'true — needs a header to drag by' },
  { name: 'maximizable', type: 'boolean', default: 'false' },
  { name: 'maximized', type: 'boolean', default: 'false' },
  {
    name: 'ariaLabelledBy',
    type: 'string',
    default: 'undefined — wins over title; with neither, no name and a dev-mode warning',
  },
  { name: 'ariaDescribedBy', type: 'string', default: 'undefined' },
  { name: 'role', type: "'dialog' | 'alertdialog'", default: "'dialog'" },
  { name: 'width', type: 'string', default: "'auto'" },
  { name: 'maxWidth', type: 'string', default: "'90vw'" },
  { name: 'height', type: 'string', default: 'the content’s' },
  { name: 'side', type: 'GogDrawerSide', default: 'undefined — a dialog; set, a drawer' },
  { name: 'closeIconName', type: 'GogIconName', default: "'close'" },
  { name: 'closeIconTemplate', type: 'TemplateRef<unknown> | null', default: 'null' },
  {
    name: 'closeAriaLabel',
    type: 'string',
    default: "GOG_CONFIG.labels.closeDialog, then 'Close dialog'",
  },
  {
    name: 'zIndex',
    type: 'number',
    default: '--gog-dialog-z (1000 + --gog-z-base), then one higher per dialog',
  },
  {
    name: 'injector',
    type: 'Injector',
    default:
      "the <gog-dynamic-dialog /> outlet's — pass inject(Injector) for the opener's providers",
  },
  {
    name: 'providers',
    type: 'StaticProvider[]',
    default: '[] — DIALOG_DATA and DIALOG_REF are provided after them and win',
  },
];
