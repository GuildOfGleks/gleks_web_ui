/**
 * Per-page `<title>` and `<meta name="description">` for every routed page.
 *
 * Why a table rather than `title` on each route: the description has to live somewhere anyway
 * (the router only carries a title), and splitting the two across `app.routes.ts` and a service
 * guarantees one of them gets forgotten. Everything a search result shows for a page is
 * therefore in one file, next to `nav-data.ts`, which is what the sitemap is generated from.
 *
 * Rules of thumb when adding a page:
 * - **Title** ≤ 60 characters or Google truncates it. Lead with what the page is about, not
 *   with the site name — `Angular Table Component — Guild of Gleks UI`, never the reverse.
 * - **Description** 120–160 characters, unique per page, written as a sentence a human would
 *   read in a result list. It is not a ranking factor, it is the click-through pitch.
 * - Say **Angular** in both. It is the single word that qualifies every search this site can
 *   realistically win.
 *
 * A path missing from this table still renders — it just gets the fallback below plus
 * `noindex`, which is exactly what should happen to `components/<typo>`.
 */

export const SITE_URL = 'https://ui.guildofgleks.com';
export const SITE_NAME = 'Guild of Gleks UI';

/** `/` redirects here (`app.routes.ts`), so this page is the site's home for search engines. */
export const HOME_PATH = 'general/overview';

/** Social-card image. Square-ish, so the cards are `summary`, not `summary_large_image`. */
export const SOCIAL_IMAGE = `${SITE_URL}/gleks_ui_logo.png`;

export interface PageSeo {
  readonly title: string;
  readonly description: string;
}

/**
 * The `**` route's tags. Separate from `FALLBACK_SEO` because the two cases are different:
 * `components/<typo>` renders real chrome around an unknown name and honestly describes the
 * site, while this page describes nothing. Both are `noindex`; only this one answers a 404
 * (`app.routes.server.ts`), and a browser tab reading "Angular UI Component Library" over a
 * not-found page is simply wrong.
 */
export const NOT_FOUND_SEO: PageSeo = {
  title: `Page not found — ${SITE_NAME}`,
  description: 'This URL does not match any page in the Guild of Gleks UI documentation.',
};

export const FALLBACK_SEO: PageSeo = {
  title: `${SITE_NAME} — Angular UI Component Library`,
  description:
    'Documentation for @guildofgleks/ui, a lightweight Angular 21 and 22 component library: ' +
    'standalone, signal-based components themed with plain CSS custom properties.',
};

const component = (name: string, description: string): PageSeo => ({
  title: `Angular ${name} Component — ${SITE_NAME}`,
  description,
});

export const PAGE_SEO: Readonly<Record<string, PageSeo>> = {
  [HOME_PATH]: {
    title: `${SITE_NAME} — Angular UI Component Library`,
    description:
      'A lightweight Angular UI component library: 41 standalone, signal-based, OnPush components ' +
      'themed with plain CSS variables. No CDK, no Material, no Sass build step.',
  },
  components: {
    title: `Angular UI Components — ${SITE_NAME}`,
    description:
      'Every component in @guildofgleks/ui on one page, grouped by what it is for: buttons, form ' +
      'controls, tables, overlays and layout, each with a drawing and a one-line summary.',
  },
  'general/getting-started': {
    title: `Getting Started — Angular UI Library Setup`,
    description:
      'Install @guildofgleks/ui in an Angular 21 or 22 app: one npm package, one stylesheet ' +
      'import, and standalone components you import where you use them. No module, no theme ' +
      'compiler.',
  },
  'general/global-config': {
    title: `Global Configuration — provideGogConfig`,
    description:
      'Set library-wide defaults once with provideGogConfig: component sizes, scroll behaviour, ' +
      'toast position, theme storage and every user-facing string, overridable per injector.',
  },
  'general/theming': {
    title: `Theming Angular Components with CSS Variables`,
    description:
      'Retheme the whole library by overriding a handful of CSS custom properties — foundation, ' +
      'component and instance layers, 1681 tokens, no preprocessor and no rebuild.',
  },
  'general/theme-generator': {
    title: `Theme Generator — Build an Angular UI Theme`,
    description:
      'Pick colours, radii and spacing in the browser and copy out a ready CSS block that themes ' +
      'every Guild of Gleks UI component. No build step, no Sass, no theming API to learn.',
  },
  'general/compare': {
    title: `Angular UI Libraries Compared: Material, PrimeNG`,
    description:
      'How Guild of Gleks UI compares with Angular Material and PrimeNG on bundle size, ' +
      'dependencies, deprecated API and theming model — measured from the published packages.',
  },
  'general/compare-full': {
    title: `Full Technical Comparison — measured, reproducible`,
    description:
      'Every number behind the Angular UI library comparison: bundle weight per component, CSS ' +
      'weight, dependency trees and deprecation counts, each with the command that produced it.',
  },
  'general/faq': {
    title: `FAQ — Angular UI Component Library`,
    description:
      'Answers to the questions asked before adopting Guild of Gleks UI: browser support, form ' +
      'integration, accessibility, SSR, bundle size and how it relates to Material and PrimeNG.',
  },
  'general/primeng': {
    title: 'Coming from PrimeNG — Component and Token Map',
    description:
      'What each PrimeNG component, service and style rule is in Guild of Gleks UI: a table per ' +
      'group, recipes where there is no counterpart, and which CSS variable replaces which rule.',
  },
  'general/migrate-primeng': {
    title: 'Migrate from PrimeNG with a Schematic',
    description:
      'ng g @guildofgleks/ui:migrate-primeng converts PrimeNG templates and imports of an Angular ' +
      'app, a folder at a time, and lists in a report what is left for a person to decide.',
  },
  'general/releases': {
    title: `Releases and Changelog — Angular UI Library`,
    description:
      'Every release of @guildofgleks/ui, an Angular component library: what changed, what was ' +
      'fixed and what is deprecated, read from the changelog shipped inside the package itself.',
  },
  'general/agents': {
    title: 'AGENTS.md — AI Agent Reference',
    description:
      'The per-component API reference @guildofgleks/ui ships for a coding agent: exact input ' +
      'names, types and defaults, read live from the file inside the installed package.',
  },

  'components/accordion': component(
    'Accordion',
    'An accessible Angular accordion with single or multiple open panels, projected headers and ' +
      'chevrons, animated height and full keyboard support.',
  ),
  'components/drawer': component(
    'Drawer',
    'An Angular drawer from any edge of the window, with a footer that stays in sight, a focus trap, Escape and scroll lock shared with the dialogs, and a modeless mode.',
  ),
  'components/numberfield': component(
    'Number Field',
    'An Angular number field: currency, units and fraction digits in any locale, a plain number while edited, bounds, steps, and a value that is always number or null.',
  ),
  'components/otp': component(
    'One-time Code',
    'An Angular one-time code input that is one real text field: paste, SMS autofill, groups, letters, a masked PIN, and an event when the last cell is filled.',
  ),
  'components/input-group': component(
    'Input Group',
    'An Angular input group that joins fields, selects, date pickers, buttons and text into one row, with one size, one set of corners and each error under its own field.',
  ),
  'components/tree': component(
    'Tree',
    'An Angular tree view over your own objects: single, multiple and checkbox selection, search, lazy branches, custom rows and the full tree keyboard pattern.',
  ),
  'components/tree-select': component(
    'Tree Select',
    'An Angular tree select: a form field that opens a searchable tree of your own objects, with single, multiple or checkbox selection and branches loaded on demand.',
  ),
  'components/split-button': component(
    'Split Button',
    'An Angular split button: a main action beside a menu of the others, with every button variant, severity and size, a loading state and a joined look.',
  ),
  'components/menubar': component(
    'Menubar',
    'An Angular menubar for an application’s commands: menus and submenus under your own buttons, the full menubar keyboard pattern, and folding by its own width.',
  ),
  'components/nav-menu': component(
    'Nav Menu',
    'An Angular side navigation on your own router links: nested groups that open on the current page by themselves, icons and badges, and aria-current throughout.',
  ),
  'components/splitter': component(
    'Splitter',
    'An Angular splitter: resizable panes side by side or stacked, nested to any depth, with limits in any CSS unit, two-way sizes and full keyboard support.',
  ),
  'components/picklist': component(
    'Picklist',
    'An Angular picklist (dual listbox): move options between two lists by keyboard, pointer or touch, search each, put the chosen in order, with one array as the value.',
  ),
  'components/carousel': component(
    'Carousel',
    'An Angular carousel for photos or any template: swipe, arrows, dots and keys, several slides in view, an endless loop, and autoplay that can always be stopped.',
  ),
  'components/image-viewer': component(
    'Image Viewer',
    'An Angular image viewer (lightbox): full-window photos with zoom by wheel, pinch or keys, swipe between them, thumbnails and captions, in a native modal dialog.',
  ),
  'components/video-player': component(
    'Video Player',
    'An Angular video player on the native video element: themed controls, captions, quality and speed menus, full keyboard shortcuts, touch gestures and full screen.',
  ),
  'components/breadcrumbs': component(
    'Breadcrumbs',
    'Angular breadcrumbs on your own router links: a named landmark, aria-current on the last item, ' +
      'hidden separators mirrored in RTL, and a collapsible middle that hands focus on when expanded.',
  ),
  'components/context-menu': component(
    'Context Menu',
    'An Angular context menu for right-click, long press and Shift+F10: one listener for a whole ' +
      'list, typed data about what was clicked, and the full keyboard of an ARIA menu.',
  ),
  'components/mask': component(
    'Input Mask',
    'An Angular input mask directive for phone numbers, postcodes and card numbers: raw or ' +
      'formatted form values, a validator, custom slot characters and a steady caret.',
  ),
  'components/popover': component(
    'Popover',
    'An Angular popover anchored to your own button: a non-modal dialog that takes focus, follows ' +
      'its trigger on scroll, is never clipped, and closes on Escape or a press outside.',
  ),
  'components/scheduler': component(
    'Scheduler',
    'An Angular event scheduler with month, week, day and agenda views: drag-and-drop editing, ' +
      'time zones, loading state and full keyboard support, from its own entry point.',
  ),
  'components/stepper': component(
    'Stepper',
    'An Angular stepper that indicates progress rather than owning a wizard: states announced in ' +
      'words, linear reachability derived from your data, horizontal and vertical, four sizes.',
  ),
  'components/file-upload': component(
    'File Upload',
    'Angular file upload with a drop zone over a real file input: accept, maxSize and maxFiles ' +
      'enforced on picked and dropped files alike, refusals reported, and a ControlValueAccessor.',
  ),
  'components/rating': component(
    'Rating',
    'An Angular star rating drawn over native radios — one tab stop, arrow keys, named stars — with ' +
      'a clearable option, forms support, and a read-only score shown to the nearest half.',
  ),
  'components/gantt': component(
    'Gantt',
    'An Angular Gantt chart for your own tasks: a tree with your columns, milestones, links, five ' +
      'scales, thousands of rows, and dragging that your server confirms.',
  ),
  'components/chart': component(
    'Chart',
    'Angular charts with no charting library behind them: bars, lines, areas, a doughnut, a pie, a ' +
      'polar and a radar in your theme’s colours, with the keyboard and a table for a screen reader.',
  ),
  'components/descriptions': component(
    'Descriptions',
    'An Angular description list for a record: labels and values in as many columns as fit, a dash ' +
      'for what is missing, and placeholders while the values load.',
  ),
  'components/timeline': component(
    'Timeline',
    'An Angular timeline for an order history or an audit log: your own objects, a heading per day, ' +
      'times in your locale and time zone, and templates for the mark and the content.',
  ),
  'components/empty-state': component(
    'Empty State',
    'An Angular empty state that a screen reader actually hears: announced when it appears and ' +
      'again when its message changes, with an icon or illustration, a heading level and actions.',
  ),
  'components/alert': component(
    'Alert',
    'A persistent, in-flow Angular alert: five severities, an optional heading and close button, ' +
      'and a screen-reader announcement you can switch off for messages already on the page.',
  ),
  'components/avatar': component(
    'Avatar',
    'An Angular avatar that falls back from the picture to initials to an icon, even for an image ' +
      'that failed before hydration, plus an overlapping avatar group with a named +N.',
  ),
  'components/autocomplete': component(
    'Autocomplete',
    'Angular autocomplete input with async options, load-more paging, custom option templates and ' +
      'full ControlValueAccessor support for reactive and template-driven forms.',
  ),
  'components/badge': component(
    'Badge',
    'A badge directive that attaches a count or status dot to any element you already have — ' +
      'buttons, icons, avatars — instead of wrapping it in another component.',
  ),
  'components/button': component(
    'Button',
    'Angular button as a directive on your own element or as a component: four variants, three ' +
      'sizes, loading and icon states, and an anchor flavour that keeps real link semantics.',
  ),
  'components/button-toggle': component(
    'Button Toggle',
    'A segmented control for Angular: single or multiple selection, roving focus, keyboard ' +
      'navigation and options projected as ordinary buttons you can style.',
  ),
  'components/calendar': component(
    'Calendar',
    'A standalone Angular calendar: single date, range and time selection, multiple months, ' +
      'locale-aware week start and shortcut buttons — the datepicker panel, usable on its own.',
  ),
  'components/checkbox': component(
    'Checkbox',
    'An accessible Angular checkbox built on a real input element, with an indeterminate state, ' +
      'a projectable check icon and CSS-variable theming.',
  ),
  'components/chip': component(
    'Chip',
    'Angular chips for filters, selections and inputs: removable, clickable and disabled states, ' +
      'with icons and full keyboard handling.',
  ),
  'components/collapsible': component(
    'Collapsible',
    'A minimal Angular show/hide primitive: a trigger directive and a content directive, animated ' +
      'height, and no opinion about how either one looks.',
  ),
  'components/card': component(
    'Card',
    'A surface for one self-contained thing in Angular: named by its own heading, with an ' +
      'optional link that activates the whole surface without swallowing the controls inside it.',
  ),
  'components/panel': component(
    'Panel',
    'A titled region of an Angular page: a real landmark named by its heading, optional ' +
      'collapsing built on gog-collapsible, and a loading state that keeps the title.',
  ),
  'components/datepicker': component(
    'Datepicker',
    'Angular datepicker with range and time selection, min/max bounds, keyboard navigation, ' +
      'locale-aware formatting and a text input you can still type into.',
  ),
  'components/dialog': component(
    'Dialog',
    'Angular modal dialog with a focus trap, Escape to close and restored focus — opened in the ' +
      'template or through DialogService, plus a ready-made confirmation dialog.',
  ),
  'components/divider': component(
    'Divider',
    'A horizontal or vertical divider with inset and style variants, themed by the same CSS ' +
      'variables as every other Guild of Gleks UI component.',
  ),
  'components/icon': component(
    'Icon',
    '142 built-in outline icons plus provideGogIcons to register your own set by name — sized and ' +
      'coloured from CSS variables, so icons inherit from wherever they are used.',
  ),
  'components/inputfield': component(
    'Input Field',
    'Angular text input with floating labels, prefix and suffix add-ons, a clear button, ' +
      'validation states and every native attribute passed straight through.',
  ),
  'general/rtl': {
    title: 'Right-to-left — Guild of Gleks UI',
    description:
      'Angular RTL support with no per-component configuration: dir="rtl" on the document or ' +
      'any region mirrors every component, portaled overlays included.',
  },
  'components/menu': component(
    'Menu',
    'An accessible Angular command menu — the trigger and the items are your own buttons, ' +
      'with full WAI-ARIA menu-button keyboard support and a panel nothing can clip.',
  ),
  'components/multiselect': component(
    'Multiselect',
    'Angular multi-select with chips, a filter, select-all, custom option templates and overlay ' +
      'positioning that flips when it runs out of room.',
  ),
  'components/paginator': component(
    'Paginator',
    'A standalone Angular paginator with window or ellipsis page ranges, an optional page-size ' +
      'select and translatable labels — used by gog-table or on its own.',
  ),
  'components/progressbar': component(
    'Progress Bar',
    'Determinate and indeterminate Angular progress bars, with label, size and colour driven by ' +
      'CSS custom properties.',
  ),
  'components/radio-group': component(
    'Radio Group',
    'An Angular radio group built on native inputs, so arrow-key navigation is the browser’s — ' +
      'with proper role, labelling and form integration on top.',
  ),
  'components/ripple': component(
    'Ripple',
    'A pointer-position press ripple for Angular, as a directive rather than a component: no ' +
      'wrapper, no layout change, and off by default until you switch it on.',
  ),
  'components/scroll': component(
    'Scroll',
    'A drop-in replacement for overflow: auto with a themeable overlay scrollbar — native ' +
      'scrolling, reach events and no hijacked wheel behaviour.',
  ),
  'components/select': component(
    'Select',
    'Angular select with an in-panel filter, custom option and chevron templates, typed values ' +
      'from your own DTOs and overlay positioning that stays on screen.',
  ),
  'components/skeleton': component(
    'Skeleton',
    'Loading placeholders in text, circle and rectangle shapes, with a shimmer that respects ' +
      'prefers-reduced-motion.',
  ),
  'components/slider': component(
    'Slider',
    'An Angular slider built on a real range input: single value or two-thumb range, vertical ' +
      'orientation, steps, a live value bubble and per-thumb aria labels.',
  ),
  'components/spinner': component(
    'Spinner',
    'A sized, themeable loading spinner plus an overlay variant that covers a container or the ' +
      'whole page while work is in flight.',
  ),
  'components/table': component(
    'Table',
    'Angular data table with sorting, pagination, row selection, custom cell templates and a lazy ' +
      'mode that hands sorting and paging to your server.',
  ),
  'components/tabs': component(
    'Tabs',
    'Angular tabs with projected tab content, lazy tab bodies, a scrollable header row and ' +
      'keyboard navigation that follows the WAI-ARIA tabs pattern.',
  ),
  'components/tag': component(
    'Tag',
    'Status tags in success, danger, warning and info flavours, with icons, sizes and shapes — ' +
      'for labelling rows, cards and list items.',
  ),
  'components/textarea': component(
    'Textarea',
    'Multi-line Angular text input with a floating label, clear button, resize control and ' +
      'validation states, sharing the input field’s look and tokens.',
  ),
  'components/toast': component(
    'Toast',
    'Angular toast notifications through a service: four corner positions, hover-pause, ' +
      'deduplication, stacking and an accessible live region.',
  ),
  'components/toggle': component(
    'Toggle',
    'An accessible Angular switch backed by a real checkbox input, with sizes, labels on either ' +
      'side and CSS-variable theming.',
  ),
  'components/tooltip': component(
    'Tooltip',
    'A tooltip directive for any element: four sides with automatic flipping, hover and focus ' +
      'triggers, delays, and text that screen readers actually announce.',
  ),
};
