import type * as ng from '@angular/compiler';
import type { El } from '../element.cjs';
import { changeEvent, field } from '../fields.cjs';

/** One radio button with its text. */
interface Unit {
  radio: El;
  /** What goes when the group takes its place: the wrapper, or the button and its label. */
  nodes: readonly ng.Node[];
  text: string;
  /** What sat around it, or beside it, was laid out in a line. */
  inline: boolean;
  /** `@for (item of items)` around it. */
  loop?: { item: string; of: string };
}

/** Why a radio button stays, for those that do. */
const reasons = new WeakMap<El, string>();
const seen = new WeakSet<El>();

const WRAPPERS = new Set(['div', 'span', 'label', 'li', 'p', 'ng-container']);
const BINDINGS = ['ngModel', 'formControlName', 'formControl'];
const EVENTS = ['onClick', 'onChange'];

/** One that the label may have too: a click on either is a click on the group. */
const CLICK = 'click';

/** What the radio buttons of one group have in common. */
function modelOf(el: El): string | null {
  const attr = BINDINGS.map((name) => el.attrs.get(name)).find((found) => found);
  return attr ? `${attr.name} ${el.is.expression(attr)}` : null;
}

/** Runs before anything is written: a group stands where several elements stood. */
export function radioGroups(el: El): void {
  if (el.tag !== 'p-radiobutton' || seen.has(el)) return;
  const model = modelOf(el);
  const radios = model
    ? el.template.all().filter((o) => o.tag === el.tag && modelOf(o) === model)
    : [el];
  for (const radio of radios) seen.add(radio);
  const why = model ? group(radios) : 'it has no ngModel or form control';
  if (why) for (const radio of radios) reasons.set(radio, why);
}

export function radioButton(el: El): null {
  const why = reasons.get(el) ?? 'it is not one of a group';
  return el.stuck(`radio buttons are one gog-radio-group with [options] here, and ${why}`);
}

/** Puts a `gog-radio-group` where these stand, or says why it cannot. */
function group(radios: readonly El[]): string | null {
  const units: Unit[] = [];
  for (const radio of radios) {
    const unit = unitOf(radio);
    if (typeof unit === 'string') return unit;
    units.push(unit);
  }
  const [first] = units;
  const { radio: el, loop } = first;
  const { attrs, is, template } = el;
  if (units.length > 1 && units.some((unit) => unit.loop))
    return 'only some of these are in a loop';
  if (units.length === 1 && !loop) return 'the others are not in this template';

  const nodes = units.flatMap((unit) => unit.nodes);
  const around = template.significant(template.siblingsOf(nodes[0]));
  const from = around.indexOf(nodes[0]);
  if (nodes.some((node, i) => around[from + i] !== node)) return 'these do not stand side by side';

  const same = (name: string): boolean => {
    const read = (unit: Unit): string | null | undefined => unit.radio.attrs.event(name)?.value;
    return units.every((unit) => read(unit) === read(first));
  };
  if (![...EVENTS, CLICK].every(same)) return 'each has a handler of its own';

  let options: () => void;
  if (loop) {
    const { item, of } = loop;
    const own = new Set(['value', 'inputId', 'disabled', 'name', 'id']);
    const reads = attrs.list.some(
      (a) => a.kind !== 'static' && !own.has(a.name) && is.reads(a.value ?? '', item),
    );
    if (reads) return `more than its value reads "${item}"`;
    const value = attrs.get('value');
    const id = value && is.pathOf(is.expression(value), item);
    const said = /^\{\{([^{}]*)\}\}$/.exec(first.text)?.[1];
    const label = said && is.pathOf(said, item);
    if (!id || !label) {
      return `its value and text are not plain fields of "${item}": give the group a list of { id, label }`;
    }
    const off = attrs.get('disabled');
    const reason =
      off && is.reads(is.expression(off), item) ? is.pathOf(is.expression(off), item) : null;
    if (off && is.reads(is.expression(off), item) && !reason) {
      return `it is disabled by more than a field of "${item}"`;
    }
    options = () => {
      attrs.bind('options', of);
      if (label !== 'label') attrs.set('optionLabel', label);
      if (id !== 'id') attrs.set('optionValue', id);
      if (reason) {
        attrs.take('disabled');
        if (reason !== 'disabled') attrs.set('optionDisabled', reason);
      }
      const name = attrs.get('name');
      if (name && is.reads(is.expression(name), item)) attrs.take('name');
    };
  } else {
    if (units.some(({ radio }) => !radio.attrs.has('value'))) return 'one of these has no value';
    const disabled = units.map(({ radio }) => {
      const attr = radio.attrs.get('disabled');
      if (!attr || is.isOff(attr)) return null;
      return is.isOn(attr) ? 'true' : is.expression(attr);
    });
    const all = disabled.every((text) => text === disabled[0]);
    const list = units.map(({ radio, text }, i) => {
      const value = radio.attrs.get('value');
      const parts = [
        `id: ${value ? is.expression(value) : ''}`,
        `label: ${is.expression({ kind: 'static', name: '', value: text, space: '' })}`,
      ];
      if (!all && disabled[i]) parts.push(`disabled: ${disabled[i]}`);
      return `{ ${parts.join(', ')} }`;
    });
    options = () => {
      attrs.bind('options', `[${list.join(', ')}]`);
      if (!all) attrs.take('disabled');
    };
  }

  const parent = template.parentOf(nodes[0]);
  const classes = parent && template.isElement(parent) ? template.el(parent).attrs.classes() : [];
  const row =
    classes.some((name) => /^(inline-)?flex$/.test(name)) &&
    !classes.some((name) => /^flex-col/.test(name));

  for (const node of nodes.slice(1)) template.omit(node);
  for (const { radio } of units) radio.converted = true;
  template.replace(nodes[0], el, () => {
    options();
    for (const name of ['value', 'inputId', 'id']) attrs.take(name);
    field(el);
    for (const name of ['fullWidth', 'inputId', 'binary']) attrs.take(name);
    el.dropLooks('inputClass');
    for (const name of EVENTS) {
      const event = attrs.takeEvent(name);
      if (!event) continue;
      const statement = is.unwrapEvent(event.value ?? '', 'value');
      if (statement === null) el.todo(`(${name})="${event.value}": $event is the value here`);
      else attrs.on(changeEvent(el, 'valueChange'), statement);
    }
    if (row || first.inline) attrs.set('orientation', 'horizontal');
    if (!attrs.has('ariaLabel')) {
      el.check('a radio group needs a name: label, or ariaLabel for one that is not drawn');
    }
    el.use('radio-group', 'GogRadioGroupComponent');
    return el.emit('gog-radio-group', '');
  });
  return null;
}

function unitOf(radio: El): Unit | string {
  const { template } = radio;
  const { node } = radio;
  if (radio.attrs.structural()) return 'one of these is there only sometimes';
  const around = template.significant(template.siblingsOf(node));
  const parent = template.parentOf(node);
  const rest = around.filter((other) => other !== node);

  let nodes: readonly ng.Node[] = [];
  let text: string | null = null;
  let inline = true;
  const wrapped = parent && template.isElement(parent) ? template.el(parent) : null;
  if (wrapped && WRAPPERS.has(wrapped.node.name) && rest.length && textIn(rest)) {
    text = textIn(rest);
    nodes = [wrapped.node];
    inline = /^(span|label)$/.test(wrapped.node.name);
    const plain = wrapped.attrs.list.every(
      (a) => a.kind === 'static' || (a.kind === 'structural' && a.name === 'ngFor'),
    );
    if (!plain) return 'what is around one of these does something itself';
  } else {
    const at = around.indexOf(node);
    const id = radio.attrs.get('inputId');
    const beside = [around[at + 1], around[at - 1]].find((other) => {
      if (!other || !template.isElement(other) || other.name !== 'label') return false;
      const { attrs, is } = template.el(other);
      const given = attrs.get('for') ?? attrs.get('attr.for');
      return !!given && !!id && is.expression(given) === is.expression(id);
    });
    if (!beside) return 'one of these has no label beside it';
    text = textIn([beside]);
    nodes = around.indexOf(beside) > at ? [node, beside] : [beside, node];
  }
  if (!text) return 'the label of one is more than text';

  const loop = loopOf(radio, nodes);
  if (loop === false) return 'its @empty block has nowhere to go';
  return { radio, text, inline, ...(loop ?? { nodes }) };

  function textIn(of: readonly ng.Node[]): string | null {
    const [only] = of;
    if (of.length !== 1 || !template.isElement(only) || only.name !== 'label') {
      return template.textOf(of);
    }
    const label = template.el(only);
    const quiet = label.attrs.list.every(
      (a) =>
        a.kind === 'static' ||
        a.name === 'for' ||
        a.name === 'attr.for' ||
        (a.kind === 'output' && a.name === CLICK && a.value === radio.attrs.event(CLICK)?.value),
    );
    return quiet ? label.text() : null;
  }
}

/** The loop that repeats these nodes and nothing else, and what stands for it in the template. */
function loopOf(
  { template }: El,
  nodes: readonly ng.Node[],
): Pick<Unit, 'nodes' | 'loop'> | false | null {
  const read = (text: string): Unit['loop'] => {
    const found = /^\s*(?:let\s+)?([\w$]+)\s+of\s+([^;]+)/.exec(text);
    return found ? { item: found[1], of: found[2].trim() } : undefined;
  };
  const repeats = (node: ng.Node | null): Unit['loop'] => {
    if (!node || !template.isElement(node)) return undefined;
    const structural = template.el(node).attrs.structural();
    return structural?.name === 'ngFor' ? read(structural.value ?? '') : undefined;
  };
  const own = nodes.length === 1 ? repeats(nodes[0]) : undefined;
  if (own) return { nodes, loop: own };
  const parent = template.parentOf(nodes[0]);
  if (!parent) return null;
  const inside = template.significant(template.siblingsOf(nodes[0]));
  if (inside.length !== nodes.length) return null;
  if (template.isBlock(parent) && parent.name === 'for') {
    const siblings = template.significant(template.siblingsOf(parent));
    const next = siblings[siblings.indexOf(parent) + 1];
    if (next && template.isBlock(next) && next.name === 'empty') return false;
    return { nodes: [parent], loop: read(parent.parameters[0]?.expression ?? '') };
  }
  const loop = repeats(parent);
  return loop ? { nodes: [parent], loop } : null;
}
