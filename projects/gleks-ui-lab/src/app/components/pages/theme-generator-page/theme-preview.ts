import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import {
  GogAlertComponent,
  GogButtonComponent,
  GogCheckboxComponent,
  GogInputfieldComponent,
  GogPanelComponent,
  GogPanelHeaderDirective,
  GogRadioGroupComponent,
  GogSelectComponent,
  GogTabComponent,
  GogTabsComponent,
  GogTagComponent,
  GogToggleComponent,
  type GogDropdownOption,
  type GogRadioOption,
} from '@guildofgleks/ui';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';
import {
  DialogService,
  GogConfirmationDialogComponent,
  type ConfirmDialogData,
} from '@guildofgleks/ui/dialog';
import { GogColumn, GogColumnBodyDirective, GogTableComponent } from '@guildofgleks/ui/table';

interface Member {
  readonly name: string;
  readonly role: string;
  readonly status: 'Active' | 'Invited' | 'Suspended';
}

const STATUS_VARIANTS = {
  Active: 'success',
  Invited: 'info',
  Suspended: 'danger',
} as const;

/** One screen an app might have, so a theme is judged as it will be met rather than part by part. */
@Component({
  selector: 'app-theme-preview',
  imports: [
    GogAlertComponent,
    GogButtonComponent,
    GogCheckboxComponent,
    GogColumn,
    GogColumnBodyDirective,
    GogDatepickerComponent,
    GogInputfieldComponent,
    GogPanelComponent,
    GogPanelHeaderDirective,
    GogRadioGroupComponent,
    GogSelectComponent,
    GogTabComponent,
    GogTableComponent,
    GogTabsComponent,
    GogTagComponent,
    GogToggleComponent,
  ],
  templateUrl: './theme-preview.html',
  styleUrl: './theme-preview.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ThemePreview {
  private readonly dialogService = inject(DialogService);

  protected readonly members: readonly Member[] = [
    { name: 'Mila Kovacs', role: 'Owner', status: 'Active' },
    { name: 'Jonas Berg', role: 'Editor', status: 'Active' },
    { name: 'Lena Novak', role: 'Editor', status: 'Invited' },
    { name: 'Omar Haddad', role: 'Viewer', status: 'Suspended' },
  ];
  protected readonly statusVariants = STATUS_VARIANTS;
  protected readonly roles: GogDropdownOption[] = [
    { id: 'editor', name: 'Editor' },
    { id: 'viewer', name: 'Viewer' },
    { id: 'owner', name: 'Owner' },
  ];
  protected readonly plans: GogRadioOption[] = [
    { id: 'monthly', label: 'Monthly' },
    { id: 'yearly', label: 'Yearly' },
  ];

  protected readonly role = signal<unknown>('editor');
  protected readonly plan = signal<string | number | null>('yearly');

  protected confirmRemoval(): void {
    this.dialogService.open<boolean>({
      title: 'Remove a member',
      component: GogConfirmationDialogComponent,
      role: 'alertdialog',
      data: {
        title: 'Remove Omar Haddad?',
        description: 'They lose access at once. Their documents stay.',
        confirmText: 'Remove',
        cancelText: 'Cancel',
      } satisfies ConfirmDialogData,
    });
  }
}
