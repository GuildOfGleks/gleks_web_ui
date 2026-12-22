import type * as typescript from 'typescript';
import type { Parsers } from './parsers.cjs';
import { classTypes } from './classes.cjs';
import type { EntryKind, Report } from './report.cjs';
import { normalizeTag } from './element.cjs';
import { serviceCalls } from './service-calls.cjs';
import { serviceOf, type ServicePlan } from './services.cjs';
import { restate } from './restate.cjs';
import { Template, type Owner, type RuleSet } from './template.cjs';

const PACKAGE = '@guildofgleks/ui';

/** Reading and writing files, so that this file knows nothing about the schematics' tree. */
export interface Files {
  read(path: string): string | null;
  write(path: string, content: string): void;
}

interface Edit {
  start: number;
  end: number;
  text: string;
}

interface Imported {
  /** `primeng/button`. */
  from: string;
  specifier: typescript.ImportSpecifier;
}

/**
 * The directives an entry point of PrimeNG has besides a tag of its own name: they keep an import
 * alive as much as the tag does.
 */
const ATTRIBUTES: Readonly<Record<string, readonly string[]>> = {
  badge: ['pBadge'],
  button: ['pButton', 'pButtonLabel', 'pButtonIcon'],
  inputmask: ['pInputMask'],
  inputtext: ['pInputText'],
  password: ['pPassword'],
  ripple: ['pRipple'],
  textarea: ['pTextarea', 'pInputTextarea'],
  tooltip: ['pTooltip'],
  api: ['pTemplate'],
  autofocus: ['pAutoFocus'],
  dragdrop: ['pDraggable', 'pDroppable'],
  keyfilter: ['pKeyFilter'],
  focustrap: ['pFocusTrap'],
  styleclass: ['pStyleClass'],
  animateonscroll: ['pAnimateOnScroll'],
};

/** Entry points whose tags are not simply their own name. */
const TAGS: Readonly<Record<string, readonly string[]>> = {
  accordion: ['p-accordion', 'p-accordionpanel', 'p-accordionheader', 'p-accordioncontent'],
  splitter: ['p-splitter', 'p-splitterpanel'],
  stepper: ['p-stepper', 'p-steplist', 'p-step', 'p-steppanels', 'p-steppanel', 'p-stepitem'],
  tabs: ['p-tabs', 'p-tablist', 'p-tab', 'p-tabpanels', 'p-tabpanel'],
  toast: ['p-toast', 'p-toastitem'],
};

/** Attributes that only `p-table` reads, so they say the table is still there. */
const TABLE =
  /^(pSortableColumn|pResizableColumn|pReorderable|pRowToggler|pSelectableRow|pEditable|pContextMenuRow|pRowGroupHeader|pFrozenColumn|p(Init|Save|Cancel)EditableRow)/;

/** What a template's rules read off the class it belongs to. */
interface Reads {
  signals: Set<string>;
  owner: Owner;
}

/** A component that is not standalone, and what the module declaring it has to import. */
export interface Waiting {
  name: string;
  uses: ReadonlyMap<string, string>;
  /** Says it in the report, when no module turned out to declare it. */
  unmet: () => void;
}

/** Migrates the components of one TypeScript file, with the templates they point at. */
export class SourceFile {
  private readonly ts: Parsers['ts'];
  private readonly file: typescript.SourceFile;
  private readonly edits: Edit[] = [];
  /** PrimeNG names the file imports, by their local name. */
  private readonly prime = new Map<string, Imported>();
  /** The component being read is the one the app starts with. */
  private root = false;
  private readonly components: { node: typescript.ClassDeclaration; template: Template }[] = [];

  constructor(
    private readonly path: string,
    private readonly text: string,
    private readonly context: {
      files: Files;
      parsers: Parsers;
      rules: RuleSet;
      report: Report;
      /** Templates two components share are converted once. */
      done: Map<string, Template | null>;
      /** Templates whose class has been changed to match. */
      shared: Set<Template>;
      plan: ServicePlan;
      waiting: Waiting[];
    },
  ) {
    const { ts } = context.parsers;
    this.ts = ts;
    this.file = ts.createSourceFile(path, text, ts.ScriptTarget.Latest, true);
    for (const statement of this.file.statements) {
      if (!ts.isImportDeclaration(statement) || !ts.isStringLiteral(statement.moduleSpecifier))
        continue;
      const from = statement.moduleSpecifier.text;
      const named = statement.importClause?.namedBindings;
      if (!from.startsWith('primeng/') || !named || !ts.isNamedImports(named)) continue;
      for (const specifier of named.elements)
        this.prime.set(specifier.name.text, { from, specifier });
    }
  }

  migrate(): void {
    const { ts } = this;
    const needed = new Map<string, string>();
    const freed = new Set<string>();
    const visit = (node: typescript.Node): void => {
      if (ts.isClassDeclaration(node)) this.component(node, needed, freed);
      ts.forEachChild(node, visit);
    };
    // A spec's components are its own: only what the app provides has to match there.
    if (!this.path.endsWith('.spec.ts')) visit(this.file);
    const typed = classTypes(this.file, {
      ts,
      prime: this.prime,
      components: this.components,
      freed,
      converts: (tag) => this.context.rules.tags.has(tag),
      edit: (edit) => this.edits.push(edit),
      need: (component, entry) => needed.set(component, entry),
    });
    const moved = new Set([...this.services(needed), ...typed]);
    if (freed.size || moved.size) this.dropImports(freed, moved);
    if (needed.size) this.addImports(needed);
    this.save();
  }

  // --- Services -------------------------------------------------------------------

  /** Takes the services that move from `primeng-compat`. Returns the names that left PrimeNG. */
  private services(needed: Map<string, string>): Set<string> {
    const { plan, report } = this.context;
    const moved = new Set<string>();
    for (const [local, { from, specifier }] of this.prime) {
      const name = (specifier.propertyName ?? specifier.name).text;
      if (!plan.moves(serviceOf(from, name))) continue;
      moved.add(local);
      // PrimeNG 17 and older called the options `Message`.
      const now = name === 'Message' ? 'ToastMessageOptions' : name;
      const type = now === 'ToastMessageOptions' || now === 'Confirmation' ? 'type ' : '';
      needed.set(`${type}${now}${now === local ? '' : ` as ${local}`}`, 'primeng-compat');
      report.count(name);
    }
    if (moved.size) {
      serviceCalls(this.file, {
        ts: this.ts,
        text: this.text,
        plan,
        replace: (start, end, text) => this.edits.push({ start, end, text }),
        say: (kind, node, subject, message) => this.say(node, subject, message, kind),
        look: (name) => report.look(name),
      });
    }
    return moved;
  }

  // --- Components -----------------------------------------------------------------

  private component(
    node: typescript.ClassDeclaration,
    needed: Map<string, string>,
    freed: Set<string>,
  ): void {
    const { ts } = this;
    const decorator = ts
      .getDecorators(node)
      ?.map((d) => d.expression)
      .find(
        (e): e is typescript.CallExpression =>
          ts.isCallExpression(e) && e.expression.getText() === 'Component',
      );
    const metadata = decorator?.arguments[0];
    if (!metadata || !ts.isObjectLiteralExpression(metadata)) return;
    const property = (name: string): typescript.Expression | undefined =>
      metadata.properties.find(
        (p): p is typescript.PropertyAssignment =>
          ts.isPropertyAssignment(p) && p.name.getText() === name,
      )?.initializer;

    const inline = property('template');
    const url = property('templateUrl');
    const reads: Reads = {
      signals: this.signals(node),
      owner: {
        text: node.getText(),
        restate: (name, as, map) => restate(ts, node, name, as, map),
      },
    };
    this.root = this.context.plan.roots.has(node.name?.text ?? '');
    let template: Template | null = null;
    if (inline && ts.isStringLiteralLike(inline)) template = this.inline(inline, reads);
    else if (url && ts.isStringLiteralLike(url)) template = this.external(url.text, reads);
    if (!template) return;
    this.components.push({ node, template });
    if (!this.context.shared.has(template)) {
      this.context.shared.add(template);
      for (const { edits } of template.restated.values()) this.edits.push(...edits);
    } else {
      for (const name of template.restated.keys()) {
        this.say(
          node,
          name,
          'its template asks this for "warning" now, not "warn": change it here too',
        );
      }
    }

    const imports = property('imports');
    const standalone = property('standalone')?.kind !== ts.SyntaxKind.FalseKeyword;
    const uses = [...template.uses].sort(([a], [b]) => a.localeCompare(b));
    if (!standalone || (imports && !ts.isArrayLiteralExpression(imports))) {
      if (uses.length) {
        const name = node.name?.text ?? 'component';
        const unmet = (): void =>
          this.say(
            node,
            name,
            `${standalone ? 'its imports are not a list here' : 'it is not standalone'}: add ${uses.map(([use]) => use).join(', ')} where it gets its imports`,
          );
        if (standalone) unmet();
        else this.context.waiting.push({ name, uses: template.uses, unmet });
      }
      return;
    }

    const list = imports && ts.isArrayLiteralExpression(imports) ? [...imports.elements] : [];
    const left = template.converted ? this.unused(template.output, list) : [];
    const keep = list.filter((e) => !left.includes(e.getText()));
    const have = new Set(keep.map((e) => e.getText()));
    const added = uses.map(([name]) => name).filter((name) => !have.has(name));
    if (!added.length && !left.length) return;
    for (const name of left) freed.add(name);
    for (const [name, entry] of uses) needed.set(name, entry);

    const texts = [...keep.map((e) => e.getText()), ...added];
    this.writeList(imports, texts, url ?? inline, metadata);
  }

  /** Writes a decorator's `imports`, in the layout it had. */
  private writeList(
    imports: typescript.Expression | undefined,
    texts: readonly string[],
    beside: typescript.Expression | undefined,
    metadata: typescript.ObjectLiteralExpression,
  ): void {
    if (imports) {
      const multiline = imports.getText().includes('\n');
      const indent =
        /\n([ \t]*)\S[^\n]*$/.exec(this.text.slice(0, imports.getStart()))?.[1] ?? '  ';
      const own = /\n([ \t]*)\S/.exec(imports.getText())?.[1];
      const inner = own && own.length > indent.length ? own : indent + (indent || '  ');
      const long = texts.join(', ').length + indent.length > 80;
      this.edits.push({
        start: imports.getStart(),
        end: imports.end,
        text:
          multiline || long
            ? `[\n${texts.map((t) => `${inner}${t},\n`).join('')}${indent}]`
            : `[${texts.join(', ')}]`,
      });
    } else {
      const anchor = beside?.parent;
      const at = anchor?.getStart() ?? metadata.getStart() + 1;
      const indent = /\n([ \t]*)$/.exec(this.text.slice(0, at))?.[1] ?? '';
      this.edits.push({ start: at, end: at, text: `imports: [${texts.join(', ')}],\n${indent}` });
    }
  }

  /** Adds to this file's modules what the components they declare have come to use. */
  provide(waiting: readonly Waiting[]): Waiting[] {
    const { ts } = this;
    const met: Waiting[] = [];
    const needed = new Map<string, string>();
    const visit = (node: typescript.Node): void => {
      ts.forEachChild(node, visit);
      if (!ts.isClassDeclaration(node)) return;
      const metadata = ts
        .getDecorators(node)
        ?.map((d) => d.expression)
        .find(
          (e): e is typescript.CallExpression =>
            ts.isCallExpression(e) && e.expression.getText() === 'NgModule',
        )?.arguments[0];
      if (!metadata || !ts.isObjectLiteralExpression(metadata)) return;
      const list = (name: string): typescript.Expression | undefined =>
        metadata.properties.find(
          (p): p is typescript.PropertyAssignment =>
            ts.isPropertyAssignment(p) && p.name.getText() === name,
        )?.initializer;
      const names = (of: typescript.Expression | undefined): string[] =>
        of && ts.isArrayLiteralExpression(of) ? of.elements.map((e) => e.getText()) : [];
      const imports = list('imports');
      if (imports && !ts.isArrayLiteralExpression(imports)) return;
      const declared = names(list('declarations'));
      const here = waiting.filter(({ name }) => declared.includes(name));
      if (!here.length) return;
      met.push(...here);
      const have = names(imports);
      const added = new Set<string>();
      for (const { uses } of here) {
        for (const [name, entry] of uses) {
          needed.set(name, entry);
          if (!have.includes(name)) added.add(name);
        }
      }
      if (added.size) {
        this.writeList(imports, [...have, ...[...added].sort()], list('declarations'), metadata);
      }
    };
    visit(this.file);
    if (needed.size) this.addImports(needed);
    this.save();
    return met;
  }

  private save(): void {
    if (!this.edits.length) return;
    this.context.files.write(this.path, apply(this.text, this.edits));
    this.context.report.files.add(this.path);
  }

  private inline(node: typescript.StringLiteralLike, reads: Reads): Template | null {
    const raw = this.text.slice(node.getStart() + 1, node.end - 1);
    const crlf = raw.includes('\r\n');
    const line = this.file.getLineAndCharacterOfPosition(node.getStart()).line + 1;
    if (raw.includes('\\')) {
      this.say(node, 'template', 'an inline template with escapes in it was not read');
      return null;
    }
    const template = this.convert(unix(raw), this.path, line, reads);
    const quote = this.text[node.getStart()];
    if (template?.converted) {
      const { output } = template;
      // A quote the rules wrote has to be legal in the string it goes into.
      const needsTicks = quote !== '`' && (output.includes('\n') || output.includes(quote));
      if (needsTicks ? /[`\\]|\$\{/.test(output) : quote === '`' && /`|\$\{/.test(output)) {
        this.say(node, 'template', 'the new template does not fit its string: convert it by hand');
        return null;
      }
      const mark = needsTicks ? '`' : quote;
      this.edits.push({
        start: node.getStart(),
        end: node.end,
        text: mark + (crlf ? dos(output) : output) + mark,
      });
    }
    return template;
  }

  private external(url: string, reads: Reads): Template | null {
    const path = join(this.path, url);
    const { files, done, report } = this.context;
    const known = done.get(path);
    if (known !== undefined) return known;
    const source = files.read(path);
    const template = source === null ? null : this.convert(unix(source), path, 1, reads);
    done.set(path, template);
    if (template?.converted) {
      files.write(path, source?.includes('\r\n') ? dos(template.output) : template.output);
      report.files.add(path);
    }
    return template;
  }

  private convert(source: string, file: string, line: number, reads: Reads): Template | null {
    const { parsers, rules, report } = this.context;
    const template = new Template(source, { file, line, parsers, rules, report, ...reads });
    if (template.convert() === null) return null;
    if (this.root) this.outlets(template);
    return template;
  }

  /** Puts what draws the toasts and the dialogs at the end of the root component, once. */
  private outlets(template: Template): void {
    const { plan, report } = this.context;
    const wanted: [string, string, string][] = [];
    if (plan.moves('MessageService')) {
      wanted.push(['gog-toast-container', 'toast', 'GogToastContainerComponent']);
    }
    if (report.needsOutlet || plan.moves('ConfirmationService') || plan.moves('DialogService')) {
      wanted.push(['gog-dynamic-dialog', 'dialog', 'GogDynamicDialogComponent']);
    }
    plan.placed = true;
    report.needsOutlet = false;
    for (const [tag, entry, component] of wanted) {
      if (template.output.includes(`<${tag}`)) continue;
      const ended = /\s*$/.exec(template.output)?.[0] ?? '';
      const body = template.output.slice(0, template.output.length - ended.length);
      template.output = `${body}${body ? '\n' : ''}<${tag} />${ended}`;
      template.uses.set(component, entry);
      template.converted = true;
    }
  }

  /** Members that hold a writable signal, which `[(x)]` reads without calling. */
  private signals(node: typescript.ClassDeclaration): Set<string> {
    const { ts } = this;
    const names = new Set<string>();
    for (const member of node.members) {
      if (!ts.isPropertyDeclaration(member) || !member.initializer) continue;
      const call = member.initializer;
      if (!ts.isCallExpression(call)) continue;
      if (/^(signal|model|linkedSignal)(\.required)?$/.test(call.expression.getText())) {
        names.add(member.name.getText());
      }
    }
    return names;
  }

  // --- Imports ---------------------------------------------------------------------

  /** The PrimeNG imports of a component that nothing left in its template needs. */
  private unused(output: string, list: readonly typescript.Expression[]): string[] {
    const { ng } = this.context.parsers;
    const tags = new Set<string>();
    const attributes = new Set<string>();
    const walk = (nodes: readonly unknown[]): void => {
      for (const node of nodes) {
        if (node instanceof ng.Element) {
          tags.add(normalizeTag(node.name));
          for (const { name } of node.attrs) attributes.add(name.replace(/[[\]()*]/g, ''));
        }
        if (node instanceof ng.Element || node instanceof ng.Block) walk(node.children);
        else if (node instanceof ng.Expansion) for (const c of node.cases) walk(c.expression);
      }
    };
    const options = { tokenizeBlocks: true, tokenizeLet: true, tokenizeExpansionForms: true };
    walk(new ng.HtmlParser().parse(output, this.path, options).rootNodes);

    return list
      .map((element) => element.getText())
      .filter((name) => {
        const from = this.prime.get(name)?.from.slice('primeng/'.length);
        if (!from) return false;
        if (from === 'table') {
          const still = [...tags].some((tag) =>
            /^p-(table|sorticon|columnfilter|celleditor)/.test(tag),
          );
          return !still && ![...attributes].some((attribute) => TABLE.test(attribute));
        }
        const own = TAGS[from] ?? [`p-${from}`];
        return (
          !own.some((tag) => tags.has(tag)) &&
          !(ATTRIBUTES[from] ?? []).some((attribute) => attributes.has(attribute))
        );
      });
  }

  /** Takes a name out of its import statement, unless the class still uses it somewhere. */
  private dropImports(freed: ReadonlySet<string>, moved: ReadonlySet<string>): void {
    const { ts } = this;
    const gone = new Map<typescript.ImportDeclaration, Set<string>>();
    for (const name of new Set([...freed, ...moved])) {
      const imported = this.prime.get(name);
      if (!imported) continue;
      const used = moved.has(name) ? null : this.usedOutside(name, imported.specifier);
      if (used) {
        this.say(used, name, `the class still uses ${name} from ${imported.from}`);
        continue;
      }
      const statement = imported.specifier.parent.parent.parent;
      if (!ts.isImportDeclaration(statement)) continue;
      gone.set(statement, (gone.get(statement) ?? new Set()).add(name));
    }
    for (const [statement, names] of gone) {
      const named = statement.importClause?.namedBindings;
      if (!named || !ts.isNamedImports(named)) continue;
      const rest = named.elements.filter((e) => !names.has(e.name.text));
      if (rest.length) {
        const text = `{ ${rest.map((e) => e.getText()).join(', ')} }`;
        this.edits.push({ start: named.getStart(), end: named.end, text });
      } else {
        const newline = /^\r?\n/.exec(this.text.slice(statement.end))?.[0].length ?? 0;
        this.edits.push({ start: statement.getStart(), end: statement.end + newline, text: '' });
      }
    }
  }

  /** The first use of a name that is neither its import nor an entry of a decorator's `imports`. */
  private usedOutside(name: string, specifier: typescript.Node): typescript.Node | null {
    const { ts } = this;
    let found: typescript.Node | null = null;
    const visit = (node: typescript.Node): void => {
      if (found || node === specifier) return;
      if (ts.isIdentifier(node) && node.text === name) {
        const list = node.parent;
        const owner = list.parent;
        const listed =
          ts.isArrayLiteralExpression(list) &&
          ts.isPropertyAssignment(owner) &&
          owner.name.getText() === 'imports' &&
          this.edits.some((edit) => edit.start === list.getStart());
        if (!listed) found = node;
      }
      ts.forEachChild(node, visit);
    };
    visit(this.file);
    return found;
  }

  private addImports(needed: ReadonlyMap<string, string>): void {
    const { ts } = this;
    const byPath = new Map<string, string[]>();
    for (const [name, entry] of needed) {
      const from = `${PACKAGE}/${entry}`;
      byPath.set(from, [...(byPath.get(from) ?? []), name]);
    }
    const declarations = this.file.statements.filter(ts.isImportDeclaration);
    const lines: string[] = [];
    for (const [from, names] of [...byPath].sort(([a], [b]) => a.localeCompare(b))) {
      const existing = declarations.find(
        (d) => ts.isStringLiteral(d.moduleSpecifier) && d.moduleSpecifier.text === from,
      );
      const named = existing?.importClause?.namedBindings;
      if (named && ts.isNamedImports(named) && !existing?.importClause?.isTypeOnly) {
        const have = named.elements.map((e) => e.getText());
        const all = [...new Set([...have, ...names])];
        if (all.length > have.length) {
          this.edits.push({
            start: named.getStart(),
            end: named.end,
            text: `{ ${all.join(', ')} }`,
          });
        }
      } else lines.push(`import { ${names.sort().join(', ')} } from '${from}';`);
    }
    if (!lines.length) return;
    const last = declarations[declarations.length - 1];
    const newline = this.text.includes('\r\n') ? '\r\n' : '\n';
    const at = last ? last.end : 0;
    const text = last ? newline + lines.join(newline) : lines.join(newline) + newline;
    this.edits.push({ start: at, end: at, text });
  }

  private say(
    node: typescript.Node,
    subject: string,
    message: string,
    kind: EntryKind = 'todo',
  ): void {
    const { line } = this.file.getLineAndCharacterOfPosition(node.getStart());
    this.context.report.add({ kind, file: this.path, line: line + 1, subject, message });
  }
}

/** Rules write `\n`; a file that used `\r\n` gets it back. */
const unix = (text: string): string => text.replaceAll('\r\n', '\n');
const dos = (text: string): string => text.replaceAll('\n', '\r\n');

function apply(text: string, edits: readonly Edit[]): string {
  let out = text;
  // Later ones first; at one place, a removal goes before what is put there.
  for (const { start, end, text: next } of [...edits].sort(
    (a, b) => b.start - a.start || b.end - a.end,
  )) {
    out = out.slice(0, start) + next + out.slice(end);
  }
  return out;
}

/** `./x.html` from the file that names it. Schematic paths use `/` everywhere. */
function join(from: string, relative: string): string {
  if (relative.startsWith('/')) return relative;
  const parts = from.split('/').slice(0, -1);
  for (const part of relative.split('/')) {
    if (part === '..') parts.pop();
    else if (part !== '.') parts.push(part);
  }
  return parts.join('/');
}
