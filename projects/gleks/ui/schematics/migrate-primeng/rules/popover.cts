import type { El } from '../element.cjs';
import { common } from '../fields.cjs';
import { stack } from './surfaces.cjs';

/** `<p-popover #pop>` → `<gog-popover #pop>`. What calls `pop` is rewritten by `members`. */
export function popover(el: El): string {
  const { attrs, is } = el;
  common(el);
  const opened = attrs.takeEvent('onShow');
  if (opened) attrs.on('gogOpened', opened.value ?? '');
  const closed = attrs.takeEvent('onHide');
  if (closed) attrs.on('gogClosed', closed.value ?? '');
  const dismissable = attrs.take('dismissable');
  if (dismissable && !is.isOn(dismissable)) {
    el.todo('[dismissable] kept it open: a press outside always closes a gog-popover');
  }
  for (const name of ['appendTo', 'focusOnShow', 'ariaCloseLabel']) attrs.take(name);
  // The element is empty: the panel is drawn in <body>.
  const style = attrs.take('style');
  if (style) el.todo(`${style.value} sized the panel: put it on an element inside`);
  if (!attrs.has('ariaLabel') && !attrs.has('ariaLabelledby')) {
    el.check('a popover needs a name: ariaLabel, or ariaLabelledby for a heading inside it');
  }

  const content = el.takeSlot('content');
  const close = content?.variable('closeCallback');
  const [ref] = attrs.refs();
  if (close) el.todo(`"${close}" closed it from inside: call ${ref?.name ?? 'its'}.close()`);
  el.leftoverSlots();
  el.use('popover', 'GogPopoverComponent');
  if (!content) return el.emit('gog-popover');
  // PrimeNG built a template only while it was open.
  const built = ref ? `@if (${ref.name}.isOpen()) {${content.inner()}}` : content.inner();
  return el.emit('gog-popover', stack(el, built, el.inner()));
}

/** `(click)="pop.toggle($event)"` and nothing else is what `[gogPopoverTrigger]` is for. */
export function popoverTrigger(el: El): void {
  const { attrs, template } = el;
  if (attrs.has('gogPopoverTrigger')) return;
  for (const name of ['click', 'onClick']) {
    const event = attrs.event(name);
    const ref = /^\s*(\w+)\.toggle\(\$event\)\s*;?\s*$/.exec(event?.value ?? '')?.[1];
    if (!event || !ref || !template.isRefOf(ref, 'p-popover')) continue;
    event.kind = 'input';
    event.name = 'gogPopoverTrigger';
    event.value = ref;
    el.use('popover', 'GogPopoverTriggerDirective');
    return;
  }
}
