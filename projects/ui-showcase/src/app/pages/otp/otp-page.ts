import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogOtpComponent, type GogSize } from '@guildofgleks/ui';

import { DocAttrs } from '../../doc/doc-attrs';
import { DocCell, DocMatrix } from '../../doc/doc-matrix';
import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

@Component({
  selector: 'app-otp-page',
  imports: [
    GogOtpComponent,
    ReactiveFormsModule,
    DocAttrs,
    DocCell,
    DocMatrix,
    DocPage,
    DocSection,
  ],
  templateUrl: './otp-page.html',
  styleUrl: './otp-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly states = ['default', 'disabled', 'errorMessage'] as const;

  protected readonly code = signal('');
  protected readonly completed = signal('nothing yet');
  protected readonly control = new FormControl('', Validators.required);

  protected readonly a11yStates = ['default', 'alphanumeric', 'masked'] as const;
  protected readonly inputColumn = ['input'] as const;
}
