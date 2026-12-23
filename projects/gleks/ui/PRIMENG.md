# From PrimeNG to `@guildofgleks/ui`

What each PrimeNG component is here, what to write where there is no counterpart, and which token
replaces which `.p-*` override. The schematic does most of the first part for you:

```bash
ng g @guildofgleks/ui:migrate-primeng --dry-run
```

Read this page for what it leaves behind: a `TODO(gog-migrate)` in a template, a line in
`gog-migration-report.md`, and your stylesheets, which it only lists. The full API of every component
is in `AGENTS.md`.

1. [Everywhere](#everywhere)
2. [Components](#components)
3. [Services](#services)
4. [Recipes](#recipes)
5. [Stylesheets](#stylesheets)

## Everywhere

| PrimeNG                                  | Here                                                                                |
| ---------------------------------------- | ----------------------------------------------------------------------------------- |
| `styleClass`                             | `class`                                                                             |
| `size="small"`, `"large"`                | `size="sm"`, `"lg"`; there are `xsm` and `md` too                                   |
| `severity="warn"`                        | `"warning"`                                                                         |
| `severity="secondary"`, `"contrast"`     | not a status: `variant="secondary"` on a button, `"neutral"` on a badge             |
| `(onClick)`, `(onChange)`, `(onRemove)`  | `(gogClick)`, `(valueChange)` or `(checkedChange)`, `(gogRemove)`                   |
| `$event.value`, `$event.checked`         | `$event` is the value itself                                                        |
| `(onFocus)`, `(onBlur)`                  | `(focusin)`, `(focusout)`                                                           |
| `showClear`                              | `clearable`                                                                         |
| `inputId` with a `<label for>`           | `label`, or `ariaLabel` when nothing is to be seen                                  |
| `appendTo="body"`                        | `appendToBody`, or once for the app in `GOG_CONFIG.dropdown.appendToBody`           |
| `[fluid]="false"`, which is the default  | `[fullWidth]="false"`: fields fill their line here                                  |
| `pTemplate="item"`, `#item`              | a directive of its own on the `<ng-template>`: `gogDropdownOption`, `gogTabContent` |
| `[pt]`, `[dt]`, `[style]` on inner parts | tokens, see [Stylesheets](#stylesheets)                                             |
| `[invalid]`                              | read from the form control; `errorMessage` shows the text                           |
| `<i class="pi pi-check">`                | `<gog-icon name="check" />`; an app's own glyphs go in through `provideGogIcons()`  |

## Components

`auto` is converted by the schematic, `by hand` is left as PrimeNG with a note.

### Buttons and labels

| PrimeNG                     | Here                                               | What to know                                                                     |         |
| --------------------------- | -------------------------------------------------- | -------------------------------------------------------------------------------- | ------- |
| `p-button`, `pButton`       | `gog-button`, `[gogButton]` on your own `<button>` | with `routerLink` or `href` it is `<a gogButton>`; `text` and `link` are `ghost` | auto    |
| `p-togglebutton`            | `gog-button` with `[ariaPressed]`                  | in a reactive form, set the value in `(gogClick)`                                | auto    |
| `p-selectbutton`            | `gog-button-toggle-group`                          |                                                                                  | auto    |
| `p-splitbutton`             | `gog-split-button` with `[menu]`                   | the items are markup in a `gog-menu`                                             | by hand |
| `p-speeddial`               | `gog-menu` on a round button                       |                                                                                  | by hand |
| `pTooltip`                  | `gogTooltip`                                       | HTML goes in an `<ng-template>`, not in a string                                 | auto    |
| `pRipple`                   | `gogRipple`                                        | for the library's own components: `GOG_CONFIG.ripple.enabled`                    | auto    |
| `p-tag`                     | `gog-tag`                                          | `severity` is `variant`, `rounded` is `shape="pill"`                             | auto    |
| `p-chip`                    | `gog-chip`                                         | it is a button unless `[clickable]="false"`                                      | auto    |
| `p-badge`                   | `gog-badge`                                        |                                                                                  | auto    |
| `pBadge`, `p-overlaybadge`  | `[gogBadge]` on the element                        |                                                                                  | auto    |
| `p-avatar`, `p-avatargroup` | `gog-avatar`, `gog-avatar-group`                   | `name` is what a screen reader says                                              | auto    |

### Fields

| PrimeNG                               | Here                                               | What to know                                                                       |         |
| ------------------------------------- | -------------------------------------------------- | ---------------------------------------------------------------------------------- | ------- |
| `pInputText`, `pTextarea`             | `gog-inputfield`, `gog-textarea`                   | a component and not a directive: a reference to it is not an `<input>`             | auto    |
| `p-floatlabel`, `p-iftalabel`         | `label` with `floatLabel="over"`, `"in"` or `"on"` | no wrapper element                                                                 | auto    |
| `p-iconfield`, `p-inputicon`          | `iconStart`, `iconEnd`                             | for a button inside the field, `gogInputAddonEnd`                                  | auto    |
| `p-inputgroup`, `p-inputgroupaddon`   | `gog-input-group`                                  |                                                                                    | auto    |
| `p-inputnumber`                       | `gog-numberfield`                                  | fraction digits are one input, `fractionDigits`                                    | auto    |
| `p-inputmask`                         | `mask` on `gog-inputfield`, or `input[gogMask]`    | a digit is `0` and was `9`                                                         | auto    |
| `p-inputotp`                          | `gog-otp`                                          |                                                                                    | auto    |
| `p-password`                          | `gog-inputfield type="password"`                   | there is no strength meter                                                         | auto    |
| `p-select`, `p-dropdown`              | `gog-select`                                       | the default fields are `name` and `id`; plain strings and numbers work as they are | auto    |
| `p-multiselect`                       | `gog-multiselect`                                  | a limit on how many is yours, in `(valueChange)`                                   | auto    |
| `p-autocomplete`                      | `gog-autocomplete`                                 | `suggestions` is `options`; with your own search, `[filterLocal]="false"`          | auto    |
| `p-listbox`                           | none                                               | `gog-select`, `gog-multiselect` or `gog-radio-group`, by what it was for           | by hand |
| `p-datepicker`, `p-calendar`          | `gog-datepicker`; `gog-calendar` for `inline`      | `dateFormat` is `format`: `dd.mm.yy` becomes `dd.MM.yyyy`                          | auto    |
| `p-checkbox`                          | `gog-checkbox`                                     | `[value]` with an array works as before                                            | auto    |
| `p-toggleswitch`                      | `gog-toggle`                                       |                                                                                    | auto    |
| `p-radiobutton`                       | one `gog-radio-group` for all of them              | those that do not stand together stay                                              | auto    |
| `p-rating`, `p-slider`                | `gog-rating`, `gog-slider`                         |                                                                                    | auto    |
| `p-picklist`                          | `gog-picklist`                                     | one list of `options` and a `value`, not two lists that rows move between          | auto    |
| `p-orderlist`                         | none                                               | `gog-picklist` with `reorder` orders its right list                                | by hand |
| `p-treeselect`                        | `gog-tree-select`                                  | its value holds keys, not nodes                                                    | by hand |
| `p-fileupload`                        | `gog-file-upload`                                  | it holds the files; sending them is yours                                          | by hand |
| `p-colorpicker`, `p-knob`, `p-editor` | none                                               | see [Recipes](#recipes)                                                            | by hand |

### Data

| PrimeNG       | Here                           | What to know                                                                                |         |
| ------------- | ------------------------------ | ------------------------------------------------------------------------------------------- | ------- |
| `p-table`     | `gog-table` with `gog-column`  | see below; a table whose rows and titles do not pair up stays, or becomes `table[gogTable]` | auto    |
| `p-paginator` | `gog-paginator`                | pages count from 1                                                                          | auto    |
| `p-tree`      | `gog-tree`                     | its selection holds keys, not nodes                                                         | by hand |
| `p-treetable` | `gog-table` with `rowChildren` | needs `dataKey`                                                                             | by hand |
| `p-carousel`  | `gog-carousel`                 | horizontal only, one slide at a time                                                        | auto    |
| `p-galleria`  | `gog-carousel`                 | with `gog-image-viewer` for the full screen                                                 | by hand |
| `p-image`     | an `<img>`                     | with `gog-image-viewer` for its preview                                                     | by hand |
| `p-timeline`  | `gog-timeline`                 | vertical, on one side of the line; it draws the time itself, from `eventDate`               | auto    |
| `p-chart`     | `gog-chart`                    | takes your rows, and not `labels` and `datasets`; see [Recipes](#recipes)                   | by hand |
| `p-dataview`  | none                           | see [Recipes](#recipes)                                                                     | by hand |

What a table is made of:

| `p-table`                                                 | `gog-table`                                                                                   |
| --------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `#header` and `#body`, cell for cell                      | one `gog-column` for both, with `gogColumnHeader` and `gogColumnBody` where needed            |
| `[value]` before the data arrives                         | the same: `null` and `undefined` are no rows                                                  |
| `pSortableColumn`, `p-sortIcon`                           | `sortable`                                                                                    |
| `sortField`, `sortOrder`                                  | `[sort]="{ field: 'name', direction: 'desc' }"`                                               |
| `(sortFunction)`                                          | the column's `comparator`                                                                     |
| `paginator`, `[rows]`, `rowsPerPageOptions`               | `[pageSize]`, `[pageSizeOptions]`, `showPageSizeSelect`                                       |
| `table.filterGlobal(text, …)`, `globalFilterFields`       | `[filter]="text"`; `filterFields` for fields that have no column                              |
| `p-columnFilter`, `table.filter(value, 'name', 'equals')` | `showColumnFilters` with the column's `filterMatch`, `table.setColumnFilter('name', value)`   |
| `scrollable`, `scrollHeight="400px"`                      | `maxHeight="400px"`, `stickyHeader`                                                           |
| `virtualScroll`                                           | `virtualize`, with `maxHeight`                                                                |
| `selectionMode="single"`, `[(selection)]`                 | the same, and `selection` is a list there too                                                 |
| `p-tableCheckbox`, `p-tableHeaderCheckbox`                | drawn by the table under `selectionMode="multiple"`                                           |
| `pRowToggler`, `#expandedrow`                             | `gogRowDetail`; the table draws the button                                                    |
| `rowGroupMode`, `groupRowsBy`                             | `groupBy`, `groupDisplay`                                                                     |
| `resizableColumns`, `reorderableColumns`                  | `resizable`, `reorderable`; `[(columnWidths)]`, `[(columnOrder)]` to save them                |
| `[contextMenu]`                                           | `[gogContextMenu]` with `[gogContextMenuResolve]="table.rowOf"`                               |
| `(onLazyLoad)`                                            | `lazy` with `(gogSortChange)`, `(gogPageChange)`, `(pageSizeChange)`; see [Recipes](#recipes) |
| `[class]`, `[style]` on the `<tr>`                        | `rowClass`, `rowStyle`: functions of the row                                                  |
| `pFrozenColumn`, `alignFrozen="right"`                    | `frozen` on the `gog-column`, `frozen="end"`                                                  |
| editing in place, `exportCSV()`                           | none; editing is a [recipe](#recipes)                                                         |

### Surfaces, overlays and navigation

| PrimeNG                              | Here                                     | What to know                                                                                          |         |
| ------------------------------------ | ---------------------------------------- | ----------------------------------------------------------------------------------------------------- | ------- |
| `p-card`                             | `gog-card`                               | `gogCardHeader`, `gogCardMedia`, `gogCardFooter` are your own elements                                | auto    |
| `p-panel`, `p-fieldset`              | `gog-panel`                              | `collapsed` is `open`, the other way round                                                            | auto    |
| `p-accordion` and its panels         | `gog-accordion`, `gog-accordion-panel`   | with `multi` the open ones are a `Set`, `[(openIds)]`                                                 | auto    |
| `p-tabs`                             | `gog-tabs`, `gog-tab`                    | the active one is a position, `activeIndex`                                                           | auto    |
| `p-stepper`                          | `gog-stepper`                            | it draws the steps; what each one shows is yours                                                      | auto    |
| `p-splitter`                         | `gog-splitter`                           |                                                                                                       | auto    |
| `p-scrollpanel`                      | `gog-scroll`                             |                                                                                                       | auto    |
| `p-divider`                          | `gog-divider`                            |                                                                                                       | auto    |
| `p-dialog`                           | `gog-dialog`                             | `visible` is `open`; modal unless told not to be; needs `<gog-dynamic-dialog />` once in the app      | auto    |
| `p-drawer`, `p-sidebar`              | `gog-drawer`                             | `position` is `side`: `left` is `start`; unset it is at the `end`. Needs `<gog-dynamic-dialog />` too | auto    |
| `p-popover`                          | `gog-popover`                            | a press outside always closes it                                                                      | auto    |
| `p-contextmenu`                      | `gog-context-menu`                       |                                                                                                       | auto    |
| `p-menu`, `p-tieredmenu`             | `gog-menu` with `[gogMenuTrigger]`       | items are markup, not a `MenuItem[]`                                                                  | by hand |
| `p-menubar`, `p-panelmenu`           | `gog-menubar`, `gog-nav-menu`            | the same                                                                                              | by hand |
| `p-breadcrumb`                       | `gog-breadcrumbs`                        |                                                                                                       | auto    |
| `p-message`                          | `gog-alert`                              |                                                                                                       | auto    |
| `p-progressbar`, `p-progressspinner` | `gog-progressbar`, `gog-spinner`         |                                                                                                       | auto    |
| `p-skeleton`                         | `gog-skeleton`                           |                                                                                                       | auto    |
| `p-toast`                            | one `<gog-toast-container />` in the app |                                                                                                       | auto    |
| `p-confirmdialog`, `p-confirmpopup`  | nothing in the template                  | `ConfirmService` asks in a dialog, or beside an element with `anchor`                                 | auto    |
| `p-dynamicdialog`                    | one `<gog-dynamic-dialog />` in the app  |                                                                                                       | auto    |

## Services

`MessageService`, `ConfirmationService` and `DialogService` go on working from
`@guildofgleks/ui/primeng-compat`, so that a migration changes the import and nothing else. In new code,
and once there is time for the old, use this library's own:

| PrimeNG                                                     | Here                                                                    |
| ----------------------------------------------------------- | ----------------------------------------------------------------------- |
| `messages.add({ severity: 'success', summary, detail })`    | `toasts.success(detail, { title: summary })`                            |
| `messages.clear(key)`                                       | `toasts.dismissAll(group)`                                              |
| `confirmation.confirm({ header, message, accept, reject })` | `if (await confirm.ask({ title: header, description: message })) { … }` |
| `confirmation.confirm({ target, … })`                       | the same with `anchor`                                                  |
| `dialogs.open(Edit, { header, data })`                      | `dialogs.open({ component: Edit, title, inputs })`                      |

## Recipes

### A colour

```html
<label>Colour <input type="color" [value]="color()" (input)="pick($event)" /></label>
```

### A knob

`gog-slider` to set a number and `gog-progressbar` with `showValue` to show one.

### A chart (`p-chart`)

`gog-chart` takes the rows as the server sent them, so what turned them into `labels` and `datasets` goes away:

```html
<gog-chart ariaLabel="Results by test" stacked [data]="tests()" category="name">
  <gog-chart-series value="passed" label="Passed" color="success" />
  <gog-chart-series value="failed" label="Failed" color="danger" />
</gog-chart>
```

| Chart.js                                   | `gog-chart`                                                                |
| ------------------------------------------ | -------------------------------------------------------------------------- |
| `labels`                                   | `category`                                                                 |
| one of the `datasets`                      | a `<gog-chart-series>`, with `value` and `label`                           |
| `type="polarArea"`                         | `type="polar"`: a slice shows its value by its area, and not by its radius |
| `fill: true` on a line                     | `type="area"`                                                              |
| `tension`                                  | `smooth`                                                                   |
| `borderDash`                               | `dashed`                                                                   |
| `indexAxis: 'y'`                           | `horizontal`                                                               |
| `scales.x.stacked` and `scales.y.stacked`  | `stacked`                                                                  |
| an array of `backgroundColor`, one per row | `categoryColor`; without it the theme gives the colours                    |
| colours read with `getComputedStyle`       | nothing: the chart follows the theme                                       |
| `plugins.title`                            | a heading of your own, and `ariaLabel`                                     |
| `scales.y1`                                | two charts: two scales in one can be made to agree or disagree at will     |

### Cards or rows of data (`p-dataview`)

```html
@for (product of products(); track product.id) {
<gog-card variant="elevated">
  <h3 gogCardHeader>{{ product.name }}</h3>
  {{ product.price }}
</gog-card>
} @empty {
<gog-empty-state heading="No products" />
}
<gog-paginator [totalRecords]="total()" [pageSize]="20" (gogPaginate)="load($event.page)" />
```

### A dock, a speed dial

Links or buttons in a row of your own, each with a `gogTooltip`; for a speed dial, one button that opens a
menu:

```html
<button gogButton type="button" aria-label="Create" [gogMenuTrigger]="create">
  <gog-icon name="plus" />
</button>
<gog-menu #create>
  <button gogMenuItem type="button" (click)="addOrder()">Order</button>
  <button gogMenuItem type="button" (click)="addClient()">Client</button>
</gog-menu>
```

### Editing in a table

A column's template shows a field while the app says its row is being edited:

```html
<gog-column field="name" header="Name">
  <ng-template gogColumnBody [gogColumnBodyTypeOf]="rows()" let-row>
    @if (editing() === row.id) {
    <gog-inputfield ariaLabel="Name" size="sm" [(value)]="draft" (keydown.enter)="save(row)" />
    } @else { {{ row.name }}
    <button gogButton type="button" variant="ghost" size="sm" (click)="edit(row)">Edit</button>
    }
  </ng-template>
</gog-column>
```

### A table the server pages (`onLazyLoad`)

```html
<gog-table
  lazy
  [value]="page().rows"
  [totalRecords]="page().total"
  [(pageSize)]="pageSize"
  (gogPageChange)="load($event)"
  (gogSortChange)="sort.set($event); load(1)"
  (pageSizeChange)="load(1)"
>
  <gog-column field="name" header="Name" sortable />
</gog-table>
```

A new sort goes to page 1 without a `gogPageChange`, so one press is one request.

### A copy button

```html
<button gogButton type="button" variant="ghost" size="sm" (click)="copy(code)">
  {{ copied() ? 'Copied' : 'Copy' }}
</button>
```

`copy` is `navigator.clipboard.writeText(code)`, and a signal that goes back after two seconds.

### What is left to other packages

- `p-chart` with a second scale, a scatter or a bubble chart: Chart.js on your own `<canvas>`.
- `p-editor` is Quill in a wrapper: the same.
- `pDraggable` and `pDroppable`: `@angular/cdk/drag-drop`.

## Stylesheets

A converted component has none of PrimeNG's classes, so a rule on `.p-datatable` stops matching and nothing
says so in a build. The report lists every file that has some. **Do not translate a rule to the class
that is there now**: `gog-*` classes are private and change without notice. Set a token, on `:root` for
the whole app or on a class of your own for one place:

```css
.orders {
  --gog-table-header-bg: var(--gog-surface-color);
}
```

Many rules only undid the look of Aura, and can go: start with the `primeng` or `primeng-dark` theme, delete
the `.p-*` rules, and put back what is missed.

### By what the rule was on

| Rule on                                                   | Token, or input                                                                                    |
| --------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| `.p-datatable-thead > tr > th`                            | `--gog-table-header-bg`, `--gog-table-accent-color`, `--gog-table-header-text-transform`           |
| `.p-datatable-tbody > tr`                                 | `--gog-table-surface`, `--gog-table-text-color`, `--gog-table-hover-bg`, `--gog-table-selected-bg` |
| `.p-datatable-tbody > tr > td` padding, `.p-datatable-sm` | the table's `size`; `--gog-table-padding-h`, `--gog-table-md-padding-v`                            |
| `.p-datatable` borders                                    | `--gog-table-border-color`, `--gog-table-row-border-width`; `showColumnBorders`                    |
| `.p-datatable-table-container` height                     | `maxHeight`                                                                                        |
| `.p-button`                                               | `--gog-button-radius`, `--gog-button-md-padding`, `--gog-button-primary-bg`                        |
| `.p-button-sm`, `.p-button-text`                          | `size="sm"`, `variant="ghost"`                                                                     |
| `.p-togglebutton-checked`                                 | `--gog-button-toggle-selected-bg`, `--gog-button-toggle-selected-color`                            |
| `.p-inputtext`                                            | `--gog-control-border-width`, `--gog-control-boundary-color`, `--gog-field-md-padding-y`           |
| `.p-floatlabel`, `label` over a field                     | `--gog-field-label-color`, `--gog-field-label-font-size`                                           |
| `.p-select`, `.p-select-label`                            | `--gog-select-field-bg`, `--gog-select-field-border`, `--gog-select-radius`                        |
| `.p-select-list`, `.p-select-option`                      | `dropdownMaxHeight`; `--gog-select-option-height`, `--gog-select-option-hover-bg`                  |
| `.p-multiselect`, `.p-multiselect-label`                  | `--gog-multiselect-field-bg`, `--gog-multiselect-field-border`                                     |
| `.p-dialog` size, `.p-dialog-content`                     | `width`, `maxWidth`; `--gog-dialog-body-padding`, `--gog-dialog-body-max-height`                   |
| `.p-dialog-header`, `.p-dialog-close-button`              | `--gog-dialog-header-padding`, `--gog-dialog-title-font-size`, `--gog-dialog-close-color`          |
| `.p-dialog-mask`                                          | `--gog-dialog-backdrop-bg`, `--gog-dialog-backdrop-blur`                                           |
| `.p-accordionheader`, `.p-accordioncontent-content`       | `--gog-accordion-header-bg`, `--gog-accordion-md-padding-x`, `--gog-accordion-body-bg`             |
| `.p-card`, `.p-card-body`                                 | `size`; `--gog-card-radius`, `--gog-card-md-padding-x`, `--gog-card-elevated-bg`                   |
| `.p-fieldset`, `.p-panel`                                 | `--gog-panel-radius`, `--gog-panel-outlined-bg`, `--gog-panel-heading-font-size`                   |
| `.p-tab`                                                  | `--gog-tabs-active-color`, `--gog-tabs-indicator-color`, `--gog-tabs-md-padding`                   |
| `.p-tag`, `.p-chip`, `.p-badge`                           | `--gog-tag-radius`, `--gog-chip-bg`, `--gog-badge-neutral-bg`                                      |
| `.p-checkbox-box`                                         | `--gog-checkbox-border-color`, `--gog-checkbox-checked-bg`                                         |
| `.p-paginator`                                            | `--gog-paginator-gap`; its buttons are `gog-button`s                                               |
| `.p-tree-node-content`                                    | `--gog-tree-row-padding-y`, `--gog-tree-row-selected-bg`                                           |
| `.p-picklist`                                             | `height`; `--gog-picklist-bg`, `--gog-picklist-option-hover-bg`                                    |
| `.p-tooltip-text`, `.p-tooltip-arrow`                     | `--gog-tooltip-bg`, `--gog-tooltip-max-width`, `--gog-tooltip-arrow-size`                          |
| `.p-scrollpanel-bar`                                      | `--gog-scroll-thumb-bg`, `--gog-scroll-normal-track-width`                                         |
| `.p-disabled`                                             | `--gog-disabled-opacity`                                                                           |
| `z-index` of anything                                     | `--gog-z-base`; beside PrimeNG's own layers, `2000`                                                |

### PrimeNG's variables

| `--p-*`                                                       | `--gog-*`                                                          |
| ------------------------------------------------------------- | ------------------------------------------------------------------ |
| `--p-text-color`                                              | `--gog-text-color`                                                 |
| `--p-text-muted-color`, `--p-text-secondary-color`            | `--gog-muted-text-color`                                           |
| `--p-primary-color`                                           | `--gog-accent-color`                                               |
| `--p-primary-contrast-color`                                  | `--gog-accent-text-color`                                          |
| `--p-content-background`, `--p-surface-card`, `--p-surface-0` | `--gog-surface-color`                                              |
| `--p-content-border-color`, `--p-surface-border`              | `--gog-border-color`                                               |
| `--p-inputtext-border-color`                                  | `--gog-control-boundary-color`                                     |
| `--p-content-hover-background`                                | `--gog-hover-color`                                                |
| `--p-border-radius`                                           | `--gog-radius`                                                     |
| `--p-red-500`, `--p-green-500`, `--p-yellow-500`              | `--gog-danger-color`, `--gog-success-color`, `--gog-warning-color` |
| `--p-surface-50` … `--p-surface-950`                          | no scale: name what the colour is for, from the rows above         |
