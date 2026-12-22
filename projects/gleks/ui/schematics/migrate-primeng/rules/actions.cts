import type { Attr } from '../attrs.cjs';
import type { El } from '../element.cjs';
import { common, focusEvents, size } from '../fields.cjs';
import { iconName } from '../icons.cjs';
import { severity } from '../severity.cjs';

/** An icon given as a class list: drawn by `gog-icon` when there is one, kept as `<i>` when not. */
export function iconMarkup(el: El, attr: Attr | undefined): string {
  if (!attr) return '';
  const value = el.is.literal(attr);
  if (value !== undefined) {
    const classes = String(value).trim();
    if (!classes) return '';
    const name = iconName(classes);
    if (!name) return `<i class="${classes}" aria-hidden="true"></i>`;
    el.use('icon', 'GogIconComponent');
    return `<gog-icon name="${name}" />`;
  }
  const expression = el.is.expression(attr);
  const { text, complete } = el.is.mapStrings(expression, iconName);
  if (complete && text !== expression) {
    el.use('icon', 'GogIconComponent');
    return `<gog-icon [name]="${text.replaceAll('"', '&quot;')}" />`;
  }
  return `<i [class]="${expression.replaceAll('"', '&quot;')}" aria-hidden="true"></i>`;
}

/** A string input as content: text stays text, an expression becomes an interpolation. */
export function asContent(el: El, attr: Attr | undefined): string {
  if (!attr) return '';
  if (attr.kind === 'static') return attr.value ?? '';
  const value = el.is.literal(attr);
  return typeof value === 'string' ? value : `{{ ${(attr.value ?? '').trim()} }}`;
}

/** The look a button has, from its inputs and from the `p-button-*` classes they came from. */
function look(el: El): void {
  const { attrs, is } = el;
  const classes = attrs.classes();
  const drop = new Set<string>();
  const legacy = (name: string): boolean => {
    const found = classes.includes(`p-button-${name}`);
    if (found) drop.add(`p-button-${name}`);
    return found;
  };
  const flat = attrs.take('text');
  const outlined = attrs.take('outlined');
  const link = attrs.take('link');
  const variant = attrs.take('variant');
  const named = String(is.literal(variant) ?? '');

  if (!attrs.has('severity')) {
    const found = ['success', 'info', 'warning', 'danger', 'secondary', 'help', 'contrast'].find(
      legacy,
    );
    if (found) attrs.set('severity', found);
  }
  if (!attrs.has('size')) {
    if (legacy('sm')) attrs.set('size', 'small');
    else if (legacy('lg')) attrs.set('size', 'large');
  }
  for (const name of ['rounded', 'raised', 'icon-only', 'plain']) legacy(name);

  const ghost =
    is.isOn(flat) ||
    is.isOn(link) ||
    ['text', 'link'].includes(named) ||
    legacy('text') ||
    legacy('link');
  const outline = is.isOn(outlined) || named === 'outlined' || legacy('outlined');
  const plain = ['secondary', 'contrast', 'help'].includes(
    String(is.literal(attrs.get('severity'))),
  );
  if (plain) attrs.take('severity');

  // Only one of these is ever bound to an expression in practice; the rest are constants.
  const dynamic = (
    [
      [flat, 'ghost'],
      [outlined, 'outline'],
      [link, 'ghost'],
    ] as const
  ).find(([attr]) => attr?.kind === 'input' && is.literal(attr) === undefined);
  const fallback = ghost ? 'ghost' : outline ? 'outline' : plain ? 'secondary' : 'primary';
  if (dynamic) {
    attrs.bind('variant', `${dynamic[0]?.value} ? '${dynamic[1]}' : '${fallback}'`);
  } else if (variant?.kind === 'input' && is.literal(variant) === undefined) {
    const mapped = is.mapStrings(variant.value ?? '', (value) =>
      value === 'outlined' ? 'outline' : 'ghost',
    );
    attrs.bind('variant', mapped.text);
    if (!mapped.complete) el.todo('[variant] takes primary, secondary, outline or ghost here');
  } else if (fallback !== 'primary') attrs.set('variant', fallback);

  if (attrs.has('severity')) severity(el, 'severity', 'accent');
  if (drop.size) attrs.setClasses(classes.filter((name) => !drop.has(name) && name !== 'p-button'));
  el.dropLooks('raised', 'rounded', 'plain');
}

/** What `icon`, `label` and `badge` drew, as content. */
function content(el: El): string {
  const { attrs, is } = el;
  const label = asContent(el, attrs.take('label'));
  const icon = iconMarkup(el, attrs.take('icon'));
  const slot = el.takeSlot('icon');
  const position = String(is.literal(attrs.take('iconPos')) ?? 'left');
  if (position === 'top' || position === 'bottom') el.check(`the icon stood at the ${position}`);
  const badge = attrs.take('badge');
  const badgeSeverity = attrs.take('badgeSeverity');
  el.dropLooks('badgeClass', 'badgeStyleClass');

  const first = slot ? slot.inner().trim() : icon;
  const parts = position === 'right' ? [label, first] : [first, label];
  if (badge) {
    el.use('badge', 'GogBadgeComponent');
    const value = badge.kind === 'static' ? `value="${badge.value}"` : `[value]="${badge.value}"`;
    const tone = String(is.literal(badgeSeverity) ?? 'neutral').replace(/^warn$/, 'warning');
    parts.push(
      `<gog-badge ${value} variant="${tone === 'secondary' ? 'neutral' : tone}" size="sm" />`,
    );
  }
  const inner = el.inner();
  const made = parts.filter(Boolean).join(' ');
  if (!made) return inner;
  return inner.trim() ? `${made}${/^\s/.test(inner) ? '' : ' '}${inner}` : made;
}

/** Names a button that only shows an icon after its tooltip, which is all it had to say. */
function nameIconButton(el: El, inner: string, bound: 'ariaLabel' | 'attr.aria-label'): void {
  const { attrs } = el;
  if (['ariaLabel', 'aria-label', 'attr.aria-label'].some((name) => attrs.has(name))) return;
  const text = inner
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(gog-icon|i|span|svg)\b[^>]*>|<\/\w[\w-]*>/g, '');
  if (text.trim()) return;
  const tooltip = attrs.get('gogTooltip') ?? attrs.get('matTooltip') ?? attrs.get('title');
  if (!tooltip) {
    el.check('a button with an icon and no text: give it an ariaLabel');
    return;
  }
  if (tooltip.kind === 'static')
    attrs.set(bound === 'ariaLabel' ? bound : 'aria-label', tooltip.value);
  else attrs.bind(bound, tooltip.value ?? '');
}

/** `<p-button>` → `<gog-button>`, or `<a gogButton>` when it navigates. */
export function button(el: El): string | null {
  const { attrs } = el;
  common(el);
  look(el);
  size(el);
  el.dropLooks('loadingIcon', 'buttonProps', 'tabindex');
  attrs.take('tabindex');
  const loading = attrs.get('loading');
  const inner = content(el);

  if (['routerLink', 'href'].some((name) => attrs.has(name))) {
    if (loading) el.dropFeatures('loading');
    if (attrs.has('disabled')) el.dropFeatures('disabled');
    attrs.take('type');
    const click = attrs.takeEvent('onClick');
    if (click) attrs.on('click', click.value ?? '');
    const name = attrs.rename('ariaLabel', 'aria-label');
    if (name?.kind === 'input') name.name = 'attr.aria-label';
    nameIconButton(el, inner, 'attr.aria-label');
    attrs.list.unshift({ kind: 'static', name: 'gogButton', value: null, space: ' ' });
    el.use('button', 'GogButtonDirective');
    return el.emit('a', inner);
  }

  const click = attrs.takeEvent('onClick');
  if (click) attrs.on('gogClick', click.value ?? '');
  attrs.rename('aria-label', 'ariaLabel');
  attrs.rename('attr.aria-label', 'ariaLabel');
  for (const [from, to] of [
    ['attr.aria-expanded', 'ariaExpanded'],
    ['attr.aria-pressed', 'ariaPressed'],
    ['attr.aria-controls', 'ariaControls'],
    ['attr.aria-current', 'ariaCurrent'],
  ]) {
    attrs.rename(from, to);
  }
  if (attrs.has('pRipple')) {
    attrs.take('pRipple');
    attrs.set('ripple');
  }
  focusEvents(el);
  nameIconButton(el, inner, 'ariaLabel');
  el.leftoverSlots();
  el.use('button', 'GogButtonComponent');
  return el.emit('gog-button', inner);
}

/** `<button pButton>` and `<a pButton>` → `gogButton`, and a whole `gog-button` when it loads. */
export function buttonDirective(el: El): string | null | undefined {
  const { attrs } = el;
  if (!attrs.has('pButton')) return undefined;
  attrs.take('pButton');
  if (el.node.name === 'button' && attrs.has('loading')) {
    const click = attrs.takeEvent('click');
    if (click) attrs.on('gogClick', click.value ?? '');
    return button(el);
  }
  common(el);
  look(el);
  size(el);
  el.dropLooks('loadingIcon', 'buttonProps');
  if (attrs.has('loading')) el.dropFeatures('loading');
  if (attrs.has('pRipple')) {
    attrs.take('pRipple');
    attrs.set('ripple');
  }
  for (const child of el.elements()) {
    child.attrs.take('pButtonLabel');
    child.attrs.take('pButtonIcon');
  }
  const inner = content(el);
  nameIconButton(el, inner, 'attr.aria-label');
  attrs.list.unshift({ kind: 'static', name: 'gogButton', value: null, space: ' ' });
  el.use('button', 'GogButtonDirective');
  return el.emit(el.node.name, inner);
}

/** `pTooltip` and its inputs, on any element. */
export function tooltip(el: El): void {
  const { attrs } = el;
  if (!attrs.has('pTooltip')) return;
  // Written twice, the bound one was the one that counted.
  for (const name of ['showDelay', 'hideDelay', 'tooltipPosition']) {
    const twice = attrs.list.filter((a) => a.name === name);
    if (twice.length > 1) attrs.remove(twice.find((a) => a.kind === 'static') ?? twice[0]);
  }
  attrs.rename('pTooltip', 'gogTooltip');
  attrs.rename('tooltipPosition', 'gogTooltipPosition');
  el.number('showDelay', 'gogTooltipShowDelay');
  el.number('hideDelay', 'gogTooltipHideDelay');
  attrs.rename('tooltipDisabled', 'gogTooltipDisabled');
  attrs.rename('tooltipStyleClass', 'gogTooltipClass');
  if (attrs.has('escape') && !el.is.isOn(attrs.get('escape'))) {
    attrs.take('escape');
    el.todo('the tooltip held HTML: give gogTooltip an <ng-template> instead of a string');
  }
  attrs.take('escape');
  el.dropLooks('positionStyle', 'tooltipZIndex', 'fitContent', 'positionTop', 'positionLeft');
  el.dropFeatures('tooltipOptions', 'tooltipEvent', 'life', 'autoHide', 'showOnEllipsis');
  attrs.take('hideOnEscape');
  el.use('tooltip', 'GogTooltipDirective');
  el.template.report.count('pTooltip');
}

/** `pRipple` on the app's own markup. */
export function ripple(el: El): string | null | undefined {
  const { attrs } = el;
  if (!attrs.has('pRipple') || el.tag.startsWith('p-') || attrs.has('pButton')) return undefined;
  attrs.rename('pRipple', 'gogRipple');
  el.use('ripple', 'GogRippleDirective');
  return el.emit(el.node.name);
}

/** `<i class="pi pi-check">` → `<gog-icon name="check">`, with any other class kept. */
export function icon(el: El): string | null | undefined {
  if (el.node.name !== 'i' && el.node.name !== 'span') return undefined;
  const { attrs } = el;
  const classes = attrs.classes();
  if (!classes.includes('pi') || el.node.children.length) return undefined;
  const glyphs = classes.filter((name) => name.startsWith('pi-') && name !== 'pi-fw');
  const name = iconName(glyphs.join(' '));
  if (!name || attrs.has('ngClass') || attrs.list.some((a) => a.name.startsWith('class.pi'))) {
    return undefined;
  }
  attrs.setClasses(classes.filter((c) => c !== 'pi' && !c.startsWith('pi-')));
  attrs.take('aria-hidden');
  attrs.list.unshift({ kind: 'static', name: 'name', value: name, space: ' ' });
  el.use('icon', 'GogIconComponent');
  return el.emit('gog-icon', '');
}

/** `<p-togglebutton>` → a `gog-button` that is pressed or not, filled while it is. */
export function toggleButton(el: El): string | null {
  const { attrs, is, template } = el;
  const model = attrs.get('ngModel');
  if (!model || model.kind === 'static') {
    return el.stuck('gog-button with [ariaPressed]: a reactive form needs its value set by hand');
  }
  attrs.remove(model);
  common(el);
  size(el);
  const path = (model.value ?? '').trim();
  const signal = model.kind === 'both' && template.signals.has(path);
  const now = signal ? `${path}()` : is.isSimple(path) || is.isCall(path) ? path : `(${path})`;
  if (model.kind === 'both') {
    attrs.on('gogClick', signal ? `${path}.set(!${now})` : `${path} = !${now}`);
  }
  // By the time a second statement runs, a two-way value has changed already.
  const next = model.kind === 'both' ? now : `!${now}`;
  const changed = attrs.takeEvent('ngModelChange');
  if (changed) attrs.on('gogClick', is.rename(changed.value ?? '', '$event', next));
  const event = attrs.takeEvent('onChange');
  if (event) {
    const statement = is.mapEvent(
      event.value ?? '',
      { checked: next, originalEvent: '$event' },
      `{ checked: ${next} }`,
    );
    if (statement === null) el.todo(`(onChange)="${event.value}": (gogClick) has the mouse event`);
    else attrs.on('gogClick', statement);
  }
  for (const name of ['ngModelOptions', 'inputId', 'tabindex', 'allowEmpty', 'name'])
    attrs.take(name);
  for (const name of ['aria-label', 'attr.aria-label']) attrs.rename(name, 'ariaLabel');
  attrs.bind('ariaPressed', now);
  attrs.bind('variant', `${now} ? 'primary' : 'outline'`);

  const either = (on: string, off: string): string =>
    on === off ? on : `@if (${now}) {${on}} @else {${off}}`;
  const label = (name: string, fallback: string): string =>
    attrs.has(name) ? asContent(el, attrs.take(name)).trim() : fallback;
  const text = either(label('onLabel', 'Yes'), label('offLabel', 'No'));
  const icon = either(iconMarkup(el, attrs.take('onIcon')), iconMarkup(el, attrs.take('offIcon')));
  const right = is.literal(attrs.take('iconPos')) === 'right';
  el.leftoverSlots();
  el.use('button', 'GogButtonComponent');
  const inner = (right ? [text, icon] : [icon, text]).filter(Boolean).join(' ');
  nameIconButton(el, inner, 'ariaLabel');
  return el.emit('gog-button', inner);
}
