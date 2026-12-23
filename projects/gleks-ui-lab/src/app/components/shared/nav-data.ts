import { NavGroup, NavItem, NavSection } from '../types/nav-item';

// Four top-level entries, everything else one level under the page it belongs to, so the fixed
// block stays short and the component list below it gets the height.
export const GENERAL_NAV_ITEMS: readonly NavItem[] = [
  {
    label: 'Overview',
    path: 'general/overview',
    children: [
      { label: 'Compare with Material and PrimeNG', path: 'general/compare' },
      { label: 'Full Technical Comparison', path: 'general/compare-full' },
      { label: 'Coming from PrimeNG', path: 'general/primeng' },
      { label: 'The PrimeNG Migration', path: 'general/migrate-primeng' },
      { label: 'Releases', path: 'general/releases' },
    ],
  },
  {
    label: 'Getting Started',
    path: 'general/getting-started',
    children: [
      { label: 'Global Configuration', path: 'general/global-config' },
      { label: 'AGENTS.md', path: 'general/agents' },
    ],
  },
  {
    label: 'Theming',
    path: 'general/theming',
    children: [{ label: 'Right-to-left', path: 'general/rtl' }],
  },
  { label: 'FAQ', path: 'general/faq' },
];

/** Every general page, children included — for anything that looks a page up by its path. */
export const ALL_GENERAL_NAV_ITEMS: readonly NavItem[] = GENERAL_NAV_ITEMS.flatMap((item) => [
  item,
  ...(item.children ?? []),
]);

// 63 entries — 60 components and three directives (gogTooltip, gogRipple, gogMask) — grouped by what they're for rather
// than one long alphabetical run —
// alphabetical within each group.
const COMPONENT_NAV_GROUPS: readonly NavGroup[] = [
  {
    title: 'Actions',
    items: [
      { label: 'Button', path: 'components/button' },
      { label: 'Button Toggle', path: 'components/button-toggle' },
      { label: 'Context Menu', path: 'components/context-menu' },
      { label: 'Menu', path: 'components/menu' },
      { label: 'Split Button', path: 'components/split-button' },
      { label: 'Toggle', path: 'components/toggle' },
    ],
  },
  {
    title: 'Forms & Inputs',
    items: [
      { label: 'Autocomplete', path: 'components/autocomplete' },
      { label: 'Calendar', path: 'components/calendar' },
      { label: 'Checkbox', path: 'components/checkbox' },
      { label: 'Datepicker', path: 'components/datepicker' },
      { label: 'File Upload', path: 'components/file-upload' },
      { label: 'Input Field', path: 'components/inputfield' },
      { label: 'Input Group', path: 'components/input-group' },
      { label: 'Input Mask', path: 'components/mask' },
      { label: 'Multiselect', path: 'components/multiselect' },
      { label: 'Number Field', path: 'components/numberfield' },
      { label: 'One-time Code', path: 'components/otp' },
      { label: 'Picklist', path: 'components/picklist' },
      { label: 'Radio Group', path: 'components/radio-group' },
      { label: 'Rating', path: 'components/rating' },
      { label: 'Select', path: 'components/select' },
      { label: 'Slider', path: 'components/slider' },
      { label: 'Text Area', path: 'components/textarea' },
      { label: 'Tree Select', path: 'components/tree-select' },
    ],
  },
  {
    title: 'Data Display',
    items: [
      { label: 'Avatar', path: 'components/avatar' },
      { label: 'Badge', path: 'components/badge' },
      { label: 'Carousel', path: 'components/carousel' },
      { label: 'Chart', path: 'components/chart' },
      { label: 'Chip', path: 'components/chip' },
      { label: 'Descriptions', path: 'components/descriptions' },
      { label: 'Divider', path: 'components/divider' },
      { label: 'Gantt', path: 'components/gantt' },
      { label: 'Icon', path: 'components/icon' },
      { label: 'Paginator', path: 'components/paginator' },
      { label: 'Progress Bar', path: 'components/progressbar' },
      { label: 'Ripple', path: 'components/ripple' },
      { label: 'Scheduler', path: 'components/scheduler' },
      { label: 'Skeleton', path: 'components/skeleton' },
      { label: 'Table', path: 'components/table' },
      { label: 'Tag', path: 'components/tag' },
      { label: 'Timeline', path: 'components/timeline' },
      { label: 'Tree', path: 'components/tree' },
      { label: 'Video Player', path: 'components/video-player' },
    ],
  },
  {
    title: 'Layout & Navigation',
    items: [
      { label: 'Accordion', path: 'components/accordion' },
      { label: 'Breadcrumbs', path: 'components/breadcrumbs' },
      { label: 'Card', path: 'components/card' },
      { label: 'Collapsible', path: 'components/collapsible' },
      { label: 'Menubar', path: 'components/menubar' },
      { label: 'Nav Menu', path: 'components/nav-menu' },
      { label: 'Panel', path: 'components/panel' },
      { label: 'Scroll', path: 'components/scroll' },
      { label: 'Splitter', path: 'components/splitter' },
      { label: 'Stepper', path: 'components/stepper' },
      { label: 'Tabs', path: 'components/tabs' },
    ],
  },
  {
    title: 'Feedback & Overlays',
    items: [
      { label: 'Alert', path: 'components/alert' },
      { label: 'Dialog', path: 'components/dialog' },
      { label: 'Drawer', path: 'components/drawer' },
      { label: 'Empty State', path: 'components/empty-state' },
      { label: 'Image Viewer', path: 'components/image-viewer' },
      { label: 'Popover', path: 'components/popover' },
      { label: 'Spinner', path: 'components/spinner' },
      { label: 'Toast', path: 'components/toast' },
      { label: 'Tooltip', path: 'components/tooltip' },
    ],
  },
];

export const NAV_SECTIONS: readonly NavSection[] = [
  { title: 'General', items: GENERAL_NAV_ITEMS },
  { title: 'Components', path: 'components', groups: COMPONENT_NAV_GROUPS },
];
