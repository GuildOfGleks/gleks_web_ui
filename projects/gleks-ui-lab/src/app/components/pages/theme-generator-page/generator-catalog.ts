export interface GeneratorComponentDef {
  readonly id: string;
  readonly label: string;
  /** `--gog-*` prefixes that belong to this component, matched with startsWith. */
  readonly prefixes: readonly string[];
}

// Alphabetical by label, matching the sidebar.
export const GENERATOR_COMPONENTS: readonly GeneratorComponentDef[] = [
  { id: 'accordion', label: 'Accordion', prefixes: ['--gog-accordion-'] },
  { id: 'alert', label: 'Alert', prefixes: ['--gog-alert-'] },
  { id: 'autocomplete', label: 'Autocomplete', prefixes: ['--gog-autocomplete-'] },
  { id: 'avatar', label: 'Avatar', prefixes: ['--gog-avatar-'] },
  { id: 'badge', label: 'Badge', prefixes: ['--gog-badge-'] },
  { id: 'breadcrumbs', label: 'Breadcrumbs', prefixes: ['--gog-breadcrumbs-'] },
  { id: 'button', label: 'Button', prefixes: ['--gog-button-'] },
  { id: 'button-toggle', label: 'Button Toggle', prefixes: ['--gog-button-toggle-'] },
  { id: 'calendar', label: 'Calendar', prefixes: ['--gog-calendar-'] },
  { id: 'card', label: 'Card', prefixes: ['--gog-card-'] },
  { id: 'carousel', label: 'Carousel', prefixes: ['--gog-carousel-'] },
  { id: 'chart', label: 'Chart', prefixes: ['--gog-chart-'] },
  { id: 'checkbox', label: 'Checkbox', prefixes: ['--gog-checkbox-', '--gog-control-checkbox-'] },
  { id: 'chip', label: 'Chip', prefixes: ['--gog-chip-'] },
  { id: 'collapsible', label: 'Collapsible', prefixes: ['--gog-collapsible-'] },
  { id: 'datepicker', label: 'Datepicker', prefixes: ['--gog-datepicker-'] },
  { id: 'descriptions', label: 'Descriptions', prefixes: ['--gog-descriptions-'] },
  { id: 'dialog', label: 'Dialog', prefixes: ['--gog-dialog-', '--gog-confirmation-dialog-'] },
  { id: 'divider', label: 'Divider', prefixes: ['--gog-divider-'] },
  { id: 'drawer', label: 'Drawer', prefixes: ['--gog-drawer-'] },
  { id: 'empty-state', label: 'Empty State', prefixes: ['--gog-empty-state-'] },
  { id: 'file-upload', label: 'File Upload', prefixes: ['--gog-file-upload-'] },
  { id: 'gantt', label: 'Gantt', prefixes: ['--gog-gantt-'] },
  { id: 'icon', label: 'Icon', prefixes: ['--gog-icon-'] },
  { id: 'image-viewer', label: 'Image Viewer', prefixes: ['--gog-image-viewer-'] },
  // `--gog-input-*` names the text-field block `gog-inputfield` and `gog-textarea` both render, so
  // it belongs to this entry; `--gog-textarea-*` is the textarea's own chrome and has its own.
  { id: 'inputfield', label: 'Input Field', prefixes: ['--gog-input-'] },
  { id: 'input-group', label: 'Input Group', prefixes: ['--gog-input-group-'] },
  { id: 'menu', label: 'Menu', prefixes: ['--gog-menu-'] },
  { id: 'menubar', label: 'Menubar', prefixes: ['--gog-menubar-'] },
  { id: 'multiselect', label: 'Multiselect', prefixes: ['--gog-multiselect-'] },
  { id: 'nav-menu', label: 'Nav Menu', prefixes: ['--gog-nav-menu-'] },
  { id: 'otp', label: 'One-time Code', prefixes: ['--gog-otp-'] },
  { id: 'paginator', label: 'Paginator', prefixes: ['--gog-paginator-'] },
  { id: 'panel', label: 'Panel', prefixes: ['--gog-panel-'] },
  { id: 'picklist', label: 'Picklist', prefixes: ['--gog-picklist-'] },
  { id: 'popover', label: 'Popover', prefixes: ['--gog-popover-'] },
  { id: 'progressbar', label: 'Progress Bar', prefixes: ['--gog-progressbar-'] },
  { id: 'radio-group', label: 'Radio Group', prefixes: ['--gog-radio-'] },
  { id: 'rating', label: 'Rating', prefixes: ['--gog-rating-'] },
  { id: 'ripple', label: 'Ripple', prefixes: ['--gog-ripple-'] },
  { id: 'scheduler', label: 'Scheduler', prefixes: ['--gog-scheduler-'] },
  { id: 'scroll', label: 'Scroll', prefixes: ['--gog-scroll-'] },
  { id: 'select', label: 'Select', prefixes: ['--gog-select-'] },
  { id: 'skeleton', label: 'Skeleton', prefixes: ['--gog-skeleton-'] },
  { id: 'slider', label: 'Slider', prefixes: ['--gog-slider-'] },
  { id: 'spinner', label: 'Spinner', prefixes: ['--gog-spinner-'] },
  { id: 'split-button', label: 'Split Button', prefixes: ['--gog-split-button-'] },
  { id: 'splitter', label: 'Splitter', prefixes: ['--gog-splitter-'] },
  { id: 'stepper', label: 'Stepper', prefixes: ['--gog-stepper-'] },
  { id: 'table', label: 'Table', prefixes: ['--gog-table-'] },
  { id: 'tabs', label: 'Tabs', prefixes: ['--gog-tabs-'] },
  { id: 'tag', label: 'Tag', prefixes: ['--gog-tag-'] },
  { id: 'textarea', label: 'Text Area', prefixes: ['--gog-textarea-'] },
  { id: 'timeline', label: 'Timeline', prefixes: ['--gog-timeline-'] },
  { id: 'toast', label: 'Toast', prefixes: ['--gog-toast-'] },
  { id: 'toggle', label: 'Toggle', prefixes: ['--gog-toggle-'] },
  { id: 'tooltip', label: 'Tooltip', prefixes: ['--gog-tooltip-'] },
  { id: 'tree', label: 'Tree', prefixes: ['--gog-tree-'] },
  { id: 'tree-select', label: 'Tree Select', prefixes: ['--gog-tree-select-'] },
  { id: 'video-player', label: 'Video Player', prefixes: ['--gog-video-player-'] },
];

const DECLARATION_RE = /(--gog-[a-zA-Z0-9-]+)\s*:/g;

/**
 * Discovers every concrete `--gog-*` token declared in the library's real stylesheets that
 * belongs to one of the given prefixes — instead of a hand-maintained list, so the generator
 * always covers every token the installed library version actually ships.
 */
export function extractTokenNames(css: string, prefixes: readonly string[]): string[] {
  const found = new Set<string>();
  for (const match of css.matchAll(DECLARATION_RE)) {
    const name = match[1];
    if (prefixes.some((prefix) => name.startsWith(prefix))) {
      found.add(name);
    }
  }
  return [...found].sort();
}
