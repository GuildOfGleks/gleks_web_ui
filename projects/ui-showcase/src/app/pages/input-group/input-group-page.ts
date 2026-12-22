import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogAutocompleteComponent,
  GogButtonComponent,
  GogButtonDirective,
  GogIconComponent,
  GogInputfieldComponent,
  GogInputGroupComponent,
  GogInputGroupTextDirective,
  GogMultiselectComponent,
  GogSelectComponent,
  type GogFloatLabelVariant,
  type GogSize,
} from '@guildofgleks/ui';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-input-group-page',
  imports: [
    GogAutocompleteComponent,
    GogButtonComponent,
    GogButtonDirective,
    GogDatepickerComponent,
    GogIconComponent,
    GogInputfieldComponent,
    GogInputGroupComponent,
    GogInputGroupTextDirective,
    GogMultiselectComponent,
    GogSelectComponent,
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
  ],
  templateUrl: './input-group-page.html',
  styleUrl: './input-group-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly states = ['default', 'disabled', 'errorMessage'] as const;
  protected readonly floats: readonly GogFloatLabelVariant[] = ['none', 'in', 'on', 'over'];

  protected readonly codes = [
    { label: '+380', value: '380' },
    { label: '+49', value: '49' },
    { label: '+1', value: '1' },
  ];
  protected readonly code = signal<string | null>('380');
  protected readonly address = 'https://example.com';
  protected readonly phone = signal('');

  protected readonly a11yStates = ['ariaLabel="Phone"', 'ariaLabel unset'] as const;
  protected readonly groupColumn = ['group'] as const;
}
