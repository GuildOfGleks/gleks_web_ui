import type { El } from './element.cjs';

/** Appearance PrimeNG sets per instance and a token sets here. */
const LOOKS = [
  'pt',
  'ptOptions',
  'unstyled',
  'dt',
  'panelStyle',
  'panelStyleClass',
  'inputStyle',
  'inputStyleClass',
  'containerStyle',
  'labelStyle',
  'showTransitionOptions',
  'hideTransitionOptions',
  'transitionOptions',
  'motionOptions',
  'autoZIndex',
  'baseZIndex',
  'invalid',
  'fluid',
] as const;

/** Classes and styles by which an app gives a field its width. */
const SIZED = /(^|\s)(w-|col-|flex-1|flex-auto|grow|flex-grow)/;

/** What every PrimeNG component has: `styleClass`, `pt` and the rest of its appearance. */
export function common(el: El): void {
  const { attrs } = el;
  const styleClass = attrs.take('styleClass');
  if (styleClass?.kind === 'static') attrs.addClass(styleClass.value ?? '');
  else if (styleClass) {
    if (attrs.list.some((a) => a.kind === 'input' && a.name === 'class')) {
      el.todo(`[styleClass]="${styleClass.value}" belongs in [class] too`);
    } else attrs.put('input', 'class', styleClass.value);
  }
  el.dropLooks(...LOOKS);
  if (attrs.has('autofocus')) el.dropFeatures('autofocus');
}

/** `small` and `large`, under either of PrimeNG's two names for it. `md` is the default in both. */
export function size(el: El, from = 'size'): void {
  const attr = el.attrs.get(from);
  if (!attr) return;
  const names: Record<string, string | null> = { small: 'sm', large: 'lg', xlarge: 'lg' };
  const value = el.is.literal(attr);
  if (value !== undefined) {
    const next = names[String(value)];
    if (next) {
      el.attrs.remove(attr);
      el.attrs.set('size', next);
    } else el.attrs.remove(attr);
    return;
  }
  const mapped = el.is.mapStrings(el.is.expression(attr), (text) => names[text] ?? 'md');
  el.attrs.remove(attr);
  el.attrs.bind('size', mapped.text);
  if (!mapped.complete) el.todo('[size] takes xsm, sm, md or lg here, not small or large');
}

/** Where a handler for the value goes: the forms directive when there is one, so that a value the
 * form writes does not come back as a change, as it would through `valueChange`. */
export function changeEvent(el: El, own: string): string {
  const { attrs } = el;
  const forms = ['ngModel', 'formControlName', 'formControl'].some((name) => attrs.has(name));
  return forms ? 'ngModelChange' : own;
}

/** Moves a PrimeNG event to one that hands over the value itself. */
export function unwrapEvent(el: El, from: string, to: string, property: string): void {
  const attr = el.attrs.takeEvent(from);
  if (!attr) return;
  const statement = el.is.unwrapEvent(attr.value ?? '', property);
  if (statement === null) {
    el.todo(
      `(${from}) read more than the ${property} off its event: $event is the ${property} now`,
    );
  }
  el.attrs.on(to, statement ?? attr.value ?? '');
}

/** Clearing is a change to nothing here, heard after the change itself, as it was. */
export function cleared(el: El, own: string, unless: string): void {
  const attr = el.attrs.takeEvent('onClear');
  if (!attr) return;
  const statement = (attr.value ?? '').trim().replace(/;$/, '');
  if (el.is.isCall(statement) && !el.is.reads(statement, '$event')) {
    el.attrs.on(changeEvent(el, own), `${unless} ${statement}`);
  } else el.todo(`(onClear) was "${statement}": the value is empty after it`);
}

/** Focus events do not bubble and their counterparts do, which is what reaches the host. */
export function focusEvents(el: El): void {
  for (const [from, to] of [
    ['onFocus', 'focusin'],
    ['onBlur', 'focusout'],
    ['focus', 'focusin'],
    ['blur', 'focusout'],
  ]) {
    const attr = el.attrs.takeEvent(from);
    if (attr) el.attrs.on(to, attr.value ?? '');
  }
}

/** `appendTo="body"`, which is a switch here. */
export function appendTo(el: El): void {
  const attr = el.attrs.take('appendTo');
  if (!attr) return;
  const value = el.is.literal(attr);
  const text = attr.value?.trim();
  if (value === 'body' || text === 'document.body') el.attrs.set('appendToBody');
  else if (value !== 'self' && value !== null) {
    el.attrs.set('appendToBody');
    el.check(`appendTo="${text}" became appendToBody: the panel can open in place or in <body>`);
  }
}

/**
 * The inputs every field shares. `full` says whether it fills its line: here it does by default,
 * in PrimeNG only when told to, so the ones that were not are told not to.
 */
export function field(el: El): void {
  const { attrs } = el;
  const fluid = attrs.get('fluid') && !el.is.isOff(attrs.get('fluid'));
  common(el);
  size(el);
  size(el, 'pSize');
  attrs.take('variant');
  attrs.take('tabindex');
  focusEvents(el);

  if (attrs.has('inputId')) attrs.take('id');
  else attrs.rename('id', 'inputId');
  for (const name of ['aria-label', 'attr.aria-label']) attrs.rename(name, 'ariaLabel');
  if (attrs.has('ariaLabelledBy')) {
    attrs.take('ariaLabelledBy');
    el.todo('ariaLabelledBy has no counterpart: use label or ariaLabel');
  }
  attrs.rename('showClear', 'clearable');
  el.dropFeatures('onKeyUp', 'onInputKeydown');

  const style = attrs.get('style')?.value ?? attrs.get('ngStyle')?.value ?? '';
  const sized =
    fluid ||
    SIZED.test(attrs.classes().join(' ')) ||
    style.includes('width') ||
    attrs.list.some((a) => a.name.startsWith('style.width')) ||
    el.template.fills.has(el);
  if (!sized) attrs.bind('fullWidth', 'false');
}
