import type * as typescript from 'typescript';
import type { Ts } from './parsers.cjs';

/** One read, call or write of a member on a component the app holds. */
interface Use {
  /** The component, with the `.` or `?.` after it: `this.pager?.`. */
  on: string;
  maybe: boolean;
  /** `null` when it was not called. */
  args: string[] | null;
  /** What was assigned to it, if anything was. */
  value: string | null;
}

/** A component of this library, and how the members of PrimeNG's are called on it. */
export interface Kin {
  component: string;
  entry: string;
  /** Its type parameters, where they have no defaults. */
  generics?: string;
  /** PrimeNG's was a directive on an `<input>`, so the class held an `ElementRef`. */
  native?: boolean;
  members: Readonly<Record<string, (use: Use) => string | null>>;
}

const called =
  (name: string) =>
  ({ on, args }: Use): string | null =>
    args ? `${on}${name}()` : null;

const read =
  (text: string) =>
  ({ on, args, value }: Use): string | null =>
    args || value !== null ? null : `${on}${text}`;

/** A property that is a writable signal here. */
const model =
  (name: string) =>
  ({ on, args, value }: Use): string | null =>
    args ? null : value === null ? `${on}${name}()` : `${on}${name}.set(${value})`;

const plusOne = (text: string): string =>
  /^\d+$/.test(text.trim()) ? String(Number(text) + 1) : `(${text}) + 1`;

const page = ({ on, maybe, args }: Use): string | null =>
  args ? (maybe ? `((${on}page() ?? 1) - 1)` : `(${on}page() - 1)`) : null;

/** The event stands for its own `currentTarget`, which has no type an element could take. */
const from = ([event, target]: string[]): string =>
  !target || /\.(currentTarget|target)$/.test(target) ? event : target;

const dropdown: Kin['members'] = {
  show: called('openPanel'),
  hide: called('closePanel'),
  overlayVisible: read('isOpen()'),
};

const field: Kin['members'] = {
  value: model('value'),
  focus: ({ on, args }) => (args ? `${on}focus(${args.join(', ')})` : null),
};

/** By tag. */
export const KIN: Readonly<Record<string, Kin>> = {
  'gog-popover': {
    component: 'GogPopoverComponent',
    entry: 'popover',
    members: {
      toggle: ({ on, args }) => (args?.length ? `${on}toggle(${from(args)})` : null),
      show: ({ on, args }) => (args?.length ? `${on}open(${from(args)})` : null),
      hide: called('close'),
      overlayVisible: read('isOpen()'),
    },
  },
  'gog-context-menu': {
    component: 'GogContextMenuComponent',
    entry: 'context-menu',
    members: {
      show: ({ on, args }) => (args?.length ? `${on}open(${args[0]})` : null),
      toggle: ({ on, args }) => (args?.length ? `${on}open(${args[0]})` : null),
      hide: called('close'),
      visible: read('isOpen()'),
    },
  },
  'gog-paginator': {
    component: 'GogPaginatorComponent',
    entry: 'paginator',
    members: {
      changePage: ({ on, args }) => (args?.length ? `${on}goTo(${plusOne(args[0])})` : null),
      changePageToFirst: ({ on, args }) => (args ? `${on}goTo(1)` : null),
      currentPage: page,
      getPage: page,
      rows: model('pageSize'),
      totalRecords: read('totalRecords()'),
      empty: ({ on, args }) => (args ? `!${on}totalRecords()` : null),
      first: ({ on, value }) => (value?.trim() === '0' ? `${on}page.set(1)` : null),
    },
  },
  'gog-table': {
    component: 'GogTableComponent',
    entry: 'table',
    generics: '<any>',
    members: {
      filterGlobal: ({ on, args }) => (args?.length ? `${on}filter.set(${args[0]})` : null),
      // Its third argument, how to match, is the column's `filterMatch`: the table's rule reads it.
      filter: ({ on, args }) =>
        args && args.length > 1 ? `${on}setColumnFilter(${args[1]}, ${args[0]})` : null,
      clear: called('reset'),
      scrollTo: ({ on, args }) =>
        args?.length && /\btop:\s*0\b/.test(args[0]) && !/\bleft:/.test(args[0])
          ? `${on}scrollToTop(${/behavior:\s*(['"]\w+['"])/.exec(args[0])?.[1] ?? ''})`
          : null,
    },
  },
  'gog-select': { component: 'GogSelectComponent', entry: 'select', members: dropdown },
  'gog-multiselect': {
    component: 'GogMultiselectComponent',
    entry: 'multiselect',
    members: dropdown,
  },
  'gog-autocomplete': {
    component: 'GogAutocompleteComponent',
    entry: 'autocomplete',
    members: dropdown,
  },
  'gog-datepicker': { component: 'GogDatepickerComponent', entry: 'datepicker', members: {} },
  'gog-dialog': { component: 'GogDialogComponent', entry: 'dialog', members: {} },
  'gog-drawer': { component: 'GogDrawerComponent', entry: 'drawer', members: {} },
  'gog-accordion': { component: 'GogAccordionComponent', entry: 'accordion', members: {} },
  'gog-panel': {
    component: 'GogPanelComponent',
    entry: 'panel',
    members: {
      collapsed: ({ on, maybe, args, value }) => {
        if (args) return null;
        if (value !== null) return `${on}open.set(!(${value}))`;
        return maybe ? `(${on}open() === false)` : `!${on}open()`;
      },
    },
  },
  'gog-inputfield': {
    component: 'GogInputfieldComponent',
    entry: 'inputfield',
    native: true,
    members: field,
  },
  'gog-textarea': {
    component: 'GogTextareaComponent',
    entry: 'textarea',
    native: true,
    members: field,
  },
};

/** PrimeNG's component classes, by entry point and name: their tag there and here. */
export const PRIME_TAGS: Readonly<Record<string, readonly [tag: string, now: string]>> = {
  'popover Popover': ['p-popover', 'gog-popover'],
  'contextmenu ContextMenu': ['p-contextmenu', 'gog-context-menu'],
  'paginator Paginator': ['p-paginator', 'gog-paginator'],
  'table Table': ['p-table', 'gog-table'],
  'select Select': ['p-select', 'gog-select'],
  'multiselect MultiSelect': ['p-multiselect', 'gog-multiselect'],
  'autocomplete AutoComplete': ['p-autocomplete', 'gog-autocomplete'],
  'datepicker DatePicker': ['p-datepicker', 'gog-datepicker'],
  'dialog Dialog': ['p-dialog', 'gog-dialog'],
  'drawer Drawer': ['p-drawer', 'gog-drawer'],
  'sidebar Sidebar': ['p-sidebar', 'gog-drawer'],
  'accordion Accordion': ['p-accordion', 'gog-accordion'],
  'panel Panel': ['p-panel', 'gog-panel'],
  'fieldset Fieldset': ['p-fieldset', 'gog-panel'],
};

/** Tags whose rule takes every one of them, so a class can trust the type wherever it got it. */
export const ALWAYS: ReadonlySet<string> = new Set(['p-popover', 'p-paginator']);

export interface Edit {
  start: number;
  end: number;
  text: string;
}

/**
 * The edits that put each use of PrimeNG's members into this library's words. `find` says what a
 * name holds, `own` being whether it was read off `this`. A member that is not known stays, and the
 * compiler names it.
 */
export function memberEdits(
  ts: Ts,
  root: typescript.Node,
  find: (name: string, own: boolean) => Kin | undefined,
): Edit[] {
  type Node = typescript.Node;
  type Text = { text: string; maybe: boolean };
  const file = root.getSourceFile();

  const held = (node: Node): (Text & { kin: Kin }) | null => {
    if (ts.isNonNullExpression(node)) {
      const inner = held(node.expression);
      return inner && { ...inner, text: inner.maybe ? inner.text : `${inner.text}!` };
    }
    if (ts.isParenthesizedExpression(node)) {
      const inner = held(node.expression);
      return inner && { ...inner, text: `(${inner.text})` };
    }
    if (ts.isCallExpression(node) && !node.arguments.length) {
      const inner = held(node.expression);
      return inner && { ...inner, text: `${inner.text}()` };
    }
    if (ts.isPropertyAccessExpression(node) && node.name.text === 'nativeElement') {
      const inner = held(node.expression);
      if (!inner?.kin.native) return null;
      return { ...inner, maybe: inner.maybe || !!node.questionDotToken };
    }
    const own =
      ts.isPropertyAccessExpression(node) && node.expression.kind === ts.SyntaxKind.ThisKeyword;
    const name = own ? node.name : node;
    if (!ts.isIdentifier(name)) return null;
    const kin = find(name.text, own);
    return kin ? { kin, text: node.getText(file), maybe: false } : null;
  };

  /** A node's text with the uses inside it rewritten. */
  const textOf = (node: Node): string => {
    const start = node.getStart(file);
    const inside = editsIn(node).map((e) => ({ ...e, start: e.start - start, end: e.end - start }));
    return applyEdits(node.getText(file), inside);
  };

  const use = (access: Node, args: readonly Node[] | null, value: Node | null): Text | null => {
    if (!ts.isPropertyAccessExpression(access)) return null;
    const on = held(access.expression);
    const name = access.name.text;
    if (!on || !Object.hasOwn(on.kin.members, name)) return null;
    const maybe = on.maybe || !!access.questionDotToken;
    const text = on.kin.members[name]({
      on: on.text + (maybe ? '?.' : '.'),
      maybe,
      args: args && args.map(textOf),
      value: value && textOf(value),
    });
    return text === null ? null : { text, maybe };
  };

  const rewritten = (node: Node): Text | null => {
    if (ts.isCallExpression(node)) return use(node.expression, node.arguments, null);
    if (ts.isBinaryExpression(node)) {
      const { kind } = node.operatorToken;
      if (kind === ts.SyntaxKind.EqualsToken) return use(node.left, null, node.right);
      // `pager?.currentPage() ?? 0`: what it becomes is never empty, and a second `??` is an error.
      if (kind === ts.SyntaxKind.QuestionQuestionToken && node.right.getText(file) === '0') {
        const left = rewritten(node.left);
        return left?.maybe && left.text.startsWith('((') ? left : null;
      }
      return null;
    }
    // The callee of a call that was not known is not a read of a property.
    if (node.parent && ts.isCallExpression(node.parent) && node.parent.expression === node) {
      return null;
    }
    return use(node, null, null);
  };

  const editsIn = (node: Node): Edit[] => {
    const text = rewritten(node)?.text;
    if (text !== undefined) return [{ start: node.getStart(file), end: node.end, text }];
    const out: Edit[] = [];
    ts.forEachChild(node, (child) => void out.push(...editsIn(child)));
    return out;
  };
  return editsIn(root);
}

/** For edits that do not overlap. */
export function applyEdits(text: string, edits: readonly Edit[]): string {
  let out = text;
  for (const { start, end, text: next } of [...edits].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, start) + next + out.slice(end);
  }
  return out;
}
