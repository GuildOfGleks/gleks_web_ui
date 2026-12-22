import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ApiTableComponent, type ApiRow } from '../../shared/api-table/api-table';
import { DemoComponent } from '../../shared/demo/demo';
import { GlobalConfigNote } from '../../shared/global-config-note/global-config-note';
import { MarkdownComponent } from '../../shared/markdown/markdown';
import { SinceBadgeComponent } from '../../shared/since-badge/since-badge';
import { TOKEN_SECTIONS } from '../theming-page/token-reference-data';
import { PICKLIST_EXAMPLES } from '../../../examples/picklist/sources.generated';
import { PicklistOverviewExample } from '../../../examples/picklist/picklist-overview/example';
import { PicklistTemplateExample } from '../../../examples/picklist/picklist-template/example';
import { PicklistStringsExample } from '../../../examples/picklist/picklist-strings/example';
import { PicklistStatesExample } from '../../../examples/picklist/picklist-states/example';
import { PicklistFormsExample } from '../../../examples/picklist/picklist-forms/example';

const PICKLIST_INPUTS: readonly ApiRow[] = [
  {
    name: 'options',
    type: 'readonly TOption[]',
    default: '[]',
    description: 'Your own objects, or plain strings and numbers.',
  },
  {
    name: 'value',
    type: 'TValue[] (model)',
    default: '[]',
    description: 'The right list, in its order. A value with no option is kept and not drawn.',
  },
  {
    name: 'optionLabel',
    type: 'accessor',
    default: "'name'",
    description: 'A path or a function.',
  },
  {
    name: 'optionValue',
    type: 'accessor | null',
    default: "'id'",
    description: 'null emits the option itself.',
  },
  {
    name: 'optionDisabled',
    type: 'accessor',
    default: "'disabled'",
    description: 'A disabled option stays in the list it is in.',
  },
  {
    name: 'dataKey',
    type: 'string',
    default: "''",
    description: 'With [optionValue]="null": the field that says which option a chosen copy is.',
  },
  {
    name: 'sourceLabel',
    type: 'string',
    default: "'Available'",
    description: "The left list's title. Unset, GOG_CONFIG.labels.picklistSource.",
  },
  {
    name: 'targetLabel',
    type: 'string',
    default: "'Selected'",
    description: "The right list's title. Unset, GOG_CONFIG.labels.picklistTarget.",
  },
  {
    name: 'filter',
    type: 'boolean',
    default: 'false',
    description: 'A search box over each list.',
  },
  { name: 'filterPlaceholder', type: 'string', default: "'Search...'", description: '' },
  { name: 'filterEmptyMessage', type: 'string', default: "'No matches'", description: '' },
  {
    name: 'filterMatch',
    type: '((option, query) => boolean) | null',
    default: 'null',
    description: '',
  },
  {
    name: 'reorder',
    type: 'boolean',
    default: 'false',
    description: 'Up and down buttons, and Alt with the arrows, for the right list.',
  },
  {
    name: 'height',
    type: 'string',
    default: '--gog-picklist-height',
    description: 'Of each list.',
  },
  { name: 'label', type: 'string', default: "''", description: '' },
  { name: 'ariaLabel', type: 'string', default: "''", description: '' },
  { name: 'disabled', type: 'boolean', default: 'false', description: '' },
  {
    name: 'size',
    type: 'GogSize | undefined',
    default: "'md'",
    description: 'Unset, GOG_CONFIG.control.size.',
  },
  { name: 'errorMessage', type: 'string', default: "''", description: '' },
  {
    name: 'errorDisplay',
    type: 'GogErrorDisplay | undefined',
    default: "'manual'",
    description: 'Unset, GOG_CONFIG.control.errorDisplay.',
  },
];

const PICKLIST_SLOTS: readonly ApiRow[] = [
  {
    name: 'gogPicklistOption',
    type: '$implicit: TOption, label, marked, disabled',
    description:
      'The row, in both lists. Bind gogPicklistOptionTypeOf to the same options to type it.',
  },
];

@Component({
  selector: 'app-picklist-doc-page',
  imports: [
    ApiTableComponent,
    DemoComponent,
    GlobalConfigNote,
    MarkdownComponent,
    RouterLink,
    SinceBadgeComponent,
  ],
  templateUrl: './picklist-doc-page.html',
  styleUrl: './picklist-doc-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PicklistDocPage {
  protected readonly picklistInputs = PICKLIST_INPUTS;
  protected readonly picklistSlots = PICKLIST_SLOTS;
  protected readonly styleTokens =
    TOKEN_SECTIONS.find((section) => section.id === 'picklist')?.tokens ?? [];

  protected readonly sources = PICKLIST_EXAMPLES;
  protected readonly examples = {
    overview: PicklistOverviewExample,
    template: PicklistTemplateExample,
    strings: PicklistStringsExample,
    states: PicklistStatesExample,
    forms: PicklistFormsExample,
  };

  protected readonly importSnippet =
    "```typescript\nimport { GogPicklistComponent } from '@guildofgleks/ui';\n\n@Component({\n  // ...\n  imports: [GogPicklistComponent],\n})\n```";
}
