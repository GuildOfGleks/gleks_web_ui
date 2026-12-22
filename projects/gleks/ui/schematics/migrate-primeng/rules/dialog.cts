import type { Attr } from '../attrs.cjs';
import type { El } from '../element.cjs';
import { common } from '../fields.cjs';
import { stack } from './surfaces.cjs';

/** Keys of a `[style]` object that are inputs here. */
type Sizes = Readonly<Record<string, string>>;
const WIDTHS: Sizes = {
  width: 'width',
  maxWidth: 'maxWidth',
  'max-width': 'maxWidth',
};

function sizes(el: El, inputs: Sizes): void {
  const { attrs, is, template } = el;
  const attr = attrs.take('style');
  if (!attr) return;
  if (attr.kind === 'static') {
    for (const part of (attr.value ?? '').split(';')) {
      const [name, value] = part.split(/:(.*)/).map((s) => s.trim());
      if (inputs[name]) attrs.set(inputs[name], value);
      else if (name) template.report.look(`style ${name}`);
    }
    return;
  }
  const object = is.object(attr.value ?? '');
  if (!object) {
    el.todo(`[style]="${attr.value}" sized it: ${Object.values(inputs)[0]} is an input here`);
    return;
  }
  for (const [name, value] of object) {
    const to = inputs[name];
    if (!to) {
      template.report.look(`style ${name}`);
      continue;
    }
    const literal = /^(['"`])([^'"`$]*)\1$/.exec(value);
    if (literal) attrs.set(to, literal[2]);
    else attrs.bind(to, value);
  }
}

/** `<p-dialog [(visible)]>` → `<gog-dialog [(open)]>`, its body built only while it is open. */
export function dialog(el: El): string | null {
  const { attrs, is, template } = el;
  const visible = attrs.get('visible');
  if (!visible) return el.stuck('it has no [visible]: gog-dialog is opened by [(open)]');
  if (el.slot('headless')) return el.stuck('a headless dialog is a component for DialogService');
  common(el);
  sizes(el, WIDTHS);

  const open = opening(el, visible);
  const maximize = attrs.takeEvent('onMaximize');
  if (maximize) {
    const statement = is.mapEvent(
      maximize.value ?? '',
      { maximized: '$event' },
      '{ maximized: $event }',
    );
    if (statement === null) {
      el.todo(`(onMaximize)="${maximize.value}": (maximizedChange) has the boolean alone`);
    } else attrs.on('maximizedChange', statement);
  }
  el.dropFeatures('onShow', 'onResizeInit', 'onResizeEnd', 'onDragEnd');

  const heading = titled(el);
  // PrimeNG's dialogs are not modal unless told to be; these are.
  const modal = attrs.take('modal');
  if (is.isOff(modal)) attrs.bind('modal', 'false');
  else if (modal && !is.isOn(modal)) attrs.bind('modal', modal.value ?? '');
  const mask = attrs.take('dismissableMask');
  if (mask && is.isOff(mask)) attrs.bind('closeOnBackdrop', 'false');
  else if (!mask && modal && !is.isOff(modal)) {
    el.check('a press on the backdrop closes it now: [closeOnBackdrop]="false" keeps it open');
  }
  const escape = attrs.take('closeOnEscape');
  if (escape && is.isOff(escape)) attrs.bind('closeOnEscape', 'false');
  attrs.take('appendTo');
  el.dropLooks(
    'resizable',
    'breakpoints',
    'position',
    'contentStyle',
    'contentStyleClass',
    'maskStyle',
    'maskStyleClass',
    'blockScroll',
    'minX',
    'minY',
    'keepInViewport',
    'closeIcon',
    'closeTabindex',
    'minimizeIcon',
    'maximizeIcon',
    'closeButtonProps',
    'maximizeButtonProps',
    'focusTrap',
    'focusOnShow',
    'rtl',
    'showHeader',
  );

  const body = contents(el, open, heading, 'gogDialogFooter');
  el.use('dialog', 'GogDialogComponent');
  if (body.includes(' gogDialogFooter>')) el.use('dialog', 'GogDialogFooterDirective');
  template.report.needsOutlet = true;
  return el.emit('gog-dialog', body);
}

const SIDES: Readonly<Record<string, string>> = {
  left: 'start',
  right: 'end',
  top: 'top',
  bottom: 'bottom',
};

/** `<p-drawer [(visible)]>`, and `p-sidebar`, its name before PrimeNG 18 → `<gog-drawer [(open)]>`. */
export function drawer(el: El): string | null {
  const { attrs, is, template } = el;
  const visible = attrs.get('visible');
  if (!visible) return el.stuck('it has no [visible]: gog-drawer is opened by [(open)]');
  if (el.slot('headless'))
    return el.stuck('gog-drawer always draws its panel: this one drew its own');
  const full = attrs.get('fullScreen');
  if (full && !is.isOff(full)) {
    return el.stuck('it filled the window: that is gog-dialog with [maximized]="true"');
  }
  attrs.take('fullScreen');
  const position = attrs.get('position');
  // PrimeNG's is on the left unless told; this one is at the end.
  const literal =
    position?.kind === 'static'
      ? (position.value ?? '')
      : /^(['"`])(\w+)\1$/.exec((position?.value ?? "'left'").trim())?.[2];
  if (literal === 'full') {
    return el.stuck('it filled the window: that is gog-dialog with [maximized]="true"');
  }
  common(el);
  attrs.take('position');
  const side = literal && SIDES[literal];
  if (side) attrs.set('side', side);
  else {
    attrs.bind('side', position?.value ?? '');
    el.todo('side takes start, end, top or bottom: left is start, and right is end');
  }
  sizes(el, side === 'top' || side === 'bottom' ? { height: 'height' } : { width: 'width' });

  const open = opening(el, visible);
  el.dropFeatures('onShow');
  const heading = titled(el);
  const modal = attrs.get('modal');
  if (is.isOn(modal)) attrs.take('modal');
  const mask = attrs.take('dismissible');
  const escape = attrs.take('closeOnEscape');
  const button = attrs.take('closable') ?? attrs.take('showCloseIcon');
  const buttonless = button && is.isOff(button);
  if (buttonless) attrs.bind('closable', 'false');
  // Without its button this one closes in no way, unless told; PrimeNG's still did in the other two.
  for (const [name, attr] of [
    ['closeOnBackdrop', mask],
    ['closeOnEscape', escape],
  ] as const) {
    if (attr && !is.isOn(attr)) attrs.bind(name, is.isOff(attr) ? 'false' : (attr.value ?? ''));
    else if (buttonless) attrs.bind(name, 'true');
  }
  const label = attrs.take('ariaCloseLabel');
  if (label) attrs.put(label.kind, 'closeAriaLabel', label.value);
  attrs.take('appendTo');
  el.dropLooks(
    'blockScroll',
    'transitionOptions',
    'maskStyle',
    'maskStyleClass',
    'closeIcon',
    'closeButtonProps',
    'closeTabindex',
  );

  const body = contents(el, open, heading, 'gogDrawerFooter');
  el.use('drawer', 'GogDrawerComponent');
  if (body.includes(' gogDrawerFooter>')) el.use('drawer', 'GogDrawerFooterDirective');
  template.report.needsOutlet = true;
  return el.emit('gog-drawer', body);
}

/** `visible` and its events as `open`. Gives back the expression that says whether it is open. */
function opening(el: El, visible: Attr): string {
  const { attrs, is, template } = el;
  const expression = is.expression(visible);
  const signal = visible.kind === 'both' && template.signals.has(expression);
  visible.name = 'open';
  const changed = attrs.takeEvent('visibleChange');
  if (changed) attrs.on('openChange', changed.value ?? '');
  const hidden = attrs.takeEvent('onHide');
  if (hidden) {
    const statement = (hidden.value ?? '').trim().replace(/;$/, '');
    // Only one call fits after `||`; an assignment or a list of statements does not.
    if (is.isCall(statement) && !is.reads(statement, '$event')) {
      attrs.on('openChange', `$event || ${statement}`);
      el.check('(openChange) tells of the reader closing it, not of the app setting it closed');
    } else el.todo(`(onHide) was "${statement}": do it in (openChange) when $event is false`);
  }
  return signal ? `${expression}()` : expression;
}

interface Heading {
  readonly named: string | null | undefined;
  readonly slot: ReturnType<El['takeSlot']>;
}

function titled(el: El): Heading {
  const { attrs } = el;
  const slot = el.takeSlot('header');
  const title = attrs.take('header');
  if (title) attrs.put(title.kind, 'title', title.value);
  const named = slot?.text();
  if (named) attrs.set('title', named);
  return { named, slot };
}

/** Everything inside, built only while it is open, with the footer as an element that has `footerDirective`. */
function contents(
  el: El,
  open: string,
  { named, slot: header }: Heading,
  footerDirective: string,
): string {
  const { attrs } = el;
  const content = el.takeSlot('content');
  const footer = el.takeSlot('footer');
  el.leftoverSlots();
  // The id PrimeNG handed the header, for the element that names the dialog.
  const id = header?.variable('ariaLabelledBy');
  if (id && !named) attrs.set('ariaLabelledBy', `dialog-title-${el.line}`);
  if (header && !named && !id) {
    el.todo('its header was markup and is at the top of the body now: set title or ariaLabelledBy');
  } else if (!attrs.has('title') && !id) {
    el.check('a dialog needs a title: it is what a screen reader says');
  }
  if (attrs.classes().length) {
    el.check('its class is on an empty element now: the panel is drawn elsewhere');
  }
  const body = stack(
    el,
    id && !named ? `@let ${id} = 'dialog-title-${el.line}';` : null,
    header && !named ? header.inner() : null,
    content?.inner(),
    el.inner(),
  );
  // The footer in a block of its own: Angular gives a block of several nodes to the default slot whole.
  return stack(
    el,
    body && `@if (${open}) {${body}}`,
    footer && `@if (${open}) {\n<div ${footerDirective}>${footer.inner()}</div>\n}`,
  );
}
