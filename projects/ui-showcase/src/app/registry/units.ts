import type { Type } from '@angular/core';
import {
  GogAccordionComponent,
  GogAccordionPanelComponent,
  GogAlertComponent,
  GogAutocompleteComponent,
  GogAvatarComponent,
  GogAvatarGroupComponent,
  GogBreadcrumbsComponent,
  GogStepperComponent,
  GogFileUploadComponent,
  GogRatingComponent,
  GogEmptyStateComponent,
  GogEmptyStateActionsDirective,
  GogEmptyStateMediaDirective,
  GogButtonComponent,
  GogButtonToggleGroupComponent,
  GogCardComponent,
  GogCheckboxComponent,
  GogChipComponent,
  GogCollapsibleComponent,
  GogDividerComponent,
  GogAccordionChevronDirective,
  GogBreadcrumbDirective,
  GogBreadcrumbItemDirective,
  GogAccordionContentDirective,
  GogAccordionHeaderDirective,
  GogAlertIconDirective,
  GogBadgeComponent,
  GogBadgeDirective,
  GogButtonDirective,
  GogButtonToggleOptionDirective,
  GogCardFooterDirective,
  GogCardHeaderDirective,
  GogCardLinkDirective,
  GogCardMediaDirective,
  GogCheckboxIconDirective,
  GogCollapsibleContentDirective,
  GogCollapsibleTriggerDirective,
  GogDropdownChevronDirective,
  GogDropdownOptionDirective,
  GogInputAddonEndDirective,
  GogInputAddonStartDirective,
  GogMaskDirective,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
  GogPopoverTriggerDirective,
  GogPopoverComponent,
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogContextMenuTriggerDirective,
  GogMultiselectClearIconDirective,
  GogPanelFooterDirective,
  GogPanelHeaderDirective,
  GogRippleDirective,
  GogTabContentDirective,
  GogTabHeaderDirective,
  GogTagIconDirective,
  GogTooltipDirective,
  GogIconComponent,
  GogInputfieldComponent,
  GogInputGroupComponent,
  GogInputGroupTextDirective,
  GogMenuComponent,
  GogMultiselectComponent,
  GogNumberfieldComponent,
  GogOtpComponent,
  GogPaginatorComponent,
  GogPanelComponent,
  GogProgressbarComponent,
  GogRadioGroupComponent,
  GogScrollComponent,
  GogSelectComponent,
  GogSkeletonComponent,
  GogSliderComponent,
  GogSpinnerComponent,
  GogSpinnerOverlayComponent,
  GogTabComponent,
  GogTabsComponent,
  GogTagComponent,
  GogTextareaComponent,
  GogToastComponent,
  GogToastContainerComponent,
  ToastService,
  GogToggleComponent,
} from '@guildofgleks/ui';
import { GogCalendarComponent, GogDatepickerComponent } from '@guildofgleks/ui/datepicker';
import {
  GogConfirmationDialogComponent,
  GogDialogComponent,
  GogDynamicDialogComponent,
  ConfirmService,
  DialogService,
} from '@guildofgleks/ui/dialog';
import {
  GogColumn,
  GogColumnBodyDirective,
  GogRowDetailDirective,
  GogRowGroupDirective,
  GogTableEmptyDirective,
  GogColumnFilterDirective,
  GogColumnHeaderDirective,
  GogTableComponent,
  GogTableDirective,
} from '@guildofgleks/ui/table';
import { GogSchedulerEventDirective, GogSchedulerComponent } from '@guildofgleks/ui/scheduler';

export type GogUnitGroup = 'actions' | 'form' | 'display' | 'layout' | 'overlay';
export type GogEntryPoint = 'root' | 'table' | 'datepicker' | 'dialog' | 'scheduler';

export type GogPart =
  | { readonly kind: 'component'; readonly type: Type<unknown> }
  /** A directive's selector is not readable through public Angular API, so it is written here; the spec checks it. */
  | { readonly kind: 'directive'; readonly type: Type<unknown>; readonly selector: string }
  | { readonly kind: 'service'; readonly type: Type<unknown> };

/** One documentation page: a component and everything a consumer uses only together with it. */
export interface GogUnit {
  readonly id: string;
  readonly name: string;
  readonly group: GogUnitGroup;
  readonly entry: GogEntryPoint;
  /** Primary part first. */
  readonly parts: readonly GogPart[];
}

export const GROUP_LABELS: Readonly<Record<GogUnitGroup, string>> = {
  actions: 'Actions',
  form: 'Form controls',
  display: 'Display & feedback',
  layout: 'Layout & navigation',
  overlay: 'Overlays',
};

const cmp = (type: Type<unknown>): GogPart => ({ kind: 'component', type });
const dir = (type: Type<unknown>, selector: string): GogPart => ({
  kind: 'directive',
  type,
  selector,
});
const svc = (type: Type<unknown>): GogPart => ({ kind: 'service', type });

export const UNITS: readonly GogUnit[] = [
  // Actions
  {
    id: 'button',
    name: 'Button',
    group: 'actions',
    entry: 'root',
    parts: [cmp(GogButtonComponent), dir(GogButtonDirective, 'a[gogButton], button[gogButton]')],
  },
  {
    id: 'button-toggle',
    name: 'Button toggle',
    group: 'actions',
    entry: 'root',
    parts: [
      cmp(GogButtonToggleGroupComponent),
      dir(GogButtonToggleOptionDirective, '[gogButtonToggleOption]'),
    ],
  },

  // Form controls
  {
    id: 'inputfield',
    name: 'Inputfield',
    group: 'form',
    entry: 'root',
    parts: [
      cmp(GogInputfieldComponent),
      dir(GogInputAddonStartDirective, '[gogInputAddonStart]'),
      dir(GogInputAddonEndDirective, '[gogInputAddonEnd]'),
    ],
  },
  {
    id: 'numberfield',
    name: 'Numberfield',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogNumberfieldComponent)],
  },
  {
    id: 'otp',
    name: 'One-time code',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogOtpComponent)],
  },
  {
    id: 'input-group',
    name: 'Input group',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogInputGroupComponent), dir(GogInputGroupTextDirective, '[gogInputGroupText]')],
  },
  {
    id: 'mask',
    name: 'Mask',
    group: 'form',
    entry: 'root',
    parts: [dir(GogMaskDirective, 'input[gogMask]')],
  },
  {
    id: 'textarea',
    name: 'Textarea',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogTextareaComponent)],
  },
  {
    id: 'select',
    name: 'Select',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogSelectComponent)],
  },
  {
    id: 'multiselect',
    name: 'Multiselect',
    group: 'form',
    entry: 'root',
    parts: [
      cmp(GogMultiselectComponent),
      dir(GogMultiselectClearIconDirective, '[gogMultiselectClearIcon]'),
    ],
  },
  {
    id: 'autocomplete',
    name: 'Autocomplete',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogAutocompleteComponent)],
  },
  {
    id: 'dropdown-templates',
    name: 'Dropdown templates',
    group: 'form',
    entry: 'root',
    parts: [
      dir(GogDropdownOptionDirective, '[gogDropdownOption]'),
      dir(GogDropdownChevronDirective, '[gogDropdownChevron]'),
    ],
  },
  {
    id: 'checkbox',
    name: 'Checkbox',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogCheckboxComponent), dir(GogCheckboxIconDirective, '[gogCheckboxIcon]')],
  },
  {
    id: 'toggle',
    name: 'Toggle',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogToggleComponent)],
  },
  {
    id: 'radio-group',
    name: 'Radio group',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogRadioGroupComponent)],
  },
  {
    id: 'slider',
    name: 'Slider',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogSliderComponent)],
  },
  {
    id: 'file-upload',
    name: 'File upload',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogFileUploadComponent)],
  },
  {
    id: 'rating',
    name: 'Rating',
    group: 'form',
    entry: 'root',
    parts: [cmp(GogRatingComponent)],
  },
  {
    id: 'datepicker',
    name: 'Datepicker',
    group: 'form',
    entry: 'datepicker',
    parts: [cmp(GogDatepickerComponent), cmp(GogCalendarComponent)],
  },
  {
    id: 'scheduler',
    name: 'Scheduler',
    group: 'display',
    entry: 'scheduler',
    parts: [cmp(GogSchedulerComponent), dir(GogSchedulerEventDirective, '[gogSchedulerEvent]')],
  },

  // Display & feedback
  {
    id: 'icon',
    name: 'Icon',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogIconComponent)],
  },
  {
    id: 'avatar',
    name: 'Avatar',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogAvatarComponent), cmp(GogAvatarGroupComponent)],
  },
  {
    id: 'badge',
    name: 'Badge',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogBadgeComponent), dir(GogBadgeDirective, '[gogBadge]')],
  },
  {
    id: 'chip',
    name: 'Chip',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogChipComponent)],
  },
  {
    id: 'tag',
    name: 'Tag',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogTagComponent), dir(GogTagIconDirective, '[gogTagIcon]')],
  },
  {
    id: 'alert',
    name: 'Alert',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogAlertComponent), dir(GogAlertIconDirective, '[gogAlertIcon]')],
  },
  {
    id: 'empty-state',
    name: 'Empty state',
    group: 'display',
    entry: 'root',
    parts: [
      cmp(GogEmptyStateComponent),
      dir(GogEmptyStateMediaDirective, '[gogEmptyStateMedia]'),
      dir(GogEmptyStateActionsDirective, '[gogEmptyStateActions]'),
    ],
  },
  {
    id: 'spinner',
    name: 'Spinner',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogSpinnerComponent), cmp(GogSpinnerOverlayComponent)],
  },
  {
    id: 'skeleton',
    name: 'Skeleton',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogSkeletonComponent)],
  },
  {
    id: 'progressbar',
    name: 'Progressbar',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogProgressbarComponent)],
  },
  {
    id: 'divider',
    name: 'Divider',
    group: 'display',
    entry: 'root',
    parts: [cmp(GogDividerComponent)],
  },
  {
    id: 'ripple',
    name: 'Ripple',
    group: 'display',
    entry: 'root',
    parts: [dir(GogRippleDirective, '[gogRipple]')],
  },

  // Layout & navigation
  {
    id: 'card',
    name: 'Card',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogCardComponent),
      dir(GogCardHeaderDirective, '[gogCardHeader]'),
      dir(GogCardMediaDirective, '[gogCardMedia]'),
      dir(GogCardFooterDirective, '[gogCardFooter]'),
      dir(GogCardLinkDirective, 'a[gogCardLink], button[gogCardLink]'),
    ],
  },
  {
    id: 'panel',
    name: 'Panel',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogPanelComponent),
      dir(GogPanelHeaderDirective, '[gogPanelHeader]'),
      dir(GogPanelFooterDirective, '[gogPanelFooter]'),
    ],
  },
  {
    id: 'accordion',
    name: 'Accordion',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogAccordionComponent),
      cmp(GogAccordionPanelComponent),
      dir(GogAccordionHeaderDirective, '[gogAccordionHeader]'),
      dir(GogAccordionContentDirective, '[gogAccordionContent]'),
      dir(GogAccordionChevronDirective, '[gogAccordionChevron]'),
    ],
  },
  {
    id: 'collapsible',
    name: 'Collapsible',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogCollapsibleComponent),
      dir(GogCollapsibleTriggerDirective, '[gogCollapsibleTrigger]'),
      dir(GogCollapsibleContentDirective, '[gogCollapsibleContent]'),
    ],
  },
  {
    id: 'tabs',
    name: 'Tabs',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogTabsComponent),
      cmp(GogTabComponent),
      dir(GogTabHeaderDirective, '[gogTabHeader]'),
      dir(GogTabContentDirective, '[gogTabContent]'),
    ],
  },
  {
    id: 'scroll',
    name: 'Scroll',
    group: 'layout',
    entry: 'root',
    parts: [cmp(GogScrollComponent)],
  },
  {
    id: 'paginator',
    name: 'Paginator',
    group: 'layout',
    entry: 'root',
    parts: [cmp(GogPaginatorComponent)],
  },
  {
    id: 'breadcrumbs',
    name: 'Breadcrumbs',
    group: 'layout',
    entry: 'root',
    parts: [
      cmp(GogBreadcrumbsComponent),
      dir(GogBreadcrumbDirective, '[gogBreadcrumb]'),
      dir(GogBreadcrumbItemDirective, '[gogBreadcrumbItem]'),
    ],
  },
  {
    id: 'stepper',
    name: 'Stepper',
    group: 'layout',
    entry: 'root',
    parts: [cmp(GogStepperComponent)],
  },
  {
    id: 'table',
    name: 'Table',
    group: 'layout',
    entry: 'table',
    parts: [
      cmp(GogTableComponent),
      dir(GogColumn, 'gog-column'),
      dir(GogColumnHeaderDirective, '[gogColumnHeader]'),
      dir(GogColumnBodyDirective, '[gogColumnBody]'),
      dir(GogColumnFilterDirective, '[gogColumnFilter]'),
      dir(GogTableEmptyDirective, '[gogTableEmpty]'),
      dir(GogRowGroupDirective, '[gogRowGroup]'),
      dir(GogRowDetailDirective, '[gogRowDetail]'),
      dir(GogTableDirective, 'table[gogTable]'),
    ],
  },

  // Overlays
  {
    id: 'menu',
    name: 'Menu',
    group: 'overlay',
    entry: 'root',
    parts: [
      cmp(GogMenuComponent),
      dir(GogMenuTriggerDirective, '[gogMenuTrigger]'),
      dir(GogMenuItemDirective, '[gogMenuItem]'),
    ],
  },
  {
    id: 'context-menu',
    name: 'Context menu',
    group: 'overlay',
    entry: 'root',
    parts: [
      cmp(GogContextMenuComponent),
      dir(GogContextMenuTriggerDirective, '[gogContextMenu]'),
      dir(GogContextMenuContentDirective, '[gogContextMenuContent]'),
    ],
  },
  {
    id: 'popover',
    name: 'Popover',
    group: 'overlay',
    entry: 'root',
    parts: [cmp(GogPopoverComponent), dir(GogPopoverTriggerDirective, '[gogPopoverTrigger]')],
  },
  {
    id: 'tooltip',
    name: 'Tooltip',
    group: 'overlay',
    entry: 'root',
    parts: [dir(GogTooltipDirective, '[gogTooltip]')],
  },
  {
    id: 'dialog',
    name: 'Dialog',
    group: 'overlay',
    entry: 'dialog',
    parts: [
      svc(DialogService),
      svc(ConfirmService),
      cmp(GogDynamicDialogComponent),
      cmp(GogDialogComponent),
      cmp(GogConfirmationDialogComponent),
    ],
  },
  {
    id: 'toast',
    name: 'Toast',
    group: 'overlay',
    entry: 'root',
    parts: [svc(ToastService), cmp(GogToastComponent), cmp(GogToastContainerComponent)],
  },
];
