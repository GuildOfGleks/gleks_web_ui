import type { Type } from '@angular/core';

import type { DocApi } from '../doc/doc-api';
import { ACCORDION_API } from './accordion/accordion.api';
import { ALERT_API } from './alert/alert.api';
import { AUTOCOMPLETE_API } from './autocomplete/autocomplete.api';
import { AVATAR_API } from './avatar/avatar.api';
import { BREADCRUMBS_API } from './breadcrumbs/breadcrumbs.api';
import { STEPPER_API } from './stepper/stepper.api';
import { DESCRIPTIONS_API } from './descriptions/descriptions.api';
import { TIMELINE_API } from './timeline/timeline.api';
import { FILE_UPLOAD_API } from './file-upload/file-upload.api';
import { RATING_API } from './rating/rating.api';
import { DRAWER_API } from './drawer/drawer.api';
import { SCHEDULER_API } from './scheduler/scheduler.api';
import { CHART_API } from './chart/chart.api';
import { PDF_VIEWER_API } from './pdf-viewer/pdf-viewer.api';
import { GANTT_API } from './gantt/gantt.api';
import { EMPTY_STATE_API } from './empty-state/empty-state.api';
import { BADGE_API } from './badge/badge.api';
import { BUTTON_API } from './button/button.api';
import { BUTTON_TOGGLE_API } from './button-toggle/button-toggle.api';
import { CARD_API } from './card/card.api';
import { CHECKBOX_API } from './checkbox/checkbox.api';
import { CHIP_API } from './chip/chip.api';
import { COLLAPSIBLE_API } from './collapsible/collapsible.api';
import { DATEPICKER_API } from './datepicker/datepicker.api';
import { CONFIRM_API } from './confirm/confirm.api';
import { DIALOG_API } from './dialog/dialog.api';
import { DIVIDER_API } from './divider/divider.api';
import { DROPDOWN_TEMPLATES_API } from './dropdown-templates/dropdown-templates.api';
import { ICON_API } from './icon/icon.api';
import { INPUT_GROUP_API } from './input-group/input-group.api';
import { INPUTFIELD_API } from './inputfield/inputfield.api';
import { MASK_API } from './mask/mask.api';
import { MENU_API } from './menu/menu.api';
import { TREE_API } from './tree/tree.api';
import { TREE_SELECT_API } from './tree-select/tree-select.api';
import { MENUBAR_API } from './menubar/menubar.api';
import { NAV_MENU_API } from './nav-menu/nav-menu.api';
import { SPLITTER_API } from './splitter/splitter.api';
import { CAROUSEL_API } from './carousel/carousel.api';
import { IMAGE_VIEWER_API } from './image-viewer/image-viewer.api';
import { VIDEO_PLAYER_API } from './video-player/video-player.api';
import { SPLIT_BUTTON_API } from './split-button/split-button.api';
import { CONTEXT_MENU_API } from './context-menu/context-menu.api';
import { POPOVER_API } from './popover/popover.api';
import { PICKLIST_API } from './picklist/picklist.api';
import { OTP_API } from './otp/otp.api';
import { NUMBERFIELD_API } from './numberfield/numberfield.api';
import { MULTISELECT_API } from './multiselect/multiselect.api';
import { PAGINATOR_API } from './paginator/paginator.api';
import { PANEL_API } from './panel/panel.api';
import { RADIO_GROUP_API } from './radio-group/radio-group.api';
import { PROGRESSBAR_API } from './progressbar/progressbar.api';
import { RIPPLE_API } from './ripple/ripple.api';
import { SCROLL_API } from './scroll/scroll.api';
import { SELECT_API } from './select/select.api';
import { SKELETON_API } from './skeleton/skeleton.api';
import { SLIDER_API } from './slider/slider.api';
import { SPINNER_API } from './spinner/spinner.api';
import { TABLE_API } from './table/table.api';
import { TABS_API } from './tabs/tabs.api';
import { TAG_API } from './tag/tag.api';
import { TOGGLE_API } from './toggle/toggle.api';
import { TOAST_API } from './toast/toast.api';
import { TOOLTIP_API } from './tooltip/tooltip.api';
import { TEXTAREA_API } from './textarea/textarea.api';

/** What `app-doc-page` renders on its own for a unit, after the page's hand-built sections. */
export interface DocPageEntry {
  readonly load: () => Promise<Type<unknown>>;
  /** One entry per component or directive in the unit, in registry order. */
  readonly api: readonly DocApi[];
  /** `GOG_TOKEN_GROUPS` section names. */
  readonly tokens: readonly string[];
}

/** Rebuilt component pages, by registry unit id. A unit listed here is routed at `/<id>`. */
export const PAGES: Readonly<Record<string, DocPageEntry>> = {
  button: {
    load: () => import('./button/button-page').then((m) => m.ButtonPage),
    api: BUTTON_API,
    tokens: ['Button', 'Button severity'],
  },
  'split-button': {
    load: () => import('./split-button/split-button-page').then((m) => m.SplitButtonPage),
    api: SPLIT_BUTTON_API,
    tokens: ['Split button', 'Button', 'Button severity'],
  },
  'button-toggle': {
    load: () => import('./button-toggle/button-toggle-page').then((m) => m.ButtonTogglePage),
    api: BUTTON_TOGGLE_API,
    tokens: ['Button toggle group'],
  },
  inputfield: {
    load: () => import('./inputfield/inputfield-page').then((m) => m.InputfieldPage),
    api: INPUTFIELD_API,
    tokens: ['Input field', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  numberfield: {
    load: () => import('./numberfield/numberfield-page').then((m) => m.NumberfieldPage),
    api: NUMBERFIELD_API,
    tokens: ['Input field', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  otp: {
    load: () => import('./otp/otp-page').then((m) => m.OtpPage),
    api: OTP_API,
    tokens: [
      'One-time code (`gog-otp`; its cells read --gog-input-*)',
      'Field sizing',
      'Field label',
    ],
  },
  'input-group': {
    load: () => import('./input-group/input-group-page').then((m) => m.InputGroupPage),
    api: INPUT_GROUP_API,
    tokens: ['Input group', 'Field sizing'],
  },
  mask: {
    load: () => import('./mask/mask-page').then((m) => m.MaskPage),
    api: MASK_API,
    tokens: [],
  },
  textarea: {
    load: () => import('./textarea/textarea-page').then((m) => m.TextareaPage),
    api: TEXTAREA_API,
    tokens: ['Input field', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  select: {
    load: () => import('./select/select-page').then((m) => m.SelectPage),
    api: SELECT_API,
    tokens: ['Select', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  multiselect: {
    load: () => import('./multiselect/multiselect-page').then((m) => m.MultiselectPage),
    api: MULTISELECT_API,
    tokens: ['Multiselect', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  picklist: {
    load: () => import('./picklist/picklist-page').then((m) => m.PicklistPage),
    api: PICKLIST_API,
    tokens: ['Picklist', 'Field sizing', 'Field label'],
  },
  autocomplete: {
    load: () => import('./autocomplete/autocomplete-page').then((m) => m.AutocompletePage),
    api: AUTOCOMPLETE_API,
    tokens: ['Autocomplete', 'Field sizing', 'Float label geometry', 'Field label'],
  },
  datepicker: {
    load: () => import('./datepicker/datepicker-page').then((m) => m.DatepickerPage),
    api: DATEPICKER_API,
    tokens: [
      'Datepicker (the field; the grid inside it is themed by --gog-calendar-*)',
      'Calendar (the month grid inside gog-datepicker, and gog-calendar on its own)',
      'Field sizing',
      'Float label geometry',
      'Field label',
    ],
  },
  'dropdown-templates': {
    load: () =>
      import('./dropdown-templates/dropdown-templates-page').then((m) => m.DropdownTemplatesPage),
    api: DROPDOWN_TEMPLATES_API,
    tokens: [],
  },
  checkbox: {
    load: () => import('./checkbox/checkbox-page').then((m) => m.CheckboxPage),
    api: CHECKBOX_API,
    tokens: ['Checkbox', 'Control metrics'],
  },
  toggle: {
    load: () => import('./toggle/toggle-page').then((m) => m.TogglePage),
    api: TOGGLE_API,
    tokens: ['Toggle'],
  },
  'radio-group': {
    load: () => import('./radio-group/radio-group-page').then((m) => m.RadioGroupPage),
    api: RADIO_GROUP_API,
    tokens: ['Radio group', 'Control metrics', 'Field label'],
  },
  slider: {
    load: () => import('./slider/slider-page').then((m) => m.SliderPage),
    api: SLIDER_API,
    tokens: ['Slider', 'Field label'],
  },
  icon: {
    load: () => import('./icon/icon-page').then((m) => m.IconPage),
    api: ICON_API,
    tokens: ['Icon & spinner', 'Icon'],
  },
  'file-upload': {
    load: () => import('./file-upload/file-upload-page').then((m) => m.FileUploadPage),
    api: FILE_UPLOAD_API,
    tokens: ['File upload', 'Field label'],
  },
  rating: {
    load: () => import('./rating/rating-page').then((m) => m.RatingPage),
    api: RATING_API,
    tokens: ['Rating', 'Field label'],
  },
  scheduler: {
    load: () => import('./scheduler/scheduler-page').then((m) => m.SchedulerPage),
    api: SCHEDULER_API,
    tokens: ['Scheduler'],
  },
  'empty-state': {
    load: () => import('./empty-state/empty-state-page').then((m) => m.EmptyStatePage),
    api: EMPTY_STATE_API,
    tokens: ['Empty state'],
  },
  stepper: {
    load: () => import('./stepper/stepper-page').then((m) => m.StepperPage),
    api: STEPPER_API,
    tokens: ['Stepper'],
  },
  chart: {
    load: () => import('./chart/chart-page').then((m) => m.ChartPage),
    api: CHART_API,
    tokens: ['Chart'],
  },
  'pdf-viewer': {
    load: () => import('./pdf-viewer/pdf-viewer-page').then((m) => m.PdfViewerPage),
    api: PDF_VIEWER_API,
    tokens: ['PDF viewer'],
  },
  gantt: {
    load: () => import('./gantt/gantt-page').then((m) => m.GanttPage),
    api: GANTT_API,
    tokens: ['Gantt'],
  },
  descriptions: {
    load: () => import('./descriptions/descriptions-page').then((m) => m.DescriptionsPage),
    api: DESCRIPTIONS_API,
    tokens: ['Descriptions'],
  },
  timeline: {
    load: () => import('./timeline/timeline-page').then((m) => m.TimelinePage),
    api: TIMELINE_API,
    tokens: ['Timeline'],
  },
  breadcrumbs: {
    load: () => import('./breadcrumbs/breadcrumbs-page').then((m) => m.BreadcrumbsPage),
    api: BREADCRUMBS_API,
    tokens: ['Breadcrumbs'],
  },
  avatar: {
    load: () => import('./avatar/avatar-page').then((m) => m.AvatarPage),
    api: AVATAR_API,
    tokens: ['Avatar'],
  },
  badge: {
    load: () => import('./badge/badge-page').then((m) => m.BadgePage),
    api: BADGE_API,
    tokens: [
      'Badge (`gog-badge`, and the `gogBadge` directive, whose classes live in utilities.css)',
    ],
  },
  chip: {
    load: () => import('./chip/chip-page').then((m) => m.ChipPage),
    api: CHIP_API,
    tokens: ['Chip'],
  },
  tag: {
    load: () => import('./tag/tag-page').then((m) => m.TagPage),
    api: TAG_API,
    tokens: ['Tag'],
  },
  alert: {
    load: () => import('./alert/alert-page').then((m) => m.AlertPage),
    api: ALERT_API,
    tokens: ['Alert'],
  },
  spinner: {
    load: () => import('./spinner/spinner-page').then((m) => m.SpinnerPage),
    api: SPINNER_API,
    tokens: ['Spinner', 'Icon & spinner'],
  },
  skeleton: {
    load: () => import('./skeleton/skeleton-page').then((m) => m.SkeletonPage),
    api: SKELETON_API,
    tokens: ['Skeleton'],
  },
  progressbar: {
    load: () => import('./progressbar/progressbar-page').then((m) => m.ProgressbarPage),
    api: PROGRESSBAR_API,
    tokens: ['Progressbar'],
  },
  divider: {
    load: () => import('./divider/divider-page').then((m) => m.DividerPage),
    api: DIVIDER_API,
    tokens: ['Divider'],
  },
  ripple: {
    load: () => import('./ripple/ripple-page').then((m) => m.RipplePage),
    api: RIPPLE_API,
    tokens: ['Ripple (the `gogRipple` directive; its classes live in ripple.css)'],
  },
  card: {
    load: () => import('./card/card-page').then((m) => m.CardPage),
    api: CARD_API,
    tokens: ['Card'],
  },
  panel: {
    load: () => import('./panel/panel-page').then((m) => m.PanelPage),
    api: PANEL_API,
    tokens: ['Panel'],
  },
  accordion: {
    load: () => import('./accordion/accordion-page').then((m) => m.AccordionPage),
    api: ACCORDION_API,
    tokens: ['Accordion'],
  },
  collapsible: {
    load: () => import('./collapsible/collapsible-page').then((m) => m.CollapsiblePage),
    api: COLLAPSIBLE_API,
    tokens: ['Collapsible'],
  },
  tabs: {
    load: () => import('./tabs/tabs-page').then((m) => m.TabsPage),
    api: TABS_API,
    tokens: ['Tabs'],
  },
  scroll: {
    load: () => import('./scroll/scroll-page').then((m) => m.ScrollPage),
    api: SCROLL_API,
    tokens: ['Scroll'],
  },
  paginator: {
    load: () => import('./paginator/paginator-page').then((m) => m.PaginatorPage),
    api: PAGINATOR_API,
    tokens: ['Paginator'],
  },
  table: {
    load: () => import('./table/table-page').then((m) => m.TablePage),
    api: TABLE_API,
    tokens: ['Table'],
  },
  menu: {
    load: () => import('./menu/menu-page').then((m) => m.MenuPage),
    api: MENU_API,
    tokens: ['Menu'],
  },
  'tree-select': {
    load: () => import('./tree-select/tree-select-page').then((m) => m.TreeSelectPage),
    api: TREE_SELECT_API,
    tokens: ['Tree select', 'Multiselect', 'Tree'],
  },
  tree: {
    load: () => import('./tree/tree-page').then((m) => m.TreePage),
    api: TREE_API,
    tokens: ['Tree', 'Field sizing'],
  },
  menubar: {
    load: () => import('./menubar/menubar-page').then((m) => m.MenubarPage),
    api: MENUBAR_API,
    tokens: ['Menu'],
  },
  'nav-menu': {
    load: () => import('./nav-menu/nav-menu-page').then((m) => m.NavMenuPage),
    api: NAV_MENU_API,
    tokens: ['Navigation menu'],
  },
  splitter: {
    load: () => import('./splitter/splitter-page').then((m) => m.SplitterPage),
    api: SPLITTER_API,
    tokens: ['Splitter'],
  },
  carousel: {
    load: () => import('./carousel/carousel-page').then((m) => m.CarouselPage),
    api: CAROUSEL_API,
    tokens: ['Carousel'],
  },
  'image-viewer': {
    load: () => import('./image-viewer/image-viewer-page').then((m) => m.ImageViewerPage),
    api: IMAGE_VIEWER_API,
    tokens: ['Image viewer'],
  },
  'video-player': {
    load: () => import('./video-player/video-player-page').then((m) => m.VideoPlayerPage),
    api: VIDEO_PLAYER_API,
    tokens: ['Video player'],
  },
  'context-menu': {
    load: () => import('./context-menu/context-menu-page').then((m) => m.ContextMenuPage),
    api: CONTEXT_MENU_API,
    tokens: ['Menu'],
  },
  popover: {
    load: () => import('./popover/popover-page').then((m) => m.PopoverPage),
    api: POPOVER_API,
    tokens: ['Popover'],
  },
  tooltip: {
    load: () => import('./tooltip/tooltip-page').then((m) => m.TooltipPage),
    api: TOOLTIP_API,
    tokens: ['Tooltip'],
  },
  dialog: {
    load: () => import('./dialog/dialog-page').then((m) => m.DialogPage),
    api: DIALOG_API,
    tokens: ['Dialog'],
  },
  drawer: {
    load: () => import('./drawer/drawer-page').then((m) => m.DrawerPage),
    api: DRAWER_API,
    tokens: ['Drawer'],
  },
  confirm: {
    load: () => import('./confirm/confirm-page').then((m) => m.ConfirmPage),
    api: CONFIRM_API,
    tokens: ['Dialog'],
  },
  toast: {
    load: () => import('./toast/toast-page').then((m) => m.ToastPage),
    api: TOAST_API,
    tokens: ['Toast', 'Toast stack'],
  },
};
