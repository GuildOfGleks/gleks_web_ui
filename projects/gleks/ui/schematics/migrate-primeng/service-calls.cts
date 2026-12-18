import type * as typescript from 'typescript';
import { iconName } from './icons.cjs';
import type { ServicePlan } from './services.cjs';

type Ts = typeof typescript;

/** What a call to a service needs, as edits of the file and lines of the report. */
export interface CallTarget {
  ts: Ts;
  text: string;
  plan: ServicePlan;
  replace(start: number, end: number, text: string): void;
  say(kind: 'todo' | 'check', node: typescript.Node, subject: string, message: string): void;
  look(name: string): void;
}

/** Members `primeng-compat` does not have. */
const MISSING = new Set([
  'getInstance',
  'dialogComponentRefMap',
  'onChildComponentLoaded',
  'onDragStart',
  'onDragEnd',
  'onResizeInit',
  'onResizeEnd',
  'onMaximize',
  'messageObserver',
  'clearObserver',
  'requireConfirmation$',
  'onAccept',
]);

const DIALOG_LOOKS = ['styleClass', 'contentStyle', 'maskStyleClass', 'breakpoints', 'resizable'];

/** Goes over a file that uses a service that moves. */
export function serviceCalls(file: typescript.SourceFile, target: CallTarget): void {
  const { ts, plan } = target;
  const visit = (node: typescript.Node): void => {
    if (ts.isPropertyAccessExpression(node) && MISSING.has(node.name.text)) {
      target.say('todo', node, node.name.text, 'primeng-compat does not have it');
    }
    if (ts.isCallExpression(node) && ts.isPropertyAccessExpression(node.expression)) {
      const method = node.expression.name.text;
      const [first, second] = node.arguments;
      if (method === 'confirm' && plan.moves('ConfirmationService') && first) {
        if (ts.isObjectLiteralExpression(first)) confirmation(first, target);
      } else if (method === 'open' && plan.moves('DialogService') && second) {
        if (ts.isObjectLiteralExpression(second)) dialog(second, target);
      }
    }
    ts.forEachChild(node, visit);
  };
  visit(file);
}

function members(
  ts: Ts,
  object: typescript.ObjectLiteralExpression,
): Map<string, typescript.ObjectLiteralElementLike> {
  const out = new Map<string, typescript.ObjectLiteralElementLike>();
  for (const property of object.properties) {
    if (property.name && !ts.isComputedPropertyName(property.name)) {
      out.set(property.name.getText().replace(/['"]/g, ''), property);
    }
  }
  return out;
}

function confirmation(object: typescript.ObjectLiteralExpression, target: CallTarget): void {
  const { ts } = target;
  const found = members(ts, object);
  // Any class may have a method called `confirm`.
  if (!['message', 'header', 'accept'].some((name) => found.has(name))) return;
  const value = (name: string): typescript.Expression | undefined => {
    const property = found.get(name);
    return property && ts.isPropertyAssignment(property) ? property.initializer : undefined;
  };

  const icon = value('icon');
  if (icon && ts.isStringLiteralLike(icon) && /(^|\s)pi-/.test(icon.text)) {
    const name = iconName(icon.text);
    if (name) target.replace(icon.getStart() + 1, icon.end - 1, name);
    else target.say('check', icon, icon.text, 'no icon here: the question is asked without one');
  }

  const anchor = found.get('target');
  if (anchor) {
    if (target.plan.popup) {
      target.say('check', anchor, 'target', 'it is asked beside this; take it out for a dialog');
    } else drop(anchor, object, target);
  }

  for (const name of ['acceptVisible', 'rejectVisible']) {
    const node = value(name);
    if (node?.kind === ts.SyntaxKind.FalseKeyword) {
      target.say('todo', node, name, 'the question has both buttons here');
    }
  }
  const position = found.get('position');
  if (position) target.say('check', position, 'position', 'the question is in the middle here');

  const message = value('message');
  if (message && /<\w+[^>]*>/.test(message.getText())) {
    target.say('todo', message, 'message', 'its HTML is shown as text');
  }
  const reject = found.get('reject');
  const handler = value('reject') ?? reject;
  if (
    handler &&
    (ts.isArrowFunction(handler) ||
      ts.isFunctionExpression(handler) ||
      ts.isMethodDeclaration(handler)) &&
    handler.parameters.length
  ) {
    target.say('check', handler, 'reject', 'closing the question is REJECT too, never CANCEL');
  }
}

function dialog(object: typescript.ObjectLiteralExpression, target: CallTarget): void {
  const found = members(target.ts, object);
  for (const name of ['footer', 'templates', 'maximizable']) {
    const property = found.get(name);
    if (property && !/:\s*(false|undefined|null)$/.test(property.getText())) {
      target.say('todo', property, name, 'dialogs have no counterpart for it');
    }
  }
  for (const name of [...DIALOG_LOOKS, 'position']) if (found.has(name)) target.look(name);
}

/** Takes a property out of an object, with its comma and the line it was alone on. */
function drop(
  property: typescript.ObjectLiteralElementLike,
  object: typescript.ObjectLiteralExpression,
  { text, replace }: CallTarget,
): void {
  const comma = /^\s*,/.exec(text.slice(property.end))?.[0].length ?? 0;
  let end = property.end + comma;
  let start = property.getStart();
  const before = /\r?\n[ \t]*$/.exec(text.slice(object.getStart(), start));
  if (before && /^[ \t]*(\r?\n|\/\/|})/.test(text.slice(end))) start -= before[0].length;
  else end += /^[ \t]*/.exec(text.slice(end))?.[0].length ?? 0;
  replace(start, end, '');
}
