import type * as ng from '@angular/compiler';
import type { Attr } from '../attrs.cjs';
import type { El } from '../element.cjs';
import { quote } from '../expressions.cjs';
import { common } from '../fields.cjs';
import { iconName } from '../icons.cjs';
import { asContent } from './actions.cjs';

/** The content of a tag that goes away, in a `<div>` when it had attributes of its own. */
export function unwrapped(el: El): string {
  common(el);
  const inner = el.inner();
  return el.attrs.list.length ? `<div${el.attrs}>${inner}</div>` : inner;
}

/** The whitespace the line an element starts on begins with. */
export function indentOf(el: El): string {
  const before = el.template.source.slice(0, el.node.startSourceSpan.start.offset);
  return /^[ \t]*/.exec(before.slice(before.lastIndexOf('\n') + 1))?.[0] ?? '';
}

/** Stacks blocks of markup at the indent of the element they go into. */
export function stack(el: El, ...blocks: (string | null | undefined)[]): string {
  const indent = indentOf(el);
  const made = blocks.filter((block): block is string => !!block?.trim());
  if (!made.length) return '';
  return `${made.map((block) => `\n${indent}  ${block.trim()}`).join('')}\n${indent}`;
}

export function card(el: El): string {
  common(el);
  const { attrs } = el;
  attrs.set('variant', 'elevated');
  const title = attrs.take('header');
  const subtitle = attrs.take('subheader');
  const titleSlot = el.takeSlot('title');
  const subtitleSlot = el.takeSlot('subtitle');
  const header = el.takeSlot('header');
  const footer = el.takeSlot('footer');
  const content = el.takeSlot('content');
  el.leftoverSlots();

  const heading = title ? asContent(el, title) : titleSlot?.inner().trim();
  const under = subtitle ? asContent(el, subtitle) : subtitleSlot?.inner().trim();
  if (heading) el.use('card', 'GogCardHeaderDirective');
  if (header) el.use('card', heading ? 'GogCardMediaDirective' : 'GogCardHeaderDirective');
  if (footer) el.use('card', 'GogCardFooterDirective');
  el.use('card', 'GogCardComponent');
  const inner = el.inner();
  if (!heading && !under && !header && !footer && !content) return el.emit('gog-card', inner);
  return el.emit(
    'gog-card',
    stack(
      el,
      // The header template sat on top of the title, edge to edge, which is the media slot.
      header && `<div ${heading ? 'gogCardMedia' : 'gogCardHeader'}>${header.inner()}</div>`,
      heading && `<h3 gogCardHeader>${heading}</h3>`,
      under && (subtitle ? `<p>${under}</p>` : `<div>${under}</div>`),
      content?.inner(),
      inner,
      footer && `<div gogCardFooter>${footer.inner()}</div>`,
    ),
  );
}

/** `collapsed` is `open` the other way round. */
function collapsed(el: El): void {
  const { attrs, is } = el;
  const attr = attrs.take('collapsed');
  const changed = attrs.takeEvent('collapsedChange');
  if (attr) {
    const value = is.literal(attr);
    const expression = attr.value?.trim() ?? '';
    if (is.isOn(attr)) attrs.bind('open', 'false');
    else if (value === undefined && attr.kind === 'both') {
      const signal = el.template.signals.has(expression);
      attrs.bind('open', `!${signal ? `${expression}()` : wrap(el, expression)}`);
      attrs.on('openChange', signal ? `${expression}.set(!$event)` : `${expression} = !$event`);
    } else if (value === undefined) attrs.bind('open', `!${wrap(el, expression)}`);
  }
  if (changed) attrs.on('openChange', is.rename(changed.value ?? '', '$event', '!$event'));
  for (const name of ['onBeforeToggle', 'onAfterToggle']) {
    const event = attrs.takeEvent(name);
    if (!event) continue;
    attrs.on('openChange', is.rename(event.value ?? '', '$event', '{ collapsed: !$event }'));
  }
}

const wrap = (el: El, expression: string): string =>
  el.is.isSimple(expression) ? expression : `(${expression})`;

/** `p-panel` and `p-fieldset`, which are one component here. */
export function panel(el: El): string {
  const { attrs } = el;
  common(el);
  attrs.rename('toggleable', 'collapsible');
  collapsed(el);
  el.dropLooks('iconPos', 'toggleButtonProps');
  el.dropFeatures('toggler', 'showHeader');
  const title = attrs.take('header') ?? attrs.take('legend');
  const header = el.takeSlot('header');
  const footer = el.takeSlot('footer');
  const content = el.takeSlot('content');
  for (const name of ['collapseicon', 'expandicon', 'toggleicon', 'headericons']) {
    if (el.takeSlot(name)) el.template.report.look(`#${name}`);
  }
  el.leftoverSlots();
  const heading = header ? header.inner().trim() : asContent(el, title);
  if (heading) el.use('panel', 'GogPanelHeaderDirective');
  if (footer) el.use('panel', 'GogPanelFooterDirective');
  el.use('panel', 'GogPanelComponent');
  // A heading cannot hold a block: markup from a template goes into a plain element.
  const level = header && header.text() === null ? 'div' : 'h3';
  const inner = el.inner();
  if (!heading && !footer && !content) return el.emit('gog-panel', inner);
  return el.emit(
    'gog-panel',
    stack(
      el,
      heading && `<${level} gogPanelHeader>${heading}</${level}>`,
      content?.inner(),
      inner,
      footer && `<div gogPanelFooter>${footer.inner()}</div>`,
    ),
  );
}

// --- Accordion ----------------------------------------------------------------

export function accordion(el: El): string | null {
  const { attrs, is } = el;
  const panels = el.descendants().filter((child) => child.tag === 'p-accordionpanel');
  const odd = panels.some(
    (panel) =>
      panel.elements().filter((c) => c.tag === 'p-accordionheader').length !== 1 ||
      panel.elements().filter((c) => c.tag === 'p-accordioncontent').length > 1,
  );
  if (!panels.length || odd) {
    return el.stuck('its panels do not each hold one header and one content: convert it by hand');
  }
  common(el);
  const multiple = attrs.take('multiple');
  const multi = multiple && !is.isOff(multiple);
  if (multi) attrs.put(multiple.kind, 'multi', multiple.value);
  const value = attrs.get('value');
  if (multi && value) {
    const expression = value.value?.trim();
    attrs.remove(value);
    const empty = value.kind === 'input' && expression === '[]';
    if (!empty)
      el.todo(`the open panels were [value]="${expression}": [(openIds)] takes a Set of ids`);
  } else attrs.rename('value', 'openId');
  const changed = attrs.takeEvent('valueChange');
  if (changed) attrs.on(multi ? 'openIdsChange' : 'openIdChange', changed.value ?? '');
  el.dropLooks('expandIcon', 'collapseIcon', 'selectOnFocus');
  for (const name of ['onOpen', 'onClose']) {
    const event = attrs.takeEvent(name);
    if (event) el.todo(`(${name})="${event.value}": (gogToggle) has the id and whether it opened`);
  }
  el.use('accordion', 'GogAccordionComponent');
  for (const panel of panels) panel.template.allowed.add(panel);
  return el.emit('gog-accordion');
}

export function accordionPanel(el: El): string | null {
  if (!el.template.allowed.has(el)) return null;
  const { attrs } = el;
  common(el);
  attrs.rename('value', 'panelId');
  const header = el.elements().find((child) => child.tag === 'p-accordionheader');
  const content = el.elements().find((child) => child.tag === 'p-accordioncontent');
  header?.omit();
  content?.omit();
  el.use('accordion', 'GogAccordionPanelComponent');

  let top = '';
  let chevron = '';
  if (header) {
    const icon = header.takeSlot('toggleicon');
    if (icon) {
      el.use('accordion', 'GogAccordionChevronDirective');
      const open = icon.variable('active');
      const vars = open ? ` let-${open}="open"` : '';
      chevron = `<ng-template gogAccordionChevron${vars}>${icon.inner()}</ng-template>`;
    }
    const text = header.attrs.list.length ? null : header.text();
    if (text) attrs.set('title', text);
    else {
      el.use('accordion', 'GogAccordionHeaderDirective');
      top = `<ng-template gogAccordionHeader>${unwrapped(header)}</ng-template>`;
    }
  }
  return el.emit(
    'gog-accordion-panel',
    stack(el, top, chevron, content && unwrapped(content), el.inner()),
  );
}

// --- Tabs ---------------------------------------------------------------------

interface TabParts {
  tab: El;
  value: string | number;
  panel?: El;
  /** The `@if` a panel was in, which moves inside the tab. */
  condition?: string;
}

/** The tabs with their panels, when the template says outright which belong together. */
function pairTabs(el: El): TabParts[] | string {
  const { template, is } = el;
  const [list, panels] = ['p-tablist', 'p-tabpanels'].map((tag) =>
    el.elements().find((child) => child.tag === tag),
  );
  if (!list) return 'it has no <p-tablist> of its own';
  const parts: TabParts[] = [];
  for (const node of template.significant(list.node.children)) {
    const tab = template.isElement(node) ? template.el(node) : null;
    if (tab?.tag !== 'p-tab') return 'its list holds something besides tabs';
    if (tab.attrs.structural())
      return 'a tab is behind a condition, and a tab here is known by its position';
    const value = is.literal(tab.attrs.get('value'));
    if (value === undefined || typeof value === 'boolean')
      return 'a tab has a value known only at runtime';
    parts.push({ tab, value });
  }
  const nodes = panels ? template.significant(panels.node.children) : [];
  for (const [i, node] of nodes.entries()) {
    let found: ng.Node = node;
    let condition: string | undefined;
    if (template.isBlock(node) && node.name === 'if') {
      const next = nodes[i + 1];
      if (next && template.isBlock(next) && next.name.startsWith('else'))
        return 'a panel is in an @else';
      const inside = template.significant(node.children);
      if (inside.length !== 1) return 'a panel is inside a block with something else';
      [found] = inside;
      condition = node.parameters.map((p) => p.expression).join('; ');
    }
    const panel = template.isElement(found) ? template.el(found) : null;
    if (panel?.tag !== 'p-tabpanel' || panel.attrs.structural()) {
      return 'a panel is behind a condition';
    }
    const value = is.literal(panel.attrs.get('value'));
    const part = parts.find((p) => String(p.value) === String(value));
    if (!part || part.panel) return 'a panel does not match one tab';
    part.panel = panel;
    part.condition = condition;
  }
  return parts;
}

/** `value` as `activeIndex`: the active one is a position here and one of these values there. */
export function activeIndex(el: El, all: readonly (string | number)[]): void {
  const { attrs, is, template } = el;
  const byPosition = all.every((value, i) => value === i);
  const values = `[${all.map((value) => (typeof value === 'number' ? value : quote(value))).join(', ')}]`;
  const at = (expression: string): string =>
    byPosition ? expression : `${values}.indexOf(${expression})`;
  const back = byPosition ? '$event' : `${values}[$event]`;
  const value = attrs.take('value');
  const given = is.literal(value);
  if (value && given !== undefined) {
    const index = all.findIndex((one) => String(one) === String(given));
    if (index > 0) attrs.bind('activeIndex', String(index));
  } else if (value) {
    const expression = value.value?.trim() ?? '';
    const signal = value.kind === 'both' && template.signals.has(expression);
    attrs.bind('activeIndex', at(signal ? `${expression}()` : expression));
    if (value.kind === 'both') {
      attrs.on(
        'activeIndexChange',
        signal ? `${expression}.set(${back})` : `${expression} = ${back}`,
      );
    }
  }
  const changed = attrs.takeEvent('valueChange');
  if (changed) attrs.on('activeIndexChange', is.rename(changed.value ?? '', '$event', back));
}

export function tabs(el: El): string | null {
  const parts = pairTabs(el);
  if (typeof parts === 'string') return el.stuck(`${parts}: convert it by hand`);
  const { attrs, is, template } = el;
  common(el);
  const lazy = attrs.take('lazy');
  el.dropLooks('scrollable', 'showNavigators', 'selectOnFocus');
  attrs.take('tabindex');

  activeIndex(
    el,
    parts.map(({ value }) => value),
  );

  const heads = parts.map(({ tab }) => tabHead(tab));
  const custom = heads.some((head) => head === null);
  const blocks = parts.map(({ tab, panel, condition }, i) => {
    const head = heads[i];
    const own = panel?.attrs ?? tab.attrs;
    if (panel) common(panel);
    const eager = !(lazy && !is.isOff(lazy)) && is.isOff(panel?.attrs.get('lazy'));
    for (const name of ['value', 'lazy']) own.take(name);
    if (!panel) tab.attrs.list.length = 0;
    const put: Attr[] = [];
    if (head) put.push(...head);
    const disabled = tab.attrs.get('disabled');
    if (disabled) put.push(disabled);
    own.list.unshift(...put.map((a) => ({ ...a, space: ' ' })));
    let inner = panel?.inner() ?? '';
    if (condition) inner = `@if (${condition}) {${inner}}`;
    if (!eager && inner.trim()) {
      el.use('tabs', 'GogTabContentDirective');
      inner = `<ng-template gogTabContent>${inner}</ng-template>`;
    }
    return `<gog-tab${own}>${inner}</gog-tab>`;
  });
  let header = '';
  if (custom) {
    el.use('tabs', 'GogTabHeaderDirective');
    const cases = parts.map(({ tab }, i) => `@case (${i}) {${tab.inner()}}`).join('\n');
    header = `<ng-template gogTabHeader let-tabIndex="index">@switch (tabIndex) {\n${cases}\n}</ng-template>`;
  }
  el.use('tabs', 'GogTabsComponent', 'GogTabComponent');
  return el.emit('gog-tabs', stack(el, header, ...blocks));
}

/** A tab's text, and the icon in front of it; `null` when its header holds more than that. */
function tabHead(tab: El): Attr[] | null {
  const { template } = tab;
  const nodes = template.significant(tab.node.children);
  const [first] = nodes;
  let icon: string | null = null;
  if (first && template.isElement(first) && first.name === 'i') {
    const el = template.el(first);
    if (el.attrs.list.length === 1) icon = iconName(el.attrs.classes().join(' '));
  }
  const text = template.textOf(icon ? nodes.slice(1) : nodes);
  if (!text) return null;
  const head: Attr[] = [{ kind: 'static', name: 'label', value: text, space: ' ' }];
  if (icon) head.push({ kind: 'static', name: 'iconName', value: icon, space: ' ' });
  return head;
}
