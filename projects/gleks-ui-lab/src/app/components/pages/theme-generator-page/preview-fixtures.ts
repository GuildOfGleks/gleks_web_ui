import type { GogAccordionItem, GogDropdownOption, GogRadioOption, Toast } from '@guildofgleks/ui';

export const PREVIEW_ACCORDION_ITEMS: (GogAccordionItem & { body: string })[] = [
  { id: 'preview', title: 'Accordion item', body: 'This is the accordion body content.' },
];

export const PREVIEW_SELECT_OPTIONS: GogDropdownOption[] = [
  { id: 'angular', name: 'Angular' },
  { id: 'react', name: 'React' },
  { id: 'vue', name: 'Vue' },
];

export const PREVIEW_MULTISELECT_OPTIONS: GogDropdownOption[] = [
  { id: 'toast', name: 'Toast' },
  { id: 'dialog', name: 'Dialog' },
  { id: 'table', name: 'Table' },
];

export const PREVIEW_RADIO_OPTIONS: GogRadioOption[] = [
  { id: 'standard', label: 'Standard' },
  { id: 'express', label: 'Express' },
];

export const PREVIEW_TABLE_ROWS: { component: string; status: string }[] = [
  { component: 'Button', status: 'Ready' },
  { component: 'Checkbox', status: 'Ready' },
  { component: 'Dialog', status: 'Ready' },
];

// Long enough, at the gallery card's width, to force gog-scroll's own overflow past the
// fixed-height wrapper around it — otherwise there is nothing for the themed thumb to scroll.
export const PREVIEW_SCROLL_LINES: string[] = [
  'Line one of a list too long to fit.',
  'Line two, still scrolling.',
  'Line three.',
  'Line four.',
  'Line five.',
  'Line six — the themed thumb should be visible by now.',
];

export const PREVIEW_GANTT_TASKS = [
  { id: 1, title: 'Discovery', start: '2026-12-01', end: '2026-12-09', progress: 100 },
  { id: 2, title: 'Design', start: '2026-12-10', end: '2026-12-23', progress: 60 },
  { id: 3, title: 'Approved', start: '2026-12-24', milestone: true },
] as const;

/** One value per colour of the scale. */
export const PREVIEW_CHART_ROWS = [
  { name: 'North', values: [42, 38, 31, 27, 35, 22, 29, 18] },
  { name: 'South', values: [36, 44, 25, 33, 21, 30, 24, 27] },
] as const;

export const PREVIEW_TIMELINE_EVENTS = [
  { title: 'Order placed', date: '2026-12-21T08:12:00Z' },
  { title: 'Payment received', date: '2026-12-21T08:13:00Z', variant: 'success', icon: 'check' },
  { title: 'Label rejected', date: '2026-12-22T13:40:00Z', variant: 'danger', icon: 'close' },
] as const;

export const PREVIEW_TOAST: Toast = {
  id: 'preview',
  message: 'Saved successfully',
  type: 'success',
  iconName: 'success',
  actions: [],
  isSticky: true,
  duration: 4000,
  position: 'bottom-right',
  dedupeKey: 'preview',
  revision: 0,
};
