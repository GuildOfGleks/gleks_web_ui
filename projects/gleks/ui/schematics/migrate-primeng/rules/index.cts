import type { El } from '../element.cjs';
import type { Rule, RuleSet } from '../template.cjs';
import { BY_HAND } from '../by-hand.cjs';
import { ServicePlan } from '../services.cjs';
import * as actions from './actions.cjs';
import { dialog, drawer } from './dialog.cjs';
import { contextMenu, contextMenuLinks } from './context-menu.cjs';
import * as display from './display.cjs';
import * as fields from './fields.cjs';
import * as layout from './layout.cjs';
import { paginator } from './paginator.cjs';
import { picklist } from './picklist.cjs';
import { popover, popoverTrigger } from './popover.cjs';
import { radioButton, radioGroups } from './radio.cjs';
import * as surfaces from './surfaces.cjs';
import { table } from './table.cjs';

interface Group {
  tags?: Readonly<Record<string, Rule>>;
  directives?: readonly ((el: El) => void)[];
  natives?: readonly ((el: El) => string | null | undefined)[];
  prepare?: readonly ((el: El) => void)[];
}

/**
 * The rules by the name `--components` takes. A wrapper is in the group of what it wraps: a
 * `p-floatlabel` cannot go without the field inside it.
 */
const GROUPS: Readonly<Record<string, Group>> = {
  button: { tags: { 'p-button': actions.button }, natives: [actions.buttonDirective] },
  togglebutton: { tags: { 'p-togglebutton': actions.toggleButton } },
  tooltip: { directives: [actions.tooltip] },
  ripple: { natives: [actions.ripple] },
  icon: { natives: [actions.icon] },
  divider: { tags: { 'p-divider': display.divider } },
  tag: { tags: { 'p-tag': display.tag } },
  chip: { tags: { 'p-chip': display.chip } },
  carousel: { tags: { 'p-carousel': display.carousel } },
  timeline: { tags: { 'p-timeline': display.timeline } },
  skeleton: { tags: { 'p-skeleton': display.skeleton } },
  badge: {
    tags: { 'p-badge': display.badge, 'p-overlaybadge': display.overlayBadge },
    directives: [display.badgeDirective],
  },
  spinner: { tags: { 'p-progressspinner': display.spinner } },
  progressbar: { tags: { 'p-progressbar': display.progressbar } },
  avatar: { tags: { 'p-avatar': display.avatar, 'p-avatargroup': display.avatarGroup } },
  message: { tags: { 'p-message': display.message } },
  scroll: { tags: { 'p-scrollpanel': display.scrollPanel } },
  card: { tags: { 'p-card': surfaces.card } },
  panel: { tags: { 'p-panel': surfaces.panel, 'p-fieldset': surfaces.panel } },
  accordion: {
    tags: { 'p-accordion': surfaces.accordion, 'p-accordionpanel': surfaces.accordionPanel },
  },
  tabs: { tags: { 'p-tabs': surfaces.tabs } },
  toggle: {
    tags: { 'p-checkbox': fields.checkbox, 'p-toggleswitch': fields.toggle },
    prepare: [fields.pairLabel],
  },
  radio: { tags: { 'p-radiobutton': radioButton }, prepare: [radioGroups] },
  rating: { tags: { 'p-rating': fields.rating } },
  slider: { tags: { 'p-slider': fields.slider } },
  field: {
    tags: {
      'p-floatlabel': fields.floatLabel,
      'p-iftalabel': fields.floatLabel,
      'p-iconfield': fields.iconField,
      'p-inputicon': fields.inputIcon,
      'p-inputgroup': fields.inputGroup,
      'p-inputgroupaddon': fields.inputGroupAddon,
      'p-inputmask': fields.inputMask,
      'p-inputnumber': fields.inputNumber,
      'p-inputotp': fields.inputOtp,
      'p-password': fields.password,
      'p-select': fields.select,
      'p-dropdown': fields.select,
      'p-multiselect': fields.multiselect,
      'p-autocomplete': fields.autocomplete,
      'p-datepicker': fields.datepicker,
      'p-calendar': fields.datepicker,
    },
    natives: [fields.nativeFields],
  },
  selectbutton: { tags: { 'p-selectbutton': fields.selectButton } },
  dialog: { tags: { 'p-dialog': dialog, 'p-drawer': drawer, 'p-sidebar': drawer } },
  popover: { tags: { 'p-popover': popover }, directives: [popoverTrigger] },
  contextmenu: { tags: { 'p-contextmenu': contextMenu }, prepare: [contextMenuLinks] },
  picklist: { tags: { 'p-picklist': picklist } },
  splitter: { tags: { 'p-splitter': layout.splitter } },
  stepper: { tags: { 'p-stepper': layout.stepper } },
  breadcrumb: { tags: { 'p-breadcrumb': layout.breadcrumb } },
  paginator: { tags: { 'p-paginator': paginator } },
  table: { tags: { 'p-table': table } },
  // Not a rule but a pass over the whole app: see `ServicePlan`.
  service: {},
};

export const GROUP_NAMES: readonly string[] = Object.keys(GROUPS);

/** The rules to run: the named groups, or all of them with a note on what none of them converts. */
export function ruleSet(names: readonly string[], plan: ServicePlan): RuleSet {
  const unknown = names.filter((name) => !GROUPS[name]);
  if (unknown.length) {
    throw new Error(
      `migrate-primeng: no rule called ${unknown.join(', ')}. There are: ${GROUP_NAMES.join(', ')}.`,
    );
  }
  const groups = (names.length ? names : GROUP_NAMES).map((name) => GROUPS[name]);
  const tags = new Map<string, Rule>();
  if (!names.length) {
    for (const [tag, why] of Object.entries(BY_HAND)) tags.set(tag, (el) => el.stuck(why));
  }
  if (!names.length || names.includes('service')) {
    for (const tag of ServicePlan.tags) tags.set(tag, (el) => el.leave(plan.reason(el)));
  }
  for (const group of groups) {
    for (const [tag, rule] of Object.entries(group.tags ?? {})) tags.set(tag, rule);
  }
  return {
    tags,
    directives: groups.flatMap((group) => group.directives ?? []),
    natives: groups.flatMap((group) => group.natives ?? []),
    prepare: [(el) => plan.prepare(el), ...groups.flatMap((group) => group.prepare ?? [])],
  };
}
