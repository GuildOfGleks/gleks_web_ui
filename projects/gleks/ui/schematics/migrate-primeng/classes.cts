import type * as typescript from 'typescript';
import type { Ts } from './parsers.cjs';
import { ALWAYS, KIN, PRIME_TAGS, memberEdits, type Edit, type Kin } from './members.cjs';
import type { Template } from './template.cjs';

type Node = typescript.Node;

interface Context {
  ts: Ts;
  /** PrimeNG names the file imports, by their local name. */
  prime: ReadonlyMap<string, { from: string; specifier: typescript.ImportSpecifier }>;
  /** Each component of the file with the template it draws. */
  components: readonly { node: typescript.ClassDeclaration; template: Template }[];
  /** Names a component's `imports` are losing. */
  freed: ReadonlySet<string>;
  /** Whether this run converts the tag at all. */
  converts: (tag: string) => boolean;
  edit: (edit: Edit) => void;
  need: (component: string, entry: string) => void;
}

/**
 * A class holds the component its template drew, and the template draws another one now:
 * `@ViewChild('pager') pager: Paginator` still compiles and finds a `gog-paginator`. This gives such
 * a member its new type, and its calls the names they have here, so that what is left fails in the
 * build and not in front of a user. Returns the PrimeNG names nothing needs any more.
 */
export function classTypes(file: typescript.SourceFile, context: Context): Set<string> {
  const { ts, prime, components, freed, converts, edit, need } = context;
  const gone = new Set<string>();
  const own = new Map<string, Kin>();
  const local = new Map<string, Kin>();
  const taken = new Set<Node>();
  const written = (kin: Kin): string => kin.component + (kin.generics ?? '');

  const visit = (node: Node, see: (node: Node) => void): void => {
    see(node);
    ts.forEachChild(node, (child) => visit(child, see));
  };
  const retype = (within: Node, name: string, kin: Kin): void =>
    visit(within, (node) => {
      if (!ts.isTypeReferenceNode(node) || node.typeName.getText() !== name) return;
      edit({ start: node.getStart(), end: node.end, text: written(kin) });
      visit(node, (inner) => taken.add(inner));
      need(kin.component, kin.entry);
    });

  // What a query finds: its template says.
  for (const { node, template } of components) {
    const refs = template.refs();
    for (const member of node.members) {
      if (!ts.isPropertyDeclaration(member)) continue;
      const query = queryOf(ts, member);
      const target = query?.ref ? refs.get(query.ref) : undefined;
      if (!query || !target || query.reads) continue;
      const kin = KIN[target.now];
      if (kin) {
        for (const name of prime.keys()) retype(member, name, kin);
        if (kin.native) retype(member, 'ElementRef', kin);
        own.set(member.name.getText(), kin);
      } else if (target.native && mentions(ts, member, 'ElementRef')) {
        // It was the element itself, and is a component now: the query has to say which it wants.
        const last = query.call.arguments[query.call.arguments.length - 1];
        if (ts.isObjectLiteralExpression(last) && last.properties.length) {
          const at = last.properties[0].getStart();
          edit({ start: at, end: at, text: 'read: ElementRef, ' });
        } else edit({ start: last.end, end: last.end, text: ', { read: ElementRef }' });
      }
    }
  }

  // What `(gogSearch)` passes in its place.
  for (const [name, { specifier }] of prime) {
    if ((specifier.propertyName ?? specifier.name).text !== 'AutoCompleteCompleteEvent') continue;
    if (!components.some(({ template }) => template.gone.has('p-autocomplete'))) continue;
    if (components.some(({ template }) => template.left.has('p-autocomplete'))) continue;
    visit(file, (node) => {
      if (ts.isTypeReferenceNode(node) && node.typeName.getText() === name)
        edit({ start: node.getStart(), end: node.end, text: '{ query: string }' });
    });
    gone.add(name);
  }

  // Everything else of the type, where nothing in the file still draws PrimeNG's.
  for (const [name, { from, specifier }] of prime) {
    const symbol = (specifier.propertyName ?? specifier.name).text;
    const known = PRIME_TAGS[`${from.slice('primeng/'.length)} ${symbol}`];
    if (!known) continue;
    const [tag, now] = known;
    if (!converts(tag) || components.some(({ template }) => template.left.has(tag))) continue;
    if (!ALWAYS.has(tag) && !components.some(({ template }) => template.gone.has(tag))) continue;
    const kin = KIN[now];
    let listed = false;
    visit(file, (node) => {
      if (!ts.isIdentifier(node) || node.text !== name || taken.has(node)) return;
      const { parent } = node;
      if (ts.isImportSpecifier(parent)) return;
      if (ts.isPropertyAccessExpression(parent) && parent.name === node) return;
      if (isListed(ts, node)) {
        listed = true;
        return;
      }
      const whole = ts.isTypeReferenceNode(parent) ? parent : node;
      const text = whole === parent ? written(kin) : kin.component;
      edit({ start: whole.getStart(), end: whole.end, text });
      need(kin.component, kin.entry);
    });
    visit(file, (node) => {
      const declared =
        ts.isPropertyDeclaration(node) || ts.isParameter(node) || ts.isVariableDeclaration(node);
      if (!declared || !ts.isIdentifier(node.name)) return;
      const from = node.initializer;
      const injected = from && ts.isCallExpression(from) && from.arguments[0]?.getText() === name;
      if (!injected && !mentions(ts, node.type, name) && !mentions(ts, from, name)) return;
      const field =
        ts.isPropertyDeclaration(node) ||
        (ts.isParameter(node) && ts.isParameterPropertyDeclaration(node, node.parent));
      if (field) own.set(node.name.text, kin);
      if (!ts.isPropertyDeclaration(node)) local.set(node.name.text, kin);
    });
    if (!listed || freed.has(name)) gone.add(name);
  }

  if (own.size || local.size) {
    memberEdits(ts, file, (name, onThis) => (onThis ? own : local).get(name)).forEach(edit);
  }
  return gone;
}

interface Query {
  call: typescript.CallExpression;
  ref: string | null;
  /** It says what to read: `{ read: ElementRef }`. */
  reads: boolean;
}

/** `@ViewChild('x')` or `viewChild('x')`. */
function queryOf(ts: Ts, member: typescript.PropertyDeclaration): Query | null {
  const decorated = ts
    .getDecorators(member)
    ?.map((d) => d.expression)
    .find(
      (e): e is typescript.CallExpression =>
        ts.isCallExpression(e) && e.expression.getText() === 'ViewChild',
    );
  const made = member.initializer;
  const assigned =
    made && ts.isCallExpression(made) && /^viewChild(\.required)?$/.test(made.expression.getText())
      ? made
      : undefined;
  const call = decorated ?? assigned;
  if (!call?.arguments.length) return null;
  const [by, options] = call.arguments;
  return {
    call,
    ref: ts.isStringLiteralLike(by) ? by.text : null,
    reads:
      options !== undefined &&
      ts.isObjectLiteralExpression(options) &&
      options.properties.some((p) => p.name?.getText() === 'read'),
  };
}

function mentions(ts: Ts, within: Node | undefined, name: string): boolean {
  let found = false;
  const visit = (node: Node): void => {
    // A function given to it is not what it holds.
    if (ts.isFunctionLike(node)) return;
    if (ts.isTypeReferenceNode(node) && node.typeName.getText() === name) found = true;
    if (!found) ts.forEachChild(node, visit);
  };
  if (within) visit(within);
  return found;
}

/** An entry of a decorator's `imports` or `exports`. */
function isListed(ts: Ts, node: Node): boolean {
  const list = node.parent;
  return (
    ts.isArrayLiteralExpression(list) &&
    ts.isPropertyAssignment(list.parent) &&
    ['imports', 'exports'].includes(list.parent.name.getText())
  );
}
