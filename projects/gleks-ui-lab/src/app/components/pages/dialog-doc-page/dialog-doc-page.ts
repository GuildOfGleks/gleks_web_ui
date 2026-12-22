import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { DIALOG_EXAMPLES } from '../../../examples/dialog/sources.generated';
import { DialogCloseIconExample } from '../../../examples/dialog/dialog-close-icon/example';
import { DialogConfigExample } from '../../../examples/dialog/dialog-config/example';
import { DialogContentExample } from '../../../examples/dialog/dialog-content/example';
import { DialogLongExample } from '../../../examples/dialog/dialog-long/example';
import { DialogOverviewExample } from '../../../examples/dialog/dialog-overview/example';
import { DialogStackExample } from '../../../examples/dialog/dialog-stack/example';
import { DialogWidthExample } from '../../../examples/dialog/dialog-width/example';
import { DialogWindowExample } from '../../../examples/dialog/dialog-window/example';
import { DialogFooterExample } from '../../../examples/dialog/dialog-footer/example';
import { DialogMaximizableExample } from '../../../examples/dialog/dialog-maximizable/example';
import { DialogConfirmExample } from '../../../examples/dialog/dialog-confirm/example';
import { DialogConfirmAnchorExample } from '../../../examples/dialog/dialog-confirm-anchor/example';
import { DialogInjectorExample } from '../../../examples/dialog/dialog-injector/example';

const CONFIG_OPTIONS: readonly ApiRow[] = [
  {
    name: 'component',
    type: 'Type<unknown>',
    default: 'required',
    description: 'The component rendered as the dialog body.',
  },
  {
    name: 'title',
    type: 'string',
    default: 'undefined',
    description:
      "Header title, and the dialog's accessible name unless ariaLabelledBy is set. The header renders if either title or closable is set. A dialog with neither title nor ariaLabelledBy is unnamed, and dev mode warns.",
  },
  {
    name: 'ariaLabelledBy',
    type: 'string',
    default: 'undefined',
    description:
      'Id of a heading inside the body component that names the dialog; wins over title. Use it when the content shows its own heading, rather than repeating it as a title above — GogConfirmationDialogComponent renders its heading with data.titleId for exactly this.',
    since: '21.15.0',
  },
  {
    name: 'data',
    type: 'unknown',
    default: 'undefined',
    description: 'Passed to the body component via the DIALOG_DATA injection token.',
  },
  {
    name: 'modal',
    type: 'boolean',
    default: 'true',
    description:
      'Dims the page, locks body scroll, traps Tab focus inside the panel, and restores focus to the trigger on close. false leaves the page usable: a press on it reaches the page and leaves the dialog open (since 21.15.0), which then closes by its own buttons, the close button or Escape.',
  },
  {
    name: 'closable',
    type: 'boolean',
    default: 'true',
    description: 'Shows the header close button and enables Escape/backdrop-click to close.',
  },
  {
    name: 'draggable',
    type: 'boolean',
    default: 'true',
    description:
      'Lets the header be dragged to reposition the panel. Only takes effect when a header renders.',
  },
  {
    name: 'closeIconName',
    type: 'GogIconName',
    default: "'close'",
    description: 'Icon for the header close button.',
  },
  {
    name: 'closeIconTemplate',
    type: 'TemplateRef<unknown> | null',
    default: 'null',
    description: 'Replaces the close button icon entirely.',
  },
  {
    name: 'width',
    type: 'string',
    default: "'auto'",
    description: 'CSS width of the panel.',
  },
  {
    name: 'maxWidth',
    type: 'string',
    default: "'90vw'",
    description: 'CSS max-width of the panel.',
  },
  {
    name: 'role',
    type: "'dialog' | 'alertdialog'",
    default: "'dialog'",
    description: "ARIA role for the panel. Use 'alertdialog' for confirmation-style prompts.",
  },
  {
    name: 'zIndex',
    type: 'number',
    default: '--gog-dialog-z, then one more per dialog',
    description:
      'Backdrop z-index. The token follows --gog-z-base, since 21.21.0: the base plus 1000. Dropdowns rendered inside the dialog use zIndex + 10.',
  },
  {
    name: 'closeAriaLabel',
    type: 'string',
    default: "'Close dialog'",
    description: 'The close button’s name. Unset, GOG_CONFIG.labels.closeDialog.',
  },
  {
    name: 'ariaDescribedBy',
    type: 'string',
    default: 'undefined',
    description: 'The id of text in the body that describes the dialog.',
    since: '21.21.0',
  },
  {
    name: 'maximized',
    type: 'boolean',
    default: 'false',
    description: 'Opens it filling the window.',
    since: '21.21.0',
  },
  {
    name: 'closeOnEscape',
    type: 'boolean',
    default: 'closable',
    description: 'Escape alone.',
    since: '21.21.0',
  },
  {
    name: 'closeOnBackdrop',
    type: 'boolean',
    default: 'closable',
    description: 'A press beside the dialog alone.',
    since: '21.21.0',
  },
  {
    name: 'height',
    type: 'string',
    default: 'the content',
    description: 'CSS height of the panel.',
    since: '21.21.0',
  },
  {
    name: 'side',
    type: "'start' | 'end' | 'top' | 'bottom'",
    default: 'undefined',
    description: 'Opens it as a drawer at that edge of the window.',
    since: '21.21.0',
  },
  {
    name: 'maximizable',
    type: 'boolean',
    default: 'false',
    description: 'A header button that makes it fill the window.',
    since: '21.21.0',
  },
  {
    name: 'inputs',
    type: 'Record<string, unknown>',
    default: 'undefined',
    description: "The body component's own inputs, set by name.",
    since: '21.21.0',
  },
  {
    name: 'injector',
    type: 'Injector',
    default: 'undefined',
    description: 'The parent injector of the body, for services of a lazy route or a component.',
    since: '21.21.0',
  },
  {
    name: 'providers',
    type: 'StaticProvider[]',
    default: 'undefined',
    description: 'Tokens of your own for the body. DIALOG_DATA and DIALOG_REF always win.',
    since: '21.21.0',
  },
];

const SERVICE_METHODS: readonly ApiRow[] = [
  {
    name: 'open<TResult>(config: DialogConfig): DialogHandle<TResult>',
    description:
      'Opens a dialog. Returns a handle with close(result?) and an afterClosed promise that resolves once the dialog closes, with whatever value close() was called with.',
  },
  {
    name: 'closeAll(result?: unknown): void',
    description: 'Closes every open dialog, resolving each afterClosed with the same result.',
  },
];

const INJECTION_TOKENS: readonly ApiRow[] = [
  {
    name: 'DIALOG_DATA: InjectionToken<unknown>',
    description: 'Inject inside the body component to read the data passed to open().',
  },
  {
    name: 'DIALOG_REF: InjectionToken<DialogRef<unknown>>',
    description:
      'Inject inside the body component to call close(result?) and dismiss the dialog from within.',
  },
];

const WINDOW_INPUTS: readonly ApiRow[] = [
  {
    name: 'open',
    type: 'boolean (model)',
    default: 'false',
    description: 'Escape, the close button and the backdrop set it to false; so may you.',
    since: '21.21.0',
  },
  {
    name: 'title',
    type: 'string | undefined',
    default: 'undefined',
    description: 'The header, and the name. This or ariaLabelledBy is needed.',
    since: '21.21.0',
  },
  {
    name: 'ariaLabelledBy',
    type: 'string | undefined',
    default: 'undefined',
    description: 'The id of a heading of your own; wins over title.',
    since: '21.21.0',
  },
  {
    name: 'modal, closable, draggable',
    type: 'boolean',
    default: 'true',
    description: 'As in DialogConfig, below.',
    since: '21.21.0',
  },
  {
    name: 'maximizable',
    type: 'boolean',
    default: 'false',
    description: 'A header button that makes it fill the window.',
    since: '21.21.0',
  },
  {
    name: 'maximized',
    type: 'boolean (model)',
    default: 'false',
    description: 'Whether it does. Kept when the dialog closes.',
    since: '21.21.0',
  },
  {
    name: 'closeOnEscape, closeOnBackdrop',
    type: 'boolean | undefined',
    default: 'closable',
    description: 'Each way out by itself.',
    since: '21.21.0',
  },
  {
    name: 'width, maxWidth, height',
    type: 'string | undefined',
    default: "'auto', '90vw', the content",
    description: 'CSS lengths.',
    since: '21.21.0',
  },
  {
    name: 'role',
    type: "'dialog' | 'alertdialog'",
    default: "'dialog'",
    description: '',
    since: '21.21.0',
  },
  {
    name: 'closeIconName',
    type: 'GogIconName | undefined',
    default: "'close'",
    description: '',
    since: '21.21.0',
  },
  {
    name: 'closeAriaLabel',
    type: 'string | undefined',
    default: "'Close dialog'",
    description: 'Unset, GOG_CONFIG.labels.closeDialog.',
    since: '21.21.0',
  },
];

const WINDOW_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogDialogFooter',
    type: 'an element of yours',
    description:
      'The row of buttons that stays while the content scrolls. A component opened by DialogService cannot have one.',
    since: '21.21.0',
  },
];

const CONFIRM_OPTIONS: readonly ApiRow[] = [
  {
    name: 'title',
    type: 'string',
    default: 'required',
    description: 'The question.',
    since: '21.21.0',
  },
  {
    name: 'description',
    type: 'string',
    default: 'undefined',
    description: 'Read out with the question.',
    since: '21.21.0',
  },
  {
    name: 'confirmText, cancelText',
    type: 'string',
    default: "'Confirm', 'Cancel'",
    description: 'Unset, GOG_CONFIG.labels.confirm and cancel.',
    since: '21.21.0',
  },
  {
    name: 'severity',
    type: 'GogSeverity',
    default: "'accent'",
    description: "'danger' opens with the focus on Cancel.",
    since: '21.21.0',
  },
  { name: 'icon', type: 'GogIconName', default: 'undefined', description: '', since: '21.21.0' },
  {
    name: 'action',
    type: '() => void | Promise | Observable',
    default: 'undefined',
    description: 'Runs on confirming; the dialog waits for it.',
    since: '21.21.0',
  },
  {
    name: 'anchor',
    type: 'Event | HTMLElement',
    default: 'undefined',
    description: 'Asks in a popover beside it instead of a dialog.',
    since: '21.21.0',
  },
];

const CONFIRM_METHODS: readonly ApiRow[] = [
  {
    name: 'ask(options): Promise<boolean>',
    description: 'Asks. Never resolves to undefined.',
    since: '21.21.0',
  },
  {
    name: 'dismiss()',
    description: 'Answers false to every question that is open.',
    since: '21.21.0',
  },
];

@Component({
  selector: 'app-dialog-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './dialog-doc-page.html',
  styleUrl: './dialog-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DialogDocPage {
  protected readonly configOptions = CONFIG_OPTIONS;
  protected readonly serviceMethods = SERVICE_METHODS;
  protected readonly injectionTokens = INJECTION_TOKENS;
  protected readonly windowInputs = WINDOW_INPUTS;
  protected readonly windowSlots = WINDOW_SLOTS;
  protected readonly confirmOptions = CONFIRM_OPTIONS;
  protected readonly confirmMethods = CONFIRM_METHODS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'dialog')?.tokens ?? [];

  protected readonly sources = DIALOG_EXAMPLES;
  protected readonly examples = {
    overview: DialogOverviewExample,
    config: DialogConfigExample,
    content: DialogContentExample,
    width: DialogWidthExample,
    long: DialogLongExample,
    closeIcon: DialogCloseIconExample,
    stack: DialogStackExample,
    window: DialogWindowExample,
    footer: DialogFooterExample,
    maximizable: DialogMaximizableExample,
    confirm: DialogConfirmExample,
    confirmAnchor: DialogConfirmAnchorExample,
    injector: DialogInjectorExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogDynamicDialogComponent, DialogService } from '@guildofgleks/ui/dialog';\n\n@Component({\n  // ...\n  imports: [GogDynamicDialogComponent],\n})\nexport class AppComponent {\n  // Mount <gog-dynamic-dialog /> once, near the root of your app.\n}\n```";
}
