import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogPicklistComponent, GogPicklistOptionDirective, type GogSize } from '@guildofgleks/ui';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-picklist-page',
  imports: [
    GogPicklistComponent,
    GogPicklistOptionDirective,
    ReactiveFormsModule,
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
  ],
  templateUrl: './picklist-page.html',
  styleUrl: './picklist-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PicklistPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly states = ['default', 'disabled', 'errorMessage'] as const;

  protected readonly users = [
    { id: 1, name: 'Ann Archer', email: 'ann@example.com' },
    { id: 2, name: 'Ben Baker', email: 'ben@example.com' },
    { id: 3, name: 'Cid Carver', email: 'cid@example.com' },
    { id: 4, name: 'Dan Dyer', email: 'dan@example.com', disabled: true },
    { id: 5, name: 'Eve Fletcher', email: 'eve@example.com' },
    { id: 6, name: 'Fay Gardener', email: 'fay@example.com' },
    { id: 7, name: 'Gus Hunter', email: 'gus@example.com' },
    { id: 8, name: 'Hal Mason', email: 'hal@example.com' },
    { id: 9, name: 'Ivy Miller', email: 'ivy@example.com' },
    { id: 10, name: 'Jon Potter', email: 'jon@example.com' },
    { id: 11, name: 'Kim Smith', email: 'kim@example.com' },
    { id: 12, name: 'Lee Taylor', email: 'lee@example.com' },
  ];
  protected readonly few = this.users.slice(0, 4);

  protected readonly team = signal([3, 1]);
  protected readonly control = new FormControl<number[]>([], {
    nonNullable: true,
    validators: Validators.required,
  });

  protected readonly a11yStates = ['default', 'disabled'] as const;
  protected readonly listColumn = ['listbox'] as const;
}
