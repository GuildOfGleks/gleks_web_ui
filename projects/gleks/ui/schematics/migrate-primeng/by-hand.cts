/** Why a component is still PrimeNG's, and what to use instead. */
export const BY_HAND: Readonly<Record<string, string>> = {
  'p-popover':
    'gog-popover with [gogPopoverTrigger] on what opens it: there is no toggle($event) to call',
  'p-menu': 'gog-menu with [gogMenuTrigger], its items written as markup',
  'p-tieredmenu': 'gog-menu with [gogMenuTrigger], its items written as markup',
  'p-contextmenu': 'gog-context-menu, its items written as markup',
  'p-menubar': 'gog-menubar, its items written as markup',
  'p-panelmenu': 'gog-nav-menu, its items written as markup',
  'p-breadcrumb': 'gog-breadcrumbs with [items]',
  'p-splitbutton': 'gog-split-button with a gog-menu',
  'p-picklist': 'gog-picklist: [options] is both lists together and [(value)] the chosen ones',
  'p-splitter': 'gog-splitter with a gog-splitter-pane for each panel',
  'p-paginator': 'gog-paginator: [(page)] counts pages from 1, where [first] counted records',
  'p-fileupload': 'gog-file-upload: it holds the files, and the app sends them',
  'p-tree': 'gog-tree: its selection holds keys, not nodes',
  'p-treeselect': 'gog-tree-select: its value holds keys, not nodes',
  'p-treetable': 'gog-table with rowChildren',
  'p-togglebutton': 'gog-button with [ariaPressed]',
  'p-listbox': 'no counterpart: gog-select, gog-multiselect or gog-radio-group, by what it is for',
  'p-chart': 'no counterpart: use Chart.js directly',
  'p-stepper': 'gog-stepper with [steps]',
  'p-speeddial': 'no counterpart: gog-menu',
  'p-colorpicker': 'no counterpart: <input type="color">',
  'p-knob': 'no counterpart: gog-slider or gog-progressbar',
  'p-dataview': 'no counterpart: an @for over gog-card, or gog-table',
  'p-editor': 'no counterpart: use Quill directly',
  'p-carousel': 'no counterpart',
  'p-galleria': 'no counterpart',
  'p-timeline': 'no counterpart',
  'p-orderlist': 'no counterpart: gog-picklist orders its right list',
};

/** Driven by a PrimeNG service, so the tag and the service have to move together. */
export const WITH_SERVICE: Readonly<Record<string, string>> = {
  'p-toast': 'gog-toast-container, once MessageService is ToastService',
  'p-confirmdialog': 'not needed once ConfirmationService is ConfirmService',
  'p-confirmpopup': 'not needed once ConfirmationService is ConfirmService with an anchor',
  'p-dynamicdialog':
    'gog-dynamic-dialog, once DialogService is the one from @guildofgleks/ui/dialog',
};
