import type { El } from '../element.cjs';
import { common } from '../fields.cjs';
import { stack } from './surfaces.cjs';

/** Keys of a `[style]` object that are inputs here. */
const WIDTHS: Readonly<Record<string, string>> = {
  width: 'width',
  maxWidth: 'maxWidth',
  'max-width': 'maxWidth',
};

function widths(el: El): void {
  const { attrs, is, template } = el;
  const attr = attrs.take('style');
  if (!attr) return;
  if (attr.kind === 'static') {
    for (const part of (attr.value ?? '').split(';')) {
      const [name, value] = part.split(/:(.*)/).map((s) => s.trim());
      if (WIDTHS[name]) attrs.set(WIDTHS[name], value);
      else if (name) template.report.look(`style ${name}`);
    }
    return;
  }
  const object = is.object(attr.value ?? '');
  if (!object) {
    el.todo(`[style]="${attr.value}" sized it: width and maxWidth are inputs here`);
    return;
  }
  for (const [name, value] of object) {
    const to = WIDTHS[name];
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
  widths(el);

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

  const header = el.takeSlot('header');
  const title = attrs.take('header');
  if (title) attrs.put(title.kind, 'title', title.value);
  const named = header?.text();
  if (named) attrs.set('title', named);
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

  const content = el.takeSlot('content');
  const footer = el.takeSlot('footer');
  el.leftoverSlots();
  // The id PrimeNG handed the header, for the element that names the dialog.
  const id = header?.variable('ariaLabelledBy');
  if (id && !named) attrs.set('ariaLabelledBy', `dialog-title-${el.line}`);
  const body = stack(
    el,
    id && !named ? `@let ${id} = 'dialog-title-${el.line}';` : null,
    header && !named ? header.inner() : null,
    content?.inner(),
    el.inner(),
    footer &&
      '<div style="display: flex; justify-content: flex-end; gap: 0.5rem; margin-top: 1rem">' +
        `${footer.inner()}</div>`,
  );
  if (header && !named && !id) {
    el.todo('its header was markup and is at the top of the body now: set title or ariaLabelledBy');
  } else if (!attrs.has('title') && !id) {
    el.check('a dialog needs a title: it is what a screen reader says');
  }
  if (attrs.classes().length) {
    el.check('its class is on an empty element now: the panel is drawn elsewhere');
  }
  el.use('dialog', 'GogDialogComponent');
  template.report.needsOutlet = true;
  if (!body.trim()) return el.emit('gog-dialog', '');
  const open = signal ? `${expression}()` : expression;
  return el.emit('gog-dialog', stack(el, `@if (${open}) {${body}}`));
}
