import type { El } from '../element.cjs';
import { common } from '../fields.cjs';
import { indentOf } from './surfaces.cjs';
import { isColumns } from './table.cjs';

/** Why a menu stays, or what its rule still has to do. */
interface Plan {
  stays?: string;
  opened: string[];
  todo?: string;
}

const plans = new WeakMap<El, Plan>();

/**
 * Runs before anything is written: here the region names its menu, so what opened a menu has to
 * change with it. A menu that something still PrimeNG opens stays PrimeNG.
 */
export function contextMenuLinks(el: El): void {
  if (el.tag !== 'p-contextmenu') return;
  const { attrs, is, template } = el;
  const plan: Plan = { opened: [] };
  plans.set(el, plan);
  if (!attrs.has('model')) plan.stays = 'its items are not in the template: no [model]';
  if (el.elements().some((child) => child.slotName())) {
    plan.stays = 'its items have a template of their own';
  }
  const ref = attrs.refs().find(({ value }) => value === null)?.name;
  const users = template
    .all()
    .filter(
      (other) => other !== el && ref && other.attrs.get('contextMenu')?.value?.trim() === ref,
    );
  const still = users.find(
    (other) => other.tag !== 'p-table' || !template.converts('p-table') || !isColumns(other),
  );
  if (still) plan.stays = `a ${still.tag} that stays PrimeNG opens it`;
  if (plan.stays) return;

  const opens = (other: El, name: string): void => {
    other.attrs.bind('gogContextMenu', name);
    other.use('context-menu', 'GogContextMenuTriggerDirective');
  };
  for (const table of users) {
    table.attrs.take('contextMenu');
    if (ref) opens(table, ref);
    plan.opened.push(...selected(table));
  }

  for (const other of ref ? template.all() : []) {
    const event = other.attrs.event('contextmenu');
    const whole = new RegExp(`^\\s*${ref}\\.show\\(\\$event\\)\\s*;?\\s*$`);
    // A row's handler goes to its table, which reads it in its own words.
    if (!event || other.node.name === 'tr' || !whole.test(event.value ?? '')) continue;
    other.attrs.remove(event);
    if (ref) opens(other, ref);
  }

  const global = attrs.take('global');
  if (global && !is.isOff(global)) {
    plan.todo = 'it opened anywhere on the page: put [gogContextMenu] on the element around it all';
  }
  const target = attrs.take('target');
  if (!target) return;
  const name = target.value?.trim() ?? '';
  const region = template
    .all()
    .find((o) => !o.tag.startsWith('p-') && o.attrs.refs().some((r) => r.name === name));
  if (region) opens(region, el.refName('contextMenu'));
  else plan.todo = `[target]="${name}" opened it: put [gogContextMenu] on that element`;
}

/** The menu does not know what rows it is opened on, so its event has no type of theirs. */
const ROW = '$any($event)';
const WHOLE = '$any({ data: $event })';

/** What the table did with the row it was opened on, for the menu to do. */
function selected(table: El): string[] {
  const { attrs, is, template } = table;
  const out: string[] = [];
  const held = attrs.take('contextMenuSelection');
  if (held?.kind === 'both') {
    const name = held.value?.trim() ?? '';
    out.push(template.signals.has(name) ? `${name}.set(${ROW})` : `${name} = ${ROW}`);
  }
  const changed = attrs.takeEvent('contextMenuSelectionChange');
  if (changed?.value) out.push(is.rename(changed.value, '$event', ROW));
  const event = attrs.takeEvent('onContextMenuSelect');
  if (event) {
    const statement = is.mapEvent(event.value ?? '', { data: ROW }, WHOLE);
    if (statement !== null) {
      out.push(statement);
      if (statement.includes(WHOLE)) {
        table.check(`"${event.value}" gets { data } now, with no originalEvent`);
      }
    } else {
      table.todo(
        `(onContextMenuSelect)="${event.value}": (gogOpened) of the menu has the row, and nothing else`,
      );
    }
  }
  return out;
}

/** `<p-contextmenu [model]>` → `<gog-context-menu>` that draws the same model. */
export function contextMenu(el: El): string | null {
  const { attrs, is, template } = el;
  const plan = plans.get(el);
  if (!plan || plan.stays) {
    return el.stuck(`${plan?.stays}: gog-context-menu takes its items as markup`);
  }
  const given = attrs.take('model');
  const model = given ? is.expression(given) : '';
  common(el);
  for (const name of ['appendTo', 'triggerEvent', 'breakpoint', 'autoDisplay', 'tabindex', 'id']) {
    attrs.take(name);
  }
  for (const name of ['aria-label', 'attr.aria-label']) attrs.rename(name, 'ariaLabel');
  for (const statement of plan.opened) attrs.on('gogOpened', statement);
  for (const [from, to] of [
    ['onShow', 'gogOpened'],
    ['onHide', 'gogClosed'],
  ]) {
    const event = attrs.takeEvent(from);
    if (event) attrs.on(to, event.value ?? '');
  }
  if (plan.todo) el.todo(plan.todo);
  if (/\b(routerLink|url)\s*:/.test(template.classText)) {
    el.todo(
      'an item with a routerLink or a url did not only run a command: write it as an <a gogMenuItem>',
    );
  }
  if (!attrs.has('ariaLabel')) el.check('a menu needs a name: ariaLabel, such as "Row actions"');
  el.check('its model is a MenuItem[] of PrimeNG still: items written as markup need none');
  el.use('context-menu', 'GogContextMenuComponent', 'GogContextMenuContentDirective');
  el.use('menu', 'GogMenuItemDirective');
  const separator = /\bseparator\s*:/.test(template.classText);
  if (separator) el.use('divider', 'GogDividerComponent');
  const nested = /\bitems\s*:/.test(template.classText);
  if (nested) {
    el.use('menu', 'GogMenuComponent', 'GogMenuTriggerDirective');
    el.check('items inside an item are drawn one level down: a deeper one needs a gog-menu more');
  }
  const lines = [
    '<ng-template gogContextMenuContent>',
    ...items('item', model, separator, nested).map((line) => `  ${line}`),
    '</ng-template>',
  ];
  const indent = indentOf(el);
  return el.emit(
    'gog-context-menu',
    `${lines.map((line) => `\n${indent}  ${line}`).join('')}\n${indent}`,
  );
}

/** The lines that draw a `MenuItem[]`, and the items inside its items where there are such. */
function items(name: string, of: string, separator: boolean, nested: boolean): string[] {
  const button = (attributes: string): string[] => [
    `<button gogMenuItem type="button" ${attributes}>`,
    `  @if (${name}.icon) { <i [class]="${name}.icon"></i> }`,
    `  {{ ${name}.label }}`,
    '</button>',
  ];
  const deeper = (lines: string[]): string[] => lines.map((line) => `  ${line}`);
  const plain = button(
    `[disabled]="${name}.disabled" (click)="${name}.command?.({ originalEvent: $event, item: ${name} })"`,
  );
  const shown = `if (${name}.visible !== false) {`;
  const first = separator
    ? [`@if (${name}.separator) {`, '  <gog-divider />', `} @else ${shown}`]
    : [`@${shown}`];
  const body = nested
    ? [
        `@if (${name}.items) {`,
        ...deeper([
          ...button(`[disabled]="${name}.disabled" [gogMenuTrigger]="submenu"`),
          `<gog-menu #submenu [ariaLabel]="${name}.label ?? ''">`,
          ...deeper(items('child', `${name}.items`, separator, false)),
          '</gog-menu>',
        ]),
        '} @else {',
        ...deeper(plain),
        '}',
      ]
    : plain;
  return [
    `@for (${name} of ${of}; track $index) {`,
    ...deeper([...first, ...deeper(body), '}']),
    '}',
  ];
}
