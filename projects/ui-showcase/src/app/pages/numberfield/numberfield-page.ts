import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  GogButtonComponent,
  GogInputAddonStartDirective,
  GogInputGroupComponent,
  GogInputGroupTextDirective,
  GogInputfieldComponent,
  GogNumberfieldComponent,
  type GogFloatLabelVariant,
  type GogSize,
} from '@guildofgleks/ui';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-numberfield-page',
  imports: [
    GogButtonComponent,
    GogInputAddonStartDirective,
    GogInputGroupComponent,
    GogInputGroupTextDirective,
    GogInputfieldComponent,
    GogNumberfieldComponent,
    ReactiveFormsModule,
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
  ],
  templateUrl: './numberfield-page.html',
  styleUrl: './numberfield-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly states = [
    'default',
    'showButtons',
    'disabled',
    'readonly',
    'errorMessage',
  ] as const;
  protected readonly floats: readonly GogFloatLabelVariant[] = ['none', 'in', 'on', 'over'];

  protected readonly locales = ['en-US', 'uk-UA', 'de-DE', 'fr-CH', 'en-IN', 'ar-EG'] as const;
  protected readonly formats = ['plain', 'currency="EUR"', 'fractionDigits="0"'] as const;

  protected readonly amount = signal<number | null>(1234567.5);
  protected readonly weight = signal<number | null>(12.5);
  protected readonly quantity = signal<number | null>(3);
  protected readonly change = signal<number | null>(-5);

  protected readonly control = new FormControl<number | null>(null, [
    Validators.required,
    Validators.min(100),
  ]);

  protected readonly a11yStates = ['min="0" max="99" suffix=" kg"', 'no value'] as const;
  protected readonly inputColumn = ['input'] as const;
}
