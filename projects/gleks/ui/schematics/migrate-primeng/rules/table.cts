import type * as ng from '@angular/compiler';
import { write, type Attr } from '../attrs.cjs';
import type { El } from '../element.cjs';
import { common, size } from '../fields.cjs';
import { indentOf, stack } from './surfaces.cjs';

/** One column's cells, or a block around several. */
type Cell =
  | { kind: 'cell'; el: El }
  /** `open` is what is written in front of its columns: `@for (…) {` or `<ng-container *ngIf="…">`. */
  | { kind: 'group'; open: string; close: string; key: string; loop?: string; cells: Cell[] };

interface Pair {
  kind: 'pair';
  head: El | null;
  body: El;
  /** Its cell in the second header row, which holds what filters the column. */
  filter?: El;
}
interface PairGroup {
  kind: 'group';
  key: string;
  open: string;
  close: string;
  loop?: string;
  pairs: (Pair | PairGroup)[];
}

/** What the analysis found, before anything is changed. A string is why the table has to stay. */
interface Plan {
  row: El;
  pairs: (Pair | PairGroup)[];
  selects: 'single' | 'multiple' | null;
  expands: boolean;
  variables: { row: string; index?: string; expanded?: string };
}

const EDITING = ['pEditableColumn', 'pEditableRow', 'pInitEditableRow', 'pSaveEditableRow'];
const SLOTS = new Set([
  'header',
  'body',
  'caption',
  'emptymessage',
  'colgroup',
  'expandedrow',
  'rowexpansion',
  'groupheader',
]);

// --- Reading the table ----------------------------------------------------------

function plan(el: El): Plan | string {
  const { attrs, is, template } = el;
  const on = (name: string): boolean => attrs.has(name) && !is.isOff(attrs.get(name));
  if (attrs.has('editMode')) return 'it is edited in place: a cell template shows a field instead';
  if (on('virtualScroll')) return 'it is windowed: see virtualize';
  if (is.literal(attrs.get('rowGroupMode')) === 'rowspan') {
    return 'its groups span cells: see groupBy with groupDisplay="span"';
  }
  for (const child of el.elements()) {
    const slot = child.slotName();
    if (slot && !SLOTS.has(slot)) return `it has a "${slot}" template`;
  }
  const body = el.slot('body');
  if (!body) return 'it has no body template';
  const rows = rowsOf(body);
  if (typeof rows === 'string') return `its body ${rows}`;
  if (rows.length !== 1) return `a record takes ${rows.length} rows`;
  const [row] = rows;

  const header = el.slot('header');
  const heads = header ? rowsOf(header) : [];
  if (typeof heads === 'string') return `its header ${heads}`;
  // A row with nothing in it only made the header taller.
  while (heads.length > 1 && !template.significant(heads[heads.length - 1].node.children).length) {
    heads.pop();
  }
  if (heads.length > 2) return `its header is ${heads.length} rows`;

  const columns = attrs.get('columns');
  const loopOver = columns ? is.expression(columns) : null;
  const bodyCells = cells(row, body.variable('columns'), loopOver);
  if (!bodyCells) return 'its body row holds something besides cells';
  const headCells = heads.length ? cells(heads[0], header?.variable(), loopOver) : null;
  if (heads.length && !headCells) return 'its header row holds something besides cells';
  const pairs = pairUp(headCells, bodyCells);
  if (!pairs) return 'its header and body do not line up, cell for cell';
  const tall = (cell: El): boolean =>
    heads.length === 2 && String(is.literal(cell.attrs.get('rowspan'))) === '2';
  if (heads[1]) {
    const filters = cells(heads[1], header?.variable(), loopOver);
    if (!filters || !addFilters(pairs, filters, tall)) {
      return 'its second header row does not line up with the first';
    }
    if (allPairs(pairs).some((pair) => pair.filter && shows(pair.filter) && drawn(pair.body))) {
      return 'its second header row has something over a column the table draws itself';
    }
  }

  const all = [row, ...row.descendants(), ...heads.flatMap((head) => head.descendants())];
  for (const cell of all) {
    if (EDITING.some((name) => cell.attrs.has(name)) || cell.tag === 'p-celleditor') {
      return 'it is edited in place: a cell template shows a field instead';
    }
    if (cell.node.name !== 'td' && cell.node.name !== 'th') continue;
    for (const name of ['colspan', 'rowspan', 'attr.colspan', 'attr.rowspan']) {
      const span = cell.attrs.get(name);
      if (!span || (name === 'rowspan' && tall(cell))) continue;
      if (String(is.literal(span)) !== '1') return 'a cell spans several';
    }
  }
  const selector = /^p-table(checkbox|radiobutton)$/;
  if (
    all.some(
      (c) =>
        c.node.name === 'td' && !isSelector(c) && c.descendants().some((i) => selector.test(i.tag)),
    )
  ) {
    return 'a cell holds a checkbox and something else';
  }
  const variables = {
    row: body.variable() ?? 'row',
    index: body.variable('rowIndex') ?? body.variable('index'),
  };
  const expanded = body.variable('expanded');
  for (const name of [body.variable('editing'), body.variable('frozen')]) {
    if (name && all.some((cell) => mentions(cell, name))) return `its cells read "${name}"`;
  }
  const toggles = row.attrs.has('pRowToggler') || all.some((cell) => cell.attrs.has('pRowToggler'));
  if (expanded) {
    const outside = flat(bodyCells).some((c) => !isToggler(c, expanded) && reads(c, expanded));
    if (outside) return `a cell reads "${expanded}", and cells here do not know it`;
  }
  if (groupsOf(bodyCells).some((group) => mentionsRow(group.open, variables.row))) {
    return 'a cell is there for some records and not for others';
  }
  const bodies = flat(bodyCells);
  for (const cell of bodies) {
    for (const inside of cell.descendants()) {
      for (const ref of inside.attrs.refs()) {
        if (bodies.some((other) => other !== cell && reads(other, ref.name))) {
          return `one cell reads #${ref.name} from another`;
        }
      }
    }
  }
  for (const name of ['expandedrow', 'rowexpansion', 'groupheader', 'emptymessage']) {
    const slot = el.slot(name);
    if (slot && !singleCell(slot)) return `its "${name}" row is more than one cell`;
  }
  const tags = new Set(all.map((cell) => cell.tag));
  const mode = is.literal(attrs.get('selectionMode'));
  return {
    row,
    pairs,
    selects:
      tags.has('p-tablecheckbox') || mode === 'multiple'
        ? 'multiple'
        : tags.has('p-tableradiobutton') || mode === 'single'
          ? 'single'
          : null,
    expands: toggles || !!(el.slot('expandedrow') ?? el.slot('rowexpansion')),
    variables: { ...variables, expanded },
  };

  function shows(cell: El): boolean {
    return template.significant(cell.node.children).length > 0;
  }
  function drawn(cell: El): boolean {
    return isToggler(cell, body?.variable('expanded')) || isSelector(cell);
  }
  function mentions(cell: El, name: string): boolean {
    return cell.attrs.list.some((a) => a.kind !== 'static' && is.reads(a.value ?? '', name));
  }
  function reads(cell: El, name: string): boolean {
    const source = template.raw(cell.node);
    return new RegExp(`\\b${name}\\b`).test(source);
  }
}

/** The rows of a template, when it holds rows and nothing else that shows. */
function rowsOf(slot: El): El[] | string {
  const { template } = slot;
  const rows: El[] = [];
  for (const node of template.significant(slot.node.children)) {
    const el = template.isElement(node) ? template.el(node) : null;
    // An empty element beside the row was a hook for a style or a script, and has no place here.
    if (el && el.node.name !== 'tr' && !template.significant(el.node.children).length) continue;
    if (el?.node.name !== 'tr') return 'holds something besides a row';
    if (el.attrs.structural()) return 'has a row behind a condition';
    rows.push(el);
  }
  return rows;
}

/** The cells of a row in order, with the blocks around them; `null` when there is anything else. */
function cells(parent: El, columns: string | undefined, loopOver: string | null): Cell[] | null {
  const { template } = parent;
  const swap = (text: string): string =>
    columns && loopOver
      ? text.replace(new RegExp(`(\\bof\\s+)${columns}\\b`), (_, of: string) => of + loopOver)
      : text;
  const read = (nodes: readonly ng.Node[]): Cell[] | null => {
    const out: Cell[] = [];
    for (const node of template.significant(nodes)) {
      if (template.isBlock(node) && (node.name === 'for' || node.name === 'if')) {
        const inside = read(node.children);
        const head = swap(node.parameters.map((p) => p.expression.trim()).join('; '));
        if (!inside) return null;
        const loop = node.name === 'for' ? /^\s*(\S+)\s+of\b/.exec(head)?.[1] : undefined;
        const key = `${node.name} ${head.split(';')[0].replace(/\s+/g, ' ')}`;
        out.push({
          kind: 'group',
          open: `@${node.name} (${head}) {`,
          close: '}',
          key,
          loop,
          cells: inside,
        });
      } else if (template.isElement(node)) {
        const el = template.el(node);
        const structural = el.attrs.structural();
        const isCell = node.name === 'td' || node.name === 'th';
        if (!isCell && node.name !== 'ng-container') return null;
        const inside = isCell ? [{ kind: 'cell' as const, el }] : read(node.children);
        if (!inside) return null;
        if (!structural) {
          out.push(...inside);
          continue;
        }
        const value = swap(structural.value ?? '');
        out.push({
          kind: 'group',
          open: `<ng-container ${write({ ...structural, value })}>`,
          close: '</ng-container>',
          key: `*${structural.name} ${value.split(';')[0].replace(/\s+/g, ' ')}`,
          loop: structural.name === 'ngFor' ? /^\s*let\s+(\S+)\s+of\b/.exec(value)?.[1] : undefined,
          cells: inside,
        });
      } else return null;
    }
    return out;
  };
  return read(parent.node.children);
}

const flat = (list: Cell[]): El[] =>
  list.flatMap((c) => (c.kind === 'cell' ? [c.el] : flat(c.cells)));

const groupsOf = (list: Cell[]): Extract<Cell, { kind: 'group' }>[] =>
  list.flatMap((c) => (c.kind === 'group' ? [c, ...groupsOf(c.cells)] : []));

const mentionsRow = (text: string, row: string): boolean =>
  new RegExp(`(?<![\\w.$'"-])${row}(?![\\w$'"-])`).test(text);

function pairUp(heads: Cell[] | null, bodies: Cell[]): (Pair | PairGroup)[] | null {
  if (heads && heads.length !== bodies.length) return null;
  const out: (Pair | PairGroup)[] = [];
  for (const [i, body] of bodies.entries()) {
    const head = heads?.[i];
    if (body.kind === 'cell') {
      if (head && head.kind !== 'cell') return null;
      out.push({ kind: 'pair', head: head?.el ?? null, body: body.el });
      continue;
    }
    if (head && (head.kind !== 'group' || head.key !== body.key)) return null;
    const pairs = pairUp(head ? head.cells : null, body.cells);
    if (!pairs) return null;
    const { open, close, key, loop } = body;
    out.push({ kind: 'group', open, close, key, loop, pairs });
  }
  return out;
}

const allPairs = (list: (Pair | PairGroup)[]): Pair[] =>
  list.flatMap((pair) => (pair.kind === 'pair' ? [pair] : allPairs(pair.pairs)));

/** Gives each column its cell of the second header row; `false` when the two rows differ. */
function addFilters(
  pairs: (Pair | PairGroup)[],
  filters: Cell[],
  tall: (cell: El) => boolean,
): boolean {
  const rest = [...filters];
  for (const pair of pairs) {
    // A title two rows high has no cell under it.
    if (pair.kind === 'pair' && pair.head && tall(pair.head)) continue;
    const cell = rest.shift();
    if (!cell) return false;
    if (pair.kind === 'pair') {
      if (cell.kind !== 'cell') return false;
      pair.filter = cell.el;
    } else if (
      cell.kind !== 'group' ||
      cell.key !== pair.key ||
      !addFilters(pair.pairs, cell.cells, tall)
    ) {
      return false;
    }
  }
  return !rest.length;
}

/** The one cell of a slot that is a message across the table, or the slot itself when it has no row. */
function singleCell(slot: El): El | null {
  const { template } = slot;
  const [row, ...rest] = template.significant(slot.node.children);
  if (!row || rest.length || !template.isElement(row) || row.name !== 'tr') return null;
  const [cell, ...others] = template.significant(row.children);
  return cell && !others.length && template.isElement(cell) ? template.el(cell) : null;
}

/** A cell that only opens the row: the table draws that button itself. */
function isToggler(cell: El, expanded?: string): boolean {
  const inside = [cell, ...cell.descendants()];
  const marked = inside.some(
    (el) =>
      el.attrs.has('pRowToggler') ||
      el.attrs.list.some(
        (a) => a.kind === 'input' && !!expanded && el.is.reads(a.value ?? '', expanded),
      ),
  );
  if (!marked) return false;
  return (
    !cell.template.hasText(cell.node.children) &&
    cell.descendants().every((el) => TOGGLER.test(el.node.name) && !el.attrs.has('label'))
  );
}

/** What a cell that only opens its row is made of. */
const TOGGLER = /^(p-button|button|a|i|span|div|ng-container)$/;

const isSelector = (cell: El): boolean =>
  !cell.template.hasText(cell.node.children) &&
  cell.descendants().some((el) => el.tag === 'p-tablecheckbox' || el.tag === 'p-tableradiobutton');

// --- Writing the columns ---------------------------------------------------------

/** A line break of ours, indented once the table's own indent is known; the app's stay as they are. */
const BREAK = '\u0000';

/** Utility classes that only aligned the text. */
const ALIGN: Readonly<Record<string, 'center' | 'end' | 'start'>> = {
  'text-center': 'center',
  'text-end': 'end',
  'text-right': 'end',
  'text-start': 'start',
  'text-left': 'start',
};

/** PrimeNG's words for how a filter matches, and the ones here. */
const MODES: Readonly<Record<string, string>> = {
  contains: 'contains',
  startsWith: 'startsWith',
  equals: 'equals',
  in: 'equals',
};
/** What a `p-columnFilter` for text does unless told. */
const modeOf = (mode: unknown): string => (typeof mode === 'string' ? mode : 'startsWith');
/** Attributes of a filter field that it does not need once the table draws it. */
const PLAIN = /^(type|class|style|value|pInputText|pSize|autocomplete)$/;

class Columns {
  private readonly fields = new Set<string>();
  private count = 0;
  /** The edge the column before was held at. */
  private held: 'start' | 'end' | null | undefined;
  private moved = false;

  constructor(
    private readonly table: El,
    private readonly plan: Plan,
    private readonly resizable: boolean,
  ) {}

  write(pairs: (Pair | PairGroup)[], loop?: string, block?: string): string[] {
    return pairs.flatMap((pair) => {
      if (pair.kind === 'group') {
        const inside = this.write(pair.pairs, pair.loop ?? loop, pair.loop ? pair.open[0] : block);
        return inside.length
          ? [
              [
                pair.open,
                ...inside.map((c) => `  ${c.split(BREAK).join(`${BREAK}  `)}`),
                pair.close,
              ].join(BREAK),
            ]
          : [];
      }
      this.count++;
      if (isToggler(pair.body, this.plan.variables.expanded) || isSelector(pair.body)) return [];
      return [this.column(pair, loop, block)];
    });
  }

  /** `pFrozenColumn` with its two inputs. The heading and the cell each have them, for one column. */
  private frozen(
    cells: (El | null | undefined)[],
    add: (kind: Attr['kind'], name: string, value?: string | null) => void,
  ): void {
    const { is } = this.table;
    const [first] = cells.flatMap((cell) => {
      const [own, align, on] = ['pFrozenColumn', 'alignFrozen', 'frozen'].map((name) =>
        cell?.attrs.take(name),
      );
      return own ? [{ align, on }] : [];
    });
    const on = first?.on;
    const known = on ? is.literal(on) : true;
    if (!first || known === false || known === 'false') return this.follows(null);

    const side = first.align ? is.literal(first.align) : 'left';
    const edge = side === 'right' ? 'end' : 'start';
    const asked =
      side === undefined ? `(${first.align?.value}) === 'right' ? 'end' : 'start'` : `'${edge}'`;
    if (known === undefined) {
      const value = on?.value ?? '';
      add('input', 'frozen', asked === "'start'" ? value : `(${value}) ? ${asked} : false`);
    } else if (side === undefined) add('input', 'frozen', asked);
    else add('static', 'frozen', edge === 'end' ? edge : null);
    this.follows(edge);
  }

  /** PrimeNG leaves a frozen column where it is written; here it is drawn at its edge. */
  private follows(edge: 'start' | 'end' | null): void {
    const { held } = this;
    this.held = edge;
    if (this.moved || held === undefined) return;
    if ((edge === 'start' && held !== 'start') || (edge !== 'end' && held === 'end')) {
      this.moved = true;
      this.table.todo('a frozen column is drawn at the edge of the table: check the order');
    }
  }

  private column(
    { head, body, filter }: Pair,
    loop: string | undefined,
    block: string | undefined,
  ): string {
    const { table, plan } = this;
    const { is, template } = table;
    const { row, index } = plan.variables;
    const column: Attr[] = [];
    const add = (kind: Attr['kind'], name: string, value: string | null = null): void => {
      column.push({ kind, name, value, space: ' ' });
    };

    // Which value it shows.
    const text = body.text(true) ?? '';
    const shown = /^\{\{((?:(?!\{\{|\}\})[\s\S])+)\}\}$/.exec(text)?.[1].trim();
    const sort = head?.attrs.take('pSortableColumn');
    const sortKey = sort && (sort.value ?? '').trim() ? sort : undefined;
    const path = shown ? is.pathOf(shown, row) : null;
    const key = shown ? is.indexOf(shown, row) : null;
    let bare = false;
    if (sortKey) {
      const literal = is.literal(sortKey);
      if (literal !== undefined) add('static', 'field', String(literal));
      else add('input', 'field', sortKey.value);
      bare =
        literal !== undefined
          ? path === String(literal)
          : shown === `${row}[${sortKey.value?.trim()}]`;
    } else if (path && !this.fields.has(path)) {
      add('static', 'field', path);
      bare = true;
    } else if (loop && key) {
      add('input', 'field', key);
      bare = shown === `${row}[${key}]`;
    } else if (loop) {
      // A column needs a name of its own, whatever it is called.
      const named = new RegExp(`\\b${loop}\\.field\\b`).test(template.raw(table.node));
      if (named || block !== '@') add('input', 'field', `${loop}.field`);
      else add('input', 'field', "'column-' + $index");
      if (!named && block !== '@')
        table.todo(`a column in a loop was given [field]="${loop}.field": check that it has one`);
    } else {
      const first = this.firstPath(body, row);
      add('static', 'field', first && !this.fields.has(first) ? first : `column-${this.count}`);
    }
    const [field] = column;
    if (field.kind === 'static') this.fields.add(field.value ?? '');

    let headText: string | null = '';
    let headInner = '';
    if (head) {
      template.applyDirectives(head);
      for (const inside of head.descendants()) {
        if (inside.tag === 'p-sorticon') inside.omit();
        else if (inside.tag === 'p-columnfilter') {
          inside.omit();
          table.todo('a p-columnFilter went: showColumnFilters gives each column a field');
        }
      }
      headText = head.text();
      if (headText) add('static', 'header', headText);
      const off = head.attrs.take('pSortableColumnDisabled');
      if (off && is.literal(off) === undefined) add('input', 'sortable', `!(${off.value})`);
      else if (sort) add('static', 'sortable');
      const own = ['pResizableColumn', 'pResizableColumnDisabled'].map((name) =>
        head.attrs.take(name),
      );
      if (this.resizable && (!own[0] || is.isOn(own[1]))) add('input', 'resizable', 'false');
      for (const name of [
        'pReorderableColumn',
        'pReorderableColumnDisabled',
        'scope',
        'role',
        'id',
        'rowspan',
        'attr.rowspan',
      ]) {
        head.attrs.take(name);
      }
      this.widths(head, add);
    }
    this.frozen([head, body], add);
    template.applyDirectives(body);
    this.dropPadding(body);
    for (const name of ['pRowToggler', 'role', 'data-label']) {
      body.attrs.take(name);
    }
    for (const inside of body.descendants()) inside.attrs.take('pRowToggler');

    const align = this.align(body) ?? (head && this.align(head));
    if (align && align !== 'start') add('static', 'align', align);
    if (head) this.align(head);
    const classes = body.attrs.classes();
    if (classes.length && body.attrs.list.length === 1) {
      add('static', 'cellClass', classes.join(' '));
      body.attrs.list.length = 0;
    }

    const slots: string[] = [];
    if (head) {
      // A class on the heading was its own look; anything that does something stays with it.
      const look = head.attrs.list.filter((a) => a.name === 'class' || a.name === 'style');
      for (const attr of look) {
        head.attrs.remove(attr);
        template.report.look('th class');
      }
      if (headText === null || head.attrs.list.length) {
        headInner = head.inner().trim();
        if (head.attrs.list.length) headInner = `<span${head.attrs}>${headInner}</span>`;
        table.use('table', 'GogColumnHeaderDirective');
        slots.push(`<ng-template gogColumnHeader>${headInner}</ng-template>`);
      }
    }
    if (filter && template.significant(filter.node.children).length) {
      const match = this.ownFilter(filter, field);
      if (match.mode) add('static', 'filterMatch', match.mode);
      if (match.plain) {
        template.report.look('filter field');
      } else {
        template.applyDirectives(filter);
        for (const name of ['class', 'style', 'scope']) {
          if (filter.attrs.take(name) && name !== 'scope') template.report.look('th class');
        }
        const inner = filter.inner().trim();
        const kept = filter.attrs.list.length ? `<div${filter.attrs}>${inner}</div>` : inner;
        table.use('table', 'GogColumnFilterDirective');
        slots.push(`<ng-template gogColumnFilter>${kept}</ng-template>`);
      }
    } else if (allPairs(plan.pairs).some((pair) => pair.filter)) {
      add('input', 'filterMatch', 'null');
    }
    if (!bare || body.attrs.list.length) {
      const inner = body.inner();
      const wrapped = body.attrs.list.length ? `<div${body.attrs}>${inner}</div>` : inner;
      table.use('table', 'GogColumnBodyDirective');
      const value = table.attrs.get('value');
      const typed =
        value?.kind === 'input' ? ` ${write({ ...value, name: 'gogColumnBodyTypeOf' })}` : '';
      const i = index && new RegExp(`\\b${index}\\b`).test(wrapped) ? ` let-${index}="index"` : '';
      slots.push(`<ng-template gogColumnBody${typed} let-${row}${i}>${wrapped}</ng-template>`);
    }
    table.use('table', 'GogColumn');
    const open = `<gog-column${column.map((a) => ` ${write(a)}`).join('')}`;
    return slots.length
      ? `${open}>${slots.map((slot) => `${BREAK}  ${slot}`).join('')}${BREAK}</gog-column>`
      : `${open} />`;
  }

  /**
   * A field that filters through the table, `t.filter(value, 'name', 'contains')`. `plain` when it is
   * what the table draws there by itself, and `mode` when the column has to say how it matches.
   */
  private ownFilter(cell: El, field: Attr): { plain: boolean; mode?: string } {
    const { table } = this;
    const { is } = table;
    const inside = cell.descendants();
    const own = field.kind === 'static' ? field.value : null;
    const said = (mode: string, name: string): string | undefined => {
      const now = MODES[mode];
      if (!now)
        table.todo(`a field filtered with '${mode}': give the column a filterMatch function`);
      else if (now !== 'contains' && name === own) return now;
      else if (now !== 'contains') {
        table.todo(`"${name}" was filtered with '${mode}', and no column has it for its field`);
      }
      return undefined;
    };

    const column = inside.find((el) => el.tag === 'p-columnfilter');
    if (column) {
      const type = is.literal(column.attrs.get('type')) ?? 'text';
      const name = String(is.literal(column.attrs.get('field')) ?? own);
      if (inside.length === 1 && type === 'text' && name === own) {
        return { plain: true, mode: said(modeOf(is.literal(column.attrs.get('matchMode'))), name) };
      }
      column.omit();
      table.todo('a p-columnFilter went: put a control in <ng-template gogColumnFilter>');
    }

    let mode: string | undefined;
    let plain = false;
    for (const { name: ref } of table.attrs.refs()) {
      const call = new RegExp(
        `\\b${ref}[?!]?\\.filter\\([^;]*?,\\s*(['"])([\\w.]+)\\1\\s*,\\s*(['"])(\\w+)\\3\\s*\\)`,
        'g',
      );
      const held = new RegExp(
        `\\b${ref}[?!]?\\.filter(?:Service|s)(?:\\?\\.)?(\\[[^\\]]+\\])(?:\\?\\.|!?\\.)value\\b`,
        'g',
      );
      for (const el of inside) {
        for (const attr of el.attrs.list) {
          const text = attr.value ?? '';
          const calls = attr.kind === 'output' ? [...text.matchAll(call)] : [];
          for (const [, , name, , how] of calls) mode = said(how, name) ?? mode;
          plain ||=
            inside.length === 1 &&
            el.node.name === 'input' &&
            calls.length === 1 &&
            calls[0][0] === text.trim() &&
            calls[0][2] === own &&
            !!MODES[calls[0][4]] &&
            el.attrs.list.every((a) => a === attr || PLAIN.test(a.name));
          if (attr.kind !== 'input') continue;
          const none = el.node.name === 'input' ? "''" : 'null';
          attr.value = text.replace(held, `$any(${ref}.columnFilters()$1 ?? ${none})`);
        }
      }
    }
    return { plain: plain && !cell.template.hasText(cell.node.children), mode };
  }

  private firstPath(body: El, row: string): string | null {
    const { is } = this.table;
    const source = body.template.raw(body.node);
    const spoken = [...source.matchAll(/\{\{([\s\S]*?)\}\}/g)].map((m) => m[1]);
    const bound = body
      .descendants()
      .flatMap((el) => el.attrs.list.filter((a) => a.kind === 'input').map((a) => a.value ?? ''));
    for (const expression of [...spoken, ...bound]) {
      const path = is.firstPath(expression, row);
      if (path) return path;
    }
    return null;
  }

  private align(cell: El): 'center' | 'end' | 'start' | null {
    const { attrs } = cell;
    const classes = attrs.classes();
    const found = classes.find((name) => ALIGN[name]);
    let align = found ? ALIGN[found] : null;
    if (found) attrs.setClasses(classes.filter((name) => name !== found));
    const style = attrs.list.find((a) => a.kind === 'static' && a.name === 'style');
    const said = /text-align:\s*(\w+);?\s*/.exec(style?.value ?? '');
    if (style && said) {
      align ??= ALIGN[`text-${said[1]}`] ?? null;
      style.value = (style.value ?? '').replace(said[0], '').trim();
      if (!style.value) attrs.remove(style);
    }
    return align;
  }

  /** Padding on a cell is the table's: its size and its tokens set it. */
  private dropPadding(body: El): void {
    const style = body.attrs.list.find((a) => a.kind === 'static' && a.name === 'style');
    if (!style) return;
    const parts = (style.value ?? '').split(';').filter((part) => part.trim());
    const rest = parts.filter((part) => !/^\s*padding/.test(part));
    if (rest.length < parts.length) body.template.report.look('td padding');
    style.value = rest.join(';').trim();
    if (!rest.length) body.attrs.remove(style);
  }

  private widths(head: El, add: (kind: Attr['kind'], name: string, value: string) => void): void {
    for (const name of ['width', 'minWidth', 'min-width', 'maxWidth', 'max-width']) {
      const bound = head.attrs.take(`style.${name}`);
      const to = name.replace('-w', 'W');
      const literal = head.is.literal(bound);
      if (typeof literal === 'string') add('static', to, literal);
      else if (bound) add('input', to, bound.value ?? '');
    }
    const style = head.attrs.get('style');
    if (!style) return;
    const names: Record<string, string> = {
      width: 'width',
      'min-width': 'minWidth',
      minWidth: 'minWidth',
      'max-width': 'maxWidth',
      maxWidth: 'maxWidth',
    };
    if (style.kind === 'static') {
      const rest: string[] = [];
      for (const part of (style.value ?? '').split(';')) {
        const [name, value] = part.split(/:(.*)/).map((s) => s.trim());
        if (names[name]) add('static', names[name], value.replace(/\s*!important$/, ''));
        else if (name) rest.push(part.trim());
      }
      style.value = rest.join('; ');
      if (!rest.length) head.attrs.remove(style);
      return;
    }
    const object = head.is.object(style.value ?? '');
    head.attrs.remove(style);
    for (const [name, value] of object ?? []) if (names[name]) add('input', names[name], value);
    if (!object)
      this.table.todo(`a heading was sized by [style]="${style.value}": width is an input`);
  }
}

// --- The table itself --------------------------------------------------------------

/** A `|` that is neither `||` nor inside a string. */
const hasPipe = (expression: string): boolean =>
  /(^|[^|])\|([^|]|$)/.test(expression.replace(/'[^']*'|"[^"]*"/g, ''));

/** Classes, styles and handlers on the `<tr>`, which are functions of the row here. */
function rowInputs(table: El, { row, variables }: Plan): void {
  const { is, attrs } = table;
  const { row: name, index, expanded } = variables;
  const list = [...row.attrs.list];
  const args = (body: string): string =>
    `(${index && is.reads(body, index) ? `${name}, ${index}` : name})`;

  const classes: string[] = [];
  const styles: string[] = [];
  let whole: string | null = null;
  for (const attr of list) {
    const value = (attr.value ?? '').trim();
    const look = /^(class|style|ngClass|ngStyle)\b/.test(attr.name) && attr.kind === 'input';
    if (look && expanded && is.reads(value, expanded)) {
      table.todo(`the row had ${write(attr)}: an open row has a look of its own here`);
    } else if (look && hasPipe(value)) {
      table.todo(
        `the row had ${write(attr)}: rowClass and rowStyle are functions, and a pipe cannot go in one`,
      );
    } else if (/^(style|ngStyle)$/.test(attr.name) && look && !value.includes('{')) {
      table.todo(`the row had ${write(attr)}: rowStyle gives an object`);
    } else if (attr.kind === 'static' && attr.name === 'class') {
      if (value) classes.push(`'${value}'`);
    } else if (attr.name.startsWith('class.'))
      classes.push(`(${value} ? '${attr.name.slice(6)}' : '')`);
    else if (attr.name === 'class' || attr.name === 'ngClass') {
      const object = is.object(value);
      if (object) for (const [key, when] of object) classes.push(`(${when} ? '${key}' : '')`);
      else classes.push(`(${value})`);
    } else if (attr.name.startsWith('style.')) {
      const [property, unit] = attr.name.slice(6).split('.');
      styles.push(`'${property}': ${unit ? `(${value}) + '${unit}'` : value}`);
    } else if (attr.name === 'ngStyle' || (attr.name === 'style' && attr.kind === 'input'))
      whole = value;
    else if (attr.name === 'style') {
      for (const part of value.split(';').filter((p) => p.includes(':'))) {
        const [property, set] = part.split(/:(.*)/).map((s) => s.trim());
        styles.push(`'${property}': '${set.replaceAll("'", '"')}'`);
      }
    } else if (attr.kind === 'output' && attr.name === 'click') {
      let statement = is.rename(value, '$event', '$event.originalEvent');
      statement = is.rename(statement, name, '$event.row');
      if (index) statement = is.rename(statement, index, '$event.index');
      attrs.on('gogRowClick', statement);
      attrs.set('interactiveRows');
    } else if (attr.name === 'pSelectableRow') attrs.set('selectOnRowClick');
    else if (attr.name === 'pRowToggler') {
      table.check('a press anywhere on the row opened it: its button does now');
    } else if (attr.name === 'pContextMenuRow') {
      if (!attrs.has('gogContextMenu')) {
        table.todo(
          'the row had a context menu: [gogContextMenu] with [gogContextMenuResolve]="table.rowOf"',
        );
      }
    } else if (!/^(pSelectableRow|pReorderable|pContextMenu|data-|role|id)/.test(attr.name)) {
      table.todo(`the row had ${write(attr)}`);
    }
  }
  if (classes.length)
    attrs.bind('rowClass', `${args(classes.join(' + '))} => ${classes.join(" + ' ' + ")}`);
  if (whole && styles.length)
    table.todo('the row had both [ngStyle] and [style.x]: rowStyle is one function');
  else if (whole) attrs.bind('rowStyle', `${args(whole)} => (${whole})`);
  else if (styles.length)
    attrs.bind('rowStyle', `${args(styles.join())} => ({ ${styles.join(', ')} })`);
  if (classes.length)
    table.check('rowClass: a class from the component stylesheet no longer reaches the row');
}

function tableInputs(el: El, { selects }: Plan): void {
  const { attrs, is } = el;
  common(el);
  size(el);
  // PrimeNG's table has no row numbers.
  attrs.bind('showRowNumbers', 'false');
  attrs.rename('stripedRows', 'striped');
  attrs.rename('showGridlines', 'showColumnBorders');
  attrs.rename('resizableColumns', 'resizable');
  attrs.rename('reorderableColumns', 'reorderable');
  attrs.rename('groupRowsBy', 'groupBy');
  attrs.rename('rowExpandMode', 'expandMode');
  const resize = attrs.take('columnResizeMode');
  if (attrs.has('resizable') && is.literal(resize) !== 'expand') attrs.set('resizeMode', 'fit');
  const resized = attrs.takeEvent('onColResize');
  if (resized) {
    // Both come once, at the end of a drag. The old event had the heading's element and the distance.
    if (is.reads(resized.value ?? '', '$event')) {
      el.todo(
        `(onColResize)="${resized.value}": (columnWidthsChange) has every width in px by field, and [columnWidths] puts them back`,
      );
    } else {
      attrs.on('columnWidthsChange', resized.value ?? '');
      el.check('(columnWidthsChange) has the widths in $event: no need to read them off the page');
    }
  }

  const pages = attrs.take('paginator');
  const rows = attrs.take('rows');
  if (pages && !is.isOff(pages)) {
    if (rows) attrs.put(rows.kind === 'static' ? 'input' : rows.kind, 'pageSize', rows.value);
    else attrs.bind('pageSize', '10');
    if (is.literal(pages) === undefined)
      el.todo(`[paginator]="${pages.value}": [pageSize]="0" turns pages off`);
    if (attrs.rename('rowsPerPageOptions', 'pageSizeOptions')) attrs.set('showPageSizeSelect');
    const report = attrs.take('showCurrentPageReport');
    if (report && !is.isOff(report)) attrs.set('showTotal');
  } else for (const name of ['rowsPerPageOptions', 'showCurrentPageReport']) attrs.take(name);

  const height = attrs.take('scrollHeight');
  const scrolls = attrs.take('scrollable');
  if (height && !is.isOff(scrolls)) {
    if (is.literal(height) === 'flex') {
      el.todo('scrollHeight="flex" filled its parent: give maxHeight a length');
    } else attrs.put(height.kind, 'maxHeight', height.value);
    attrs.set('stickyHeader');
  }

  const mode = attrs.take('selectionMode');
  if (selects) {
    attrs.set('selectionMode', selects);
    if (mode && is.literal(mode) === undefined) el.check('its selectionMode was an expression');
    if (selects === 'single' && attrs.has('selection')) {
      el.todo('selection is always a list of rows here, with one row in single mode');
    }
  }
  const field = attrs.take('sortField');
  const order = attrs.take('sortOrder');
  if (field) {
    const direction = order
      ? is.literal(order) === undefined
        ? `${order.value} === -1 ? 'desc' : 'asc'`
        : `'${Number(is.literal(order)) === -1 ? 'desc' : 'asc'}'`
      : "'asc'";
    attrs.bind('sort', `{ field: ${is.expression(field)}, direction: ${direction} }`);
  }
  // The columns are searched anyway; these may name a field that has none.
  const searched = attrs.rename('globalFilterFields', 'filterFields');
  if (searched && !attrs.refs().length) {
    el.todo('filterGlobal() is [filter] here: bind the search text');
  }
  if (attrs.take('customSort') || attrs.event('sortFunction')) {
    const sorter = attrs.takeEvent('sortFunction');
    const by = sorter ? `it sorted by (sortFunction)="${sorter.value}"` : 'it had customSort';
    el.todo(`${by}: give a column a comparator, or use lazy with (gogSortChange)`);
  }
  if (attrs.take('expandedRowKeys') || attrs.event('onRowExpand')) {
    el.todo('open rows are a list of rows: [(expandedRows)]');
  }
  const lazy = attrs.takeEvent('onLazyLoad');
  if (lazy) {
    el.todo(
      `(onLazyLoad)="${lazy.value}": (gogSortChange), (gogPageChange) and (pageSizeChange) tell the same`,
    );
  }
  if (attrs.take('contextMenu')) attrs.take('contextMenuSelection');
  attrs.take('rowTrackBy');
  el.dropLooks(
    'tableStyle',
    'tableStyleClass',
    'rowHover',
    'responsiveLayout',
    'breakpoint',
    'showLoader',
    'loadingIcon',
    'alwaysShowPaginator',
    'paginatorPosition',
    'paginatorStyleClass',
    'paginatorDropdownAppendTo',
    'paginatorDropdownScrollHeight',
    'currentPageReportTemplate',
    'showFirstLastIcon',
    'showJumpToPageDropdown',
    'showJumpToPageInput',
    'showPageLinks',
    'pageLinks',
    'sortMode',
    'defaultSortOrder',
    'metaKeySelection',
    'lazyLoadOnInit',
    'csvSeparator',
    'exportFilename',
    'compareSelectionBy',
    'selectionPageOnly',
  );
  for (const name of ['columns', 'first', 'rowGroupMode', 'contextMenuSelectionMode'])
    attrs.take(name);
  el.dropFeatures(
    'onColReorder',
    'onRowReorder',
    'onRowSelect',
    'onRowUnselect',
    'onRowExpand',
    'onRowCollapse',
    'onPage',
    'onSort',
    'onFilter',
    'onContextMenuSelect',
    'contextMenuSelectionChange',
    'contextMenuSelection',
    'onHeaderCheckboxToggle',
    'multiSortMeta',
    'filters',
    'filterDelay',
    'stateKey',
    'stateStorage',
    'firstChange',
    'rowsChange',
  );
}

/** Whether the rule below takes this table. */
export const isColumns = (el: El): boolean => typeof plan(el) !== 'string';

/** `<p-table>` with `#header` and `#body` → `<gog-table>` with a `<gog-column>` for each cell. */
export function table(el: El): string | null {
  const found = plan(el);
  if (typeof found === 'string') {
    return el.stuck(
      `${found}. Columns cannot say that: convert it by hand, or use <table gogTable>`,
    );
  }
  const { attrs, template } = el;
  const { variables } = found;
  const header = el.takeSlot('header');
  el.takeSlot('body');
  el.takeSlot('colgroup');
  const caption = el.takeSlot('caption');
  const empty = el.takeSlot('emptymessage');
  const detail = el.takeSlot('expandedrow', 'rowexpansion');
  const group = el.takeSlot('groupheader');
  const structural = caption ? attrs.remove(attrs.structural()) : undefined;

  tableInputs(el, found);
  rowInputs(el, found);
  if (attrs.has('gogContextMenu')) {
    attrs.bind('gogContextMenuResolve', `${el.refName('table')}.rowOf`);
  }
  if (!header) attrs.bind('showHeader', 'false');
  if (
    found.selects &&
    !found.row.descendants().some((cell) => /p-table(checkbox|radiobutton)/.test(cell.tag))
  ) {
    attrs.bind('showSelectionColumn', 'false');
  }
  const value = attrs.get('value');
  const typed = (name: string): string =>
    value?.kind === 'input' ? ` ${write({ ...value, name })}` : '';

  const columns = new Columns(el, found, attrs.has('resizable')).write(found.pairs);
  if (allPairs(found.pairs).some(({ filter }) => filter)) {
    attrs.set('showColumnFilters');
    el.check('a field that filters a column needs a name of its own: label or ariaLabel');
  }
  const slots: string[] = [];
  if (empty) {
    const cell = singleCell(empty);
    const text = cell?.text();
    if (text) attrs.set('emptyMessage', text);
    else if (cell) {
      el.use('table', 'GogTableEmptyDirective');
      slots.push(`<ng-template gogTableEmpty>${cell.inner()}</ng-template>`);
    }
  }
  if (detail) {
    el.use('table', 'GogRowDetailDirective');
    const name = detail.variable() ?? variables.row;
    slots.push(
      `<ng-template gogRowDetail${typed('gogRowDetailTypeOf')} let-${name}>${singleCell(detail)?.inner()}</ng-template>`,
    );
  }
  if (group) {
    el.use('table', 'GogRowGroupDirective');
    const name = group.variable() ?? variables.row;
    slots.push(
      `<ng-template gogRowGroup${typed('gogRowGroupTypeOf')} let-rows="rows">@let ${name} = rows[0];${singleCell(group)?.inner()}</ng-template>`,
    );
  }
  const indexed = variables.index && columns.some((c) => c.includes(`let-${variables.index}=`));
  if (indexed && attrs.has('pageSize')) {
    el.check(`"${variables.index}" counts from the top of the page here, not of the whole list`);
  }
  el.use('table', 'GogTableComponent');
  const rest = el.inner().trim() ? el.inner() : '';
  const out = el.emit(
    'gog-table',
    stack(el, ...columns.map((c) => c.replaceAll(BREAK, `\n${indentOf(el)}  `)), ...slots, rest),
  );
  if (!caption) return out;
  const both = `${caption.inner().trim()}\n${out}`;
  return structural ? `<ng-container ${write(structural)}>\n${both}\n</ng-container>` : both;
}
