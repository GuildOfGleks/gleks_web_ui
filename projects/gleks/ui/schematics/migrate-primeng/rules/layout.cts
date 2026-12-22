import type * as ng from '@angular/compiler';
import type { El } from '../element.cjs';
import { quote } from '../expressions.cjs';
import { common } from '../fields.cjs';
import { activeIndex, indentOf, stack } from './surfaces.cjs';

// --- Splitter -------------------------------------------------------------------

/** `<p-splitter>` → `<gog-splitter>`, its panel templates as panes. */
export function splitter(el: El): string | null {
  const { attrs, is, template } = el;
  const panels = template.significant(el.node.children).map((node) => {
    const child = template.isElement(node) ? template.el(node) : null;
    if (child?.tag === 'p-splitterpanel') return child;
    const slot = child?.slotName() === 'panel' || child?.attrs.has('pTemplate');
    return child?.tag === 'ng-template' && slot ? child : null;
  });
  if (!panels.length || panels.some((panel) => !panel || panel.attrs.structural())) {
    return el.stuck('it holds something besides its panels: convert it by hand');
  }

  common(el);
  const layout = attrs.rename('layout', 'orientation');
  if (layout && is.literal(layout) === 'horizontal') attrs.remove(layout);
  attrs.rename('panelSizes', 'sizes');
  const least = attrs.take('minSizes');
  const sizes = /^\[([\d.,\s]*)\]$/.exec(least?.value?.trim() ?? '')?.[1].split(',');
  if (least && !sizes) {
    el.todo(`minSizes was ${least.value}: minSize is on each pane here, as a length ("20%")`);
  }
  const ended = attrs.takeEvent('onResizeEnd');
  if (ended) {
    const statement = is.mapEvent(ended.value ?? '', { sizes: '$event' }, '{ sizes: $event }');
    if (statement !== null) attrs.on('sizesChange', statement);
    else el.todo(`(onResizeEnd)="${ended.value}": (sizesChange) has the sizes alone`);
  }
  el.dropLooks('gutterSize', 'step');
  el.dropFeatures('onResizeStart', 'stateKey');
  attrs.take('stateStorage');
  el.check('a splitter draws no border of its own, and a pane scrolls what does not fit in it');
  el.use('splitter', 'GogSplitterComponent', 'GogSplitterPaneComponent');

  const panes = panels.map((panel, i) => {
    if (!panel) return '';
    const own = panel.attrs;
    own.take('pTemplate');
    for (const ref of own.refs()) if (ref.name === 'panel') own.remove(ref);
    common(panel);
    const size = Number(sizes?.[i]);
    if (size > 0) own.set('minSize', `${size}%`);
    panel.converted = true;
    return `<gog-splitter-pane${own}>${panel.inner()}</gog-splitter-pane>`;
  });
  return el.emit('gog-splitter', stack(el, ...panes));
}

// --- Stepper --------------------------------------------------------------------

interface Step {
  value: number;
  /** The entry of `steps` it becomes. */
  data: string;
}

interface StepPanel {
  panel: El;
  /** `null` for a panel with nothing in it. */
  content: El | null;
  index: number;
}

/** The elements of a list, or `null` when there is anything else in it. */
function only(el: El, tag: string): El[] | null {
  const { template } = el;
  const found = template
    .significant(el.node.children)
    .map((node: ng.Node) => (template.isElement(node) ? template.el(node) : null));
  const all = found.every((child) => child?.tag === tag && !child.attrs.structural());
  return all ? (found as El[]) : null;
}

function readSteps(list: El): Step[] | string {
  const { is } = list;
  const steps: Step[] = [];
  const found = only(list, 'p-step');
  if (!found) return 'its list holds something besides steps';
  for (const step of found) {
    const value = is.literal(step.attrs.get('value'));
    if (value === undefined || value === '' || !Number.isFinite(Number(value))) {
      return 'a step has a value known only at runtime';
    }
    const label = step.text();
    if (!label) return 'a step holds more than text, and a label is a string here';
    if (step.attrs.list.some((a) => a.kind === 'output' || a.name.startsWith('i18n'))) {
      return 'a step has a handler or a translation of its own';
    }
    const disabled = step.attrs.get('disabled');
    const text = is.expression({ kind: 'static', name: 'label', value: label, space: ' ' });
    const off = !disabled || is.isOff(disabled) ? '' : `, disabled: ${on(step, 'disabled')}`;
    steps.push({ value: Number(value), data: `{ label: ${text}${off} }` });
  }
  return steps.length ? steps : 'it has no steps';
}

const on = (el: El, name: string): string => {
  const attr = el.attrs.get(name);
  return el.is.isOn(attr) ? 'true' : (attr?.value?.trim() ?? '');
};

/**
 * The calls of `activateCallback` in a panel, as the handlers they are in. `null` when it is read
 * anywhere else, where there is no telling what for.
 */
function callbackUses(content: El, name: string): { value: string | null }[] | null {
  const { template } = content;
  const read = new RegExp(`(?<![\\w$.-])${name}(?![\\w$])`, 'g');
  const total = content.node.children.map((n) => template.raw(n).match(read)?.length ?? 0);
  const handlers = template
    .elementsIn(content.node.children)
    .flatMap((child) => child.attrs.list.filter((a) => a.kind === 'output'));
  const calls = handlers.flatMap(
    ({ value }) => value?.match(new RegExp(`(?<![\\w$.-])${name}\\([^()]*\\)`, 'g')) ?? [],
  );
  return calls.length === total.reduce((sum, n) => sum + n, 0) ? handlers : null;
}

function readPanels(list: El | undefined, steps: readonly Step[]): StepPanel[] | string {
  if (!list) return [];
  const found = only(list, 'p-steppanel');
  if (!found) return 'its panels hold something besides panels, or one behind a condition';
  const out: StepPanel[] = [];
  for (const panel of found) {
    const value = Number(panel.is.literal(panel.attrs.get('value')) ?? NaN);
    const index = steps.findIndex((step) => step.value === value);
    if (index < 0) return 'a panel does not match one step';
    const content = panel.slot('content') ?? null;
    if (content && (content.variable('value') || content.variable('active'))) {
      return 'a panel reads its own value or whether it is active';
    }
    const callback = content?.variable('activateCallback');
    if (content && callback && !callbackUses(content, callback)) {
      return 'activateCallback is used for more than a call in a handler';
    }
    out.push({ panel, content, index });
  }
  return out;
}

/** A name for the stepper that nothing in the template has. */
function freeName(el: El): string {
  const { source } = el.template;
  const before = source.slice(0, el.node.startSourceSpan.start.offset);
  const nth = before.match(/<p-stepper(?![\w-])/gi)?.length ?? 0;
  const base = nth ? `stepper${nth + 1}` : 'stepper';
  return new RegExp(`(?<![\\w-])${base}(?![\\w-])`).test(source) ? `${base}Ref` : base;
}

/**
 * `<p-stepper>` → `<gog-stepper>` and its panels after it. This library's stepper is the row of steps
 * alone, and holds the current one, so the panels read it off the stepper.
 */
export function stepper(el: El): string | null {
  const parts = el.template.significant(el.node.children);
  const list = el.elements().find((child) => child.tag === 'p-steplist');
  const panelList = el.elements().find((child) => child.tag === 'p-steppanels');
  const stuck = (why: string): null => el.stuck(`${why}: convert it by hand`);
  if (el.elements().some((child) => child.tag === 'p-stepitem')) {
    return stuck('its panels are between its steps, and gog-stepper draws the steps alone');
  }
  if (!list || parts.length !== (panelList ? 2 : 1)) {
    return stuck('it holds something besides one <p-step-list> and one <p-step-panels>');
  }
  const steps = readSteps(list);
  if (typeof steps === 'string') return stuck(steps);
  const panels = readPanels(panelList, steps);
  if (typeof panels === 'string') return stuck(panels);

  const { attrs, is, template } = el;
  common(el);
  const linear = attrs.take('linear');
  const values = steps.map(({ value }) => value);
  // What is about the steps goes to the stepper; the rest stays on an element around both.
  const outside = attrs.list.filter(
    (a) => !/^(value|valueChange|ariaLabel|aria-label)$/.test(a.name),
  );
  const [ref] = attrs.refs();
  if (ref && template.reads(ref.name)) {
    el.todo(`#${ref.name} is a gog-stepper now, with activeIndex: check what reads it`);
  }
  for (const attr of outside) attrs.remove(attr);
  const name = ref?.name ?? freeName(el);
  if (panels.length || ref) attrs.list.unshift({ kind: 'ref', name, value: null, space: ' ' });
  attrs.bind('steps', `[${steps.map(({ data }) => data).join(', ')}]`);
  attrs.rename('aria-label', 'ariaLabel');
  activeIndex(el, values);
  if (is.isOff(linear)) attrs.bind('linear', 'false');
  else {
    if (linear && !is.isOn(linear)) attrs.put(linear.kind, 'linear', linear.value);
    el.check('linear lets a reader back, and forward past the steps whose state is "complete"');
  }
  el.use('stepper', 'GogStepperComponent');

  for (const child of [list, panelList, ...list.elements()]) if (child) child.converted = true;
  const row = `<gog-stepper${attrs} />`;
  const blocks = panels.map(({ panel, content, index }) => {
    const callback = content?.variable('activateCallback');
    if (content && callback) {
      const call = new RegExp(`(?<![\\w$.-])${callback}\\(([^()]*)\\)`, 'g');
      for (const handler of callbackUses(content, callback) ?? []) {
        handler.value = (handler.value ?? '').replace(call, (_, to: string) => {
          const at = values.indexOf(Number(to));
          const next = to.trim() && at >= 0 ? at : `[${values.join(', ')}].indexOf(${to})`;
          return `${name}.activeIndex.set(${next})`;
        });
      }
    }
    panel.attrs.take('value');
    common(panel);
    panel.converted = true;
    // Hidden, not taken out: PrimeNG kept every panel, with what was typed in it.
    return `<div [hidden]="${name}.activeIndex() !== ${index}"${panel.attrs}>${content?.inner() ?? ''}</div>`;
  });

  attrs.list.length = 0;
  attrs.list.push(...outside.filter((a) => a.kind !== 'ref'));
  return el.emit('div', stack(el, row, ...blocks));
}

// --- Breadcrumb -----------------------------------------------------------------

/** `<p-breadcrumb>` that draws its own items: the template goes around a loop over the model. */
export function breadcrumb(el: El): string | null {
  const { attrs } = el;
  const item = el.slot('item');
  const model = attrs.get('model');
  if (!item || model?.kind !== 'input') {
    return el.stuck(
      `gog-breadcrumbs with <a *gogBreadcrumb [routerLink]="…"> in an @for over the items, or [items] with itemHref="url" when they have no routerLink`,
    );
  }
  item.omit();
  attrs.remove(model);
  common(el);
  const home = attrs.take('home');
  attrs.take('homeAriaLabel');
  el.dropFeatures('onItemClick');
  if (el.takeSlot('separator')) el.template.report.look('#separator');
  el.leftoverSlots();
  el.check('an item with visible: false is drawn: leave it out of the array');
  const name = item.variable() ?? 'item';
  const indent = indentOf(el);
  const crumb = `{\n${indent}    <ng-container *gogBreadcrumb>${item.inner().trim()}</ng-container>\n${indent}  }`;
  el.use('breadcrumbs', 'GogBreadcrumbsComponent', 'GogBreadcrumbDirective');
  return el.emit(
    'gog-breadcrumbs',
    stack(
      el,
      home && `@if (${home.value}; as ${name}) ${crumb}`,
      `@for (${name} of ${model.value}; track $index) ${crumb}`,
      el.inner(),
    ),
  );
}
