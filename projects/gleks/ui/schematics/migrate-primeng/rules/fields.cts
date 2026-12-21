import type { El } from '../element.cjs';
import { appendTo, changeEvent, cleared, common, field, unwrapEvent } from '../fields.cjs';
import { iconName } from '../icons.cjs';
import { stack, unwrapped } from './surfaces.cjs';

const TEXT_TYPES = new Set(['text', 'password', 'email', 'search', 'tel', 'url', 'number']);

/** `<input pInputText>` and `<textarea pTextarea>`, whichever of them this is. */
function nativeField(el: El): 'input' | 'textarea' | null {
  const { attrs } = el;
  const marked = ['pInputText', 'pTextarea', 'pInputTextarea'].some((name) => attrs.has(name));
  return marked && (el.node.name === 'input' || el.node.name === 'textarea') ? el.node.name : null;
}

/** What a native field can carry without another directive being behind it. */
const OWN =
  /^(type|id|class|style|name|placeholder|value|disabled|readonly|required|auto(complete|capitalize|correct|focus|Resize)|inputmode|enterkeyhint|spellcheck|(min|max)([lL]ength)?|step|pattern|rows|cols|tabindex|title|ngModel(Options)?|formControl(Name)?|ngClass|ngStyle|p(InputText|Textarea|InputTextarea|Size|Tooltip|AutoFocus|KeyFilter)|size|variant|fluid|invalid|label|floatLabel|icon(Start|End)|gogTooltip\w*|tooltip\w*|(show|hide)Delay|escape|appendTo|i18n.*|(data|aria)-.*|(attr|class|style)\..*)$/;

/** Another directive on the `<input>` itself, which no component's host can take its place for. */
function foreign(el: El): string | null {
  const other = el.attrs.list.find(
    (a) => (a.kind === 'static' || a.kind === 'input' || a.kind === 'both') && !OWN.test(a.name),
  );
  return other
    ? `${other.name} is on the native element, which is inside the component here`
    : null;
}

/** Why a field has to stay as it is, decided before a wrapper around it is taken apart. */
export function blocked(el: El): string | null {
  const { attrs, is } = el;
  const on = (name: string): boolean => attrs.has(name) && !is.isOff(attrs.get(name));
  switch (nativeField(el) ?? el.tag) {
    case 'input': {
      const type = attrs.get('type');
      if (type && !TEXT_TYPES.has(String(is.literal(type)))) return 'its type is not a text field';
      if (on('pKeyFilter')) return 'pKeyFilter has no counterpart: mask does part of it';
      return foreign(el);
    }
    case 'textarea':
      return foreign(el);
    case 'p-select':
    case 'p-dropdown':
    case 'p-multiselect':
      if (on('group')) return 'gog-select has no groups of options';
      return on('editable') ? 'an editable select is a gog-autocomplete' : null;
    case 'p-autocomplete':
      return on('multiple') || on('group')
        ? 'gog-autocomplete holds one value and has no groups: see gog-multiselect'
        : null;
    case 'p-datepicker':
    case 'p-calendar': {
      const mode = attrs.get('selectionMode');
      if (mode && is.literal(mode) !== 'single') {
        return 'a range is { start, end } here and not an array, and several separate days are gog-calendar with selectionMode="multiple" and [(dates)]';
      }
      return on('timeOnly') || on('dataType')
        ? 'gog-datepicker has no time-only mode and always gives a Date'
        : null;
    }
    case 'p-checkbox':
    case 'p-toggleswitch':
      if (custom(el, 'trueValue', true) || custom(el, 'falseValue', false)) {
        return 'trueValue and falseValue: the value is a boolean here';
      }
      return on('readonly') ? 'it was readonly, and only disabled exists here' : null;
    case 'p-slider':
      return on('range') ? 'a range is { start, end } here and not an array' : null;
    default:
      return null;
  }
}

/** `[trueValue]="1"`, as opposed to the `true` it is anyway. */
function custom(el: El, name: string, value: boolean): boolean {
  const attr = el.attrs.get(name);
  return attr !== undefined && el.is.literal(attr) !== value;
}

const guarded =
  (rule: (el: El) => string) =>
  (el: El): string | null => {
    const why = blocked(el);
    return why ? el.stuck(why) : rule(el);
  };

// --- Text ---------------------------------------------------------------------

function finish(el: El, tag: string, entry: string, component: string): string {
  el.use(entry, component);
  return el.emit(tag, el.template.content.get(el) ?? el.inner());
}

export function nativeFields(el: El): string | null | undefined {
  const kind = nativeField(el);
  if (!kind) return undefined;
  const why = blocked(el);
  if (why) return el.stuck(why);
  const { attrs, is } = el;
  for (const name of ['pInputText', 'pTextarea', 'pInputTextarea']) attrs.take(name);
  field(el);
  for (const name of ['attr.maxlength', 'maxLength']) attrs.rename(name, 'maxlength');
  for (const name of ['maxlength', 'minlength']) el.number(name);
  if (kind === 'textarea') {
    el.number('rows');
    el.dropLooks('cols', 'autoResize');
    el.dropFeatures('onResize');
    return finish(el, 'gog-textarea', 'textarea', 'GogTextareaComponent');
  }
  for (const name of ['min', 'max', 'step']) el.number(name);
  if (is.literal(attrs.get('type')) === 'number') {
    // A number field here holds a number, as the native one did through the forms directives.
    for (const name of ['type', 'maxlength', 'minlength']) attrs.take(name);
    attrs.bind('grouping', 'false');
    return finish(el, 'gog-numberfield', 'numberfield', 'GogNumberfieldComponent');
  }
  return finish(el, 'gog-inputfield', 'inputfield', 'GogInputfieldComponent');
}

export function password(el: El): string {
  const { attrs, is } = el;
  const meter = attrs.take('feedback');
  field(el);
  attrs.set('type', 'password');
  attrs.rename('maxLength', 'maxlength');
  cleared(el, 'valueChange', '$event ||');
  el.number('maxlength');
  if (!meter || !is.isOff(meter)) el.check('the strength meter is gone');
  for (const name of ['promptLabel', 'weakLabel', 'mediumLabel', 'strongLabel', 'toggleMask']) {
    attrs.take(name);
  }
  for (const name of ['mediumRegex', 'strongRegex', 'appendTo', 'overlayOptions']) attrs.take(name);
  el.leftoverSlots();
  return finish(el, 'gog-inputfield', 'inputfield', 'GogInputfieldComponent');
}

export function inputMask(el: El): string {
  const { attrs, is } = el;
  field(el);
  const unmask = attrs.take('unmask');
  if (is.isOff(unmask)) attrs.set('maskValue', 'formatted');
  const mask = attrs.get('mask');
  const pattern = is.literal(mask);
  if (typeof pattern === 'string' && mask) {
    // A digit is `9` there and `0` here, and a literal `0` has to say so.
    attrs.remove(mask);
    attrs.set(
      'mask',
      pattern.replace(/[09]/g, (char) => (char === '9' ? '0' : '\\0')),
    );
    if (pattern.includes('?')) {
      el.todo('an optional part after "?": give mask an array, one pattern per length');
    }
  } else if (mask) el.todo('a digit in a mask is 0 here, and was 9');
  el.number('maxlength');
  el.dropLooks('slotChar', 'autoClear', 'keepBuffer');
  el.dropFeatures('characterPattern', 'onComplete');
  cleared(el, 'valueChange', '$event ||');
  const typed = attrs.takeEvent('onInput');
  if (typed) attrs.on('input', typed.value ?? '');
  return finish(el, 'gog-inputfield', 'inputfield', 'GogInputfieldComponent');
}

export function inputNumber(el: El): string {
  const { attrs, is } = el;
  field(el);
  const low = attrs.take('minFractionDigits');
  const high = attrs.take('maxFractionDigits');
  const currency = is.literal(attrs.take('mode')) === 'currency';
  if (low || high) {
    const digits = [low && `min: ${low.value}`, high && `max: ${high.value}`].filter(Boolean);
    attrs.bind('fractionDigits', `{ ${digits.join(', ')} }`);
  } else if (!currency) attrs.bind('fractionDigits', '0');
  if (!currency) attrs.take('currency');
  attrs.rename('useGrouping', 'grouping');
  for (const name of ['min', 'max', 'step']) el.number(name);
  el.dropLooks('buttonLayout', 'currencyDisplay', 'incrementButtonClass', 'decrementButtonClass');
  el.dropLooks('incrementButtonIcon', 'decrementButtonIcon', 'format', 'localeMatcher');
  const empty = attrs.take('allowEmpty');
  if (empty && is.isOff(empty)) el.check('allowEmpty was off: an empty field gives null here');
  for (const name of ['maxlength', 'autocomplete', 'title']) attrs.take(name);
  unwrapEvent(el, 'onInput', changeEvent(el, 'valueChange'), 'value');
  cleared(el, 'valueChange', '$event ??');
  const key = attrs.takeEvent('onKeyDown');
  if (key) attrs.on('keydown', key.value ?? '');
  el.leftoverSlots();
  return finish(el, 'gog-numberfield', 'numberfield', 'GogNumberfieldComponent');
}

export function inputOtp(el: El): string {
  const { attrs, is } = el;
  field(el);
  attrs.take('fullWidth');
  if (attrs.has('length')) el.number('length');
  else attrs.bind('length', '4');
  if (is.isOff(attrs.take('integerOnly'))) attrs.set('type', 'alphanumeric');
  attrs.rename('mask', 'masked');
  unwrapEvent(el, 'onChange', changeEvent(el, 'valueChange'), 'value');
  el.leftoverSlots();
  return finish(el, 'gog-otp', 'otp', 'GogOtpComponent');
}

// --- Wrappers -----------------------------------------------------------------

const FIELDS = new Set([
  'p-select',
  'p-dropdown',
  'p-multiselect',
  'p-autocomplete',
  'p-datepicker',
  'p-calendar',
  'p-inputnumber',
  'p-inputmask',
  'p-password',
]);

const isField = (el: El): boolean => FIELDS.has(el.tag) || nativeField(el) !== null;

/** Gives the field what the tag around it had: classes, styles, `*ngIf`. */
function inherit(target: El, wrapper: El): void {
  common(wrapper);
  const { attrs } = target;
  for (const attr of [...wrapper.attrs.list]) {
    if (attr.kind === 'static' && attr.name === 'class') attrs.addClass(attr.value ?? '');
    else if (attr.kind === 'static' && attr.name === 'style') {
      const own = attrs.list.find((a) => a.kind === 'static' && a.name === 'style');
      if (own) own.value = `${attr.value?.replace(/;?\s*$/, ';')} ${own.value}`;
      else attrs.set('style', attr.value);
    } else if (!attrs.list.some((a) => a.kind === attr.kind && a.name === attr.name)) {
      attrs.list.push({ ...attr, space: ' ' });
    }
  }
}

/** `p-floatlabel` and `p-iftalabel`: the label goes into the field, and the wrapper goes away. */
export function floatLabel(el: El): string | null {
  const { attrs, is, template } = el;
  const children = el.elements();
  const label = children.find((child) => child.node.name === 'label');
  const rest = template.significant(el.node.children).filter((node) => node !== label?.node);
  const target = children.find((child) => isField(child) || child.tag === 'p-iconfield');
  const owner = target?.tag === 'p-iconfield' ? iconFieldParts(target)?.input : target;
  if (!target || !owner) return el.stuck('the field in it is not one this can convert');
  const why = blocked(owner);
  if (why) return el.leave(`the field in it stays: ${why}`);
  const text = label?.text();
  if (text === null) return el.stuck('its label holds more than text, and label is a string here');
  if (label?.attrs.structural()) return el.stuck('its label is behind a condition');

  const variant = attrs.take('variant');
  if (text) {
    label?.omit();
    owner.attrs.set('label', text);
    const mode = el.tag === 'p-iftalabel' ? 'in' : String(is.literal(variant) ?? 'over');
    owner.attrs.set('floatLabel', mode);
  }
  if (rest.length === 1 && !(attrs.structural() && target.attrs.structural())) {
    inherit(target, el);
    el.converted = true;
    return template.renderNodes([target.node]);
  }
  template.fills.add(owner);
  common(el);
  return el.emit('div');
}

interface IconFieldParts {
  input: El;
  start: El['node']['children'];
  end: El['node']['children'];
}

/** The input of a `p-iconfield` and what stands on either side of it. */
function iconFieldParts(el: El): IconFieldParts | null {
  const { template, is } = el;
  const nodes = template.significant(el.node.children);
  const inputs = el.elements().filter(isField);
  if (inputs.length !== 1) return null;
  const [input] = inputs;
  if (!nativeField(input) && input.tag !== 'p-password') return null;
  const isIcon = (node: (typeof nodes)[number]): boolean =>
    template.isElement(node) && template.el(node).tag === 'p-inputicon';
  const others = nodes.filter((node) => node !== input.node);
  const onlyIcons = others.every(
    (node) =>
      isIcon(node) || (template.isBlock(node) && template.significant(node.children).every(isIcon)),
  );
  if (!onlyIcons) return null;
  const side = is.literal(el.attrs.get('iconPosition'));
  const at = nodes.indexOf(input.node);
  return {
    input,
    start: side === 'right' ? [] : side === 'left' ? others : nodes.slice(0, at),
    end: side === 'right' ? others : side === 'left' ? [] : nodes.slice(at + 1),
  };
}

/** `p-iconfield` with its `p-inputicon`s → the field's `iconStart` / `iconEnd`, or its addon slot. */
export function iconField(el: El): string | null {
  const parts = iconFieldParts(el);
  if (!parts) return el.stuck('it holds something besides one field and its icons');
  const { template } = el;
  const { input } = parts;
  const why = blocked(input);
  if (why) return el.leave(`the field in it stays: ${why}`);
  el.attrs.take('iconPosition');
  let content = '';
  for (const [nodes, name, slot, directive] of [
    [parts.start, 'iconStart', 'gogInputAddonStart', 'GogInputAddonStartDirective'],
    [parts.end, 'iconEnd', 'gogInputAddonEnd', 'GogInputAddonEndDirective'],
  ] as const) {
    if (!nodes.length) continue;
    const [first] = nodes;
    const only = nodes.length === 1 && template.isElement(first) ? template.el(first) : null;
    if (only) common(only);
    const plain = only && only.attrs.list.length === 1 && !only.node.children.length;
    const known = plain ? iconName(only.attrs.classes().join(' ')) : null;
    if (known) input.attrs.set(name, known);
    else {
      for (const icon of template.elementsIn(nodes)) template.allowed.add(icon);
      const made = nodes.map((node) => template.renderNodes([node])).join('');
      content += `<span ${slot}>${made}</span>`;
      el.use('inputfield', directive);
    }
    for (const node of nodes) template.omit(node);
  }
  if (content) template.content.set(input, content);
  inherit(input, el);
  el.converted = true;
  return template.renderNodes([input.node]);
}

/** An icon that has to stay markup: it was clickable, conditional, or not one of ours. */
export function inputIcon(el: El): string | null {
  if (!el.template.allowed.has(el)) return null;
  common(el);
  const classes = el.attrs.classes();
  const pi = classes.filter((name) => /^pi(-|$)/.test(name));
  const known = iconName(pi.join(' '));
  if (known && !el.node.children.length) {
    el.attrs.setClasses(classes.filter((name) => !pi.includes(name)));
    el.use('icon', 'GogIconComponent');
    return el.emit('span', `<gog-icon name="${known}" />`);
  }
  return el.emit('span');
}

export function inputGroup(el: El): string {
  common(el);
  for (const child of el.elements()) if (isField(child)) el.template.fills.add(child);
  el.use('input-group', 'GogInputGroupComponent');
  return el.emit('gog-input-group');
}

/** An addon around one control was only a frame for it; around text it is the group's text. */
export function inputGroupAddon(el: El): string {
  const { template } = el;
  const nodes = template.significant(el.node.children);
  const [only] = nodes;
  const glyph = only && template.isElement(only) && only.name === 'i';
  if (nodes.length === 1 && !glyph && el.text() === null) {
    el.converted = true;
    return unwrapped(el).trim();
  }
  common(el);
  el.use('input-group', 'GogInputGroupTextDirective');
  el.attrs.list.unshift({ kind: 'static', name: 'gogInputGroupText', value: null, space: ' ' });
  return el.emit('span');
}

// --- Choices --------------------------------------------------------------------

/**
 * A checkbox or a switch with a `<label for>`: the label is an input here, and the only way to
 * click it. Runs before anything is written, as the label may come first.
 */
export function pairLabel(el: El): void {
  if (el.tag !== 'p-checkbox' && el.tag !== 'p-toggleswitch') return;
  if (blocked(el)) return;
  const { attrs, is, template } = el;
  const id = attrs.get('inputId');
  if (!id) return;
  const key = is.expression(id);
  const label = template.onlyLabel((candidate) => {
    const given = candidate.attrs.get('for') ?? candidate.attrs.get('attr.for');
    return !!given && is.expression(given) === key;
  });
  const text = label?.text();
  if (label && text && !label.attrs.structural()) {
    label.omit();
    attrs.set('label', text);
  } else if (!attrs.has('ariaLabel')) {
    el.todo('a <label for> does not reach it: put the text in label, or in ariaLabel');
  }
}

function choice(el: El): void {
  const { attrs } = el;
  for (const name of ['trueValue', 'falseValue', 'readonly']) attrs.take(name);
  field(el);
  attrs.take('fullWidth');
  attrs.take('inputId');
  el.dropLooks('checkboxIcon', 'inputClass');
  unwrapEvent(el, 'onChange', changeEvent(el, 'checkedChange'), 'checked');
  el.leftoverSlots();
}

export const checkbox = guarded((el) => {
  const binary = el.attrs.take('binary');
  if (!el.is.isOff(binary)) el.attrs.take('value');
  choice(el);
  el.use('checkbox', 'GogCheckboxComponent');
  return el.emit('gog-checkbox');
});

export const toggle = guarded((el) => {
  choice(el);
  el.use('toggle', 'GogToggleComponent');
  return el.emit('gog-toggle');
});

export function radioButton(el: El): null {
  return el.stuck('radio buttons are one gog-radio-group with options here');
}

export function rating(el: El): string {
  const { attrs } = el;
  field(el);
  for (const name of ['fullWidth', 'inputId']) attrs.take(name);
  attrs.rename('stars', 'max');
  el.number('max');
  el.dropLooks('iconOnClass', 'iconOnStyle', 'iconOffClass', 'iconOffStyle');
  unwrapEvent(el, 'onRate', changeEvent(el, 'valueChange'), 'value');
  el.leftoverSlots();
  el.use('rating', 'GogRatingComponent');
  return el.emit('gog-rating');
}

export const slider = guarded((el) => {
  field(el);
  for (const name of ['range', 'inputId']) el.attrs.take(name);
  for (const name of ['min', 'max', 'step']) el.number(name);
  el.attrs.bind('showValue', 'false');
  el.dropLooks('animate');
  unwrapEvent(el, 'onChange', changeEvent(el, 'valueChange'), 'value');
  el.dropFeatures('onSlideEnd');
  el.use('slider', 'GogSliderComponent');
  return el.emit('gog-slider');
});

// --- Lists ----------------------------------------------------------------------

/** PrimeNG falls back to `label` and `value`, or to the option itself; here both are named. */
function accessors(el: El): void {
  const { attrs } = el;
  if (attrs.has('optionLabel')) {
    if (!attrs.has('optionValue')) attrs.bind('optionValue', 'null');
    return;
  }
  attrs.set('optionLabel', 'label');
  if (!attrs.has('optionValue')) attrs.set('optionValue', 'value');
  el.todo(
    'options are read as { label, value }: for plain strings or numbers pass functions to optionLabel and optionValue',
  );
}

const SLOT_CONTEXT = new Set(['index', 'selected', 'disabled', 'label']);

/** One of PrimeNG's templates as a slot here, its variables typed by the array they come from. */
function slotAs(el: El, slot: El, directive: string, typed?: string): string {
  const { attrs } = slot;
  attrs.take('pTemplate');
  for (const ref of attrs.refs()) attrs.remove(ref);
  for (const attr of attrs.list.filter((a) => a.name.startsWith('let-') && a.value)) {
    if (!SLOT_CONTEXT.has(attr.value ?? '')) attrs.remove(attr);
  }
  attrs.list.unshift({ kind: 'static', name: directive, value: null, space: ' ' });
  const options = el.attrs.get('options');
  if (typed && options?.kind === 'input') {
    attrs.list.splice(1, 0, { kind: 'input', name: typed, value: options.value, space: ' ' });
  }
  return slot.emit('ng-template');
}

const PANEL_EVENTS = [
  ['onShow', 'gogOpened'],
  ['onPanelShow', 'gogOpened'],
  ['onHide', 'gogClosed'],
  ['onPanelHide', 'gogClosed'],
] as const;

/** What the three dropdowns share. Returns their content. */
function dropdown(el: El): string {
  const { attrs } = el;
  field(el);
  accessors(el);
  appendTo(el);
  if (!attrs.has('placeholder')) attrs.set('placeholder', '');
  attrs.rename('filterPlaceHolder', 'filterPlaceholder');
  attrs.rename('emptyFilterMessage', 'filterEmptyMessage');
  attrs.rename('scrollHeight', 'dropdownMaxHeight');
  attrs.rename('virtualScroll', 'virtualize');
  const by = attrs.take('filterBy');
  if (by && by.value !== attrs.get('optionLabel')?.value) {
    el.todo(`it searched by ${by.value}: filterMatch takes a function for anything but the label`);
  }
  el.dropLooks(
    'dropdownIcon',
    'loadingIcon',
    'chipIcon',
    'checkmark',
    'highlightOnSelect',
    'resetFilterOnHide',
    'virtualScrollItemSize',
    'virtualScrollOptions',
    'overlayOptions',
    'autoHighlight',
    'autofocusFilter',
    'autoOptionFocus',
    'focusOnHover',
    'selectOnFocus',
    'filterMatchMode',
    'filterLocale',
    'ariaFilterLabel',
  );
  for (const [from, to] of PANEL_EVENTS) {
    const event = attrs.takeEvent(from);
    if (event) attrs.on(to, event.value ?? '');
  }
  el.dropFeatures('readonly', 'lazy', 'onFilter', 'onLazyLoad');
  const click = attrs.takeEvent('onClick');
  if (click) attrs.on('click', click.value ?? '');

  const item = el.takeSlot('item');
  const chevron = el.takeSlot('dropdownicon');
  const single = el.tag === 'p-select' || el.tag === 'p-dropdown';
  const shown = single ? el.takeSlot('selecteditem') : undefined;
  if (el.takeSlot('selecteditem', 'selecteditems')) {
    el.todo('its #selectedItem template went: the field shows the label of the option');
  }
  const icons = [
    'filtericon',
    'clearicon',
    'loadingicon',
    'itemcheckboxicon',
    'headercheckboxicon',
  ];
  for (const name of icons) if (el.takeSlot(name)) el.template.report.look(`#${name}`);
  el.leftoverSlots();
  if (item) el.use('dropdown', 'GogDropdownOptionDirective');
  if (chevron) el.use('dropdown', 'GogDropdownChevronDirective');
  if (shown) el.use('dropdown', 'GogDropdownValueDirective');
  return stack(
    el,
    shown && slotAs(el, shown, 'gogDropdownValue', 'gogDropdownValueTypeOf'),
    item && slotAs(el, item, 'gogDropdownOption', 'gogDropdownOptionTypeOf'),
    chevron && slotAs(el, chevron, 'gogDropdownChevron'),
    el.inner(),
  );
}

export const select = guarded((el) => {
  for (const name of ['editable', 'group']) el.attrs.take(name);
  const inner = dropdown(el);
  unwrapEvent(el, 'onChange', changeEvent(el, 'valueChange'), 'value');
  el.dropLooks('emptyMessage');
  el.dropFeatures('loading');
  cleared(el, 'valueChange', '$event ??');
  el.use('select', 'GogSelectComponent');
  return el.emit('gog-select', inner);
});

export const multiselect = guarded((el) => {
  const { attrs, is } = el;
  attrs.take('group');
  const off = (name: string): boolean => attrs.has(name) && is.isOff(attrs.get(name));
  // PrimeNG shows "select all" and a search box unless told not to.
  if (!off('showHeader') && !off('showToggleAll')) attrs.set('showControls');
  if (!attrs.has('filter')) attrs.set('filter');
  const inner = dropdown(el);
  unwrapEvent(el, 'onChange', changeEvent(el, 'valueChange'), 'value');
  el.dropLooks('showHeader', 'maxSelectedLabels', 'selectedItemsLabel', 'display', 'emptyMessage');
  for (const name of ['showToggleAll', 'displaySelectedLabel']) attrs.take(name);
  el.dropFeatures('selectionLimit', 'loading', 'onRemove', 'onSelectAllChange', 'selectAll');
  cleared(el, 'valueChange', '$event.length ||');
  el.use('multiselect', 'GogMultiselectComponent');
  return el.emit('gog-multiselect', inner);
});

export const autocomplete = guarded((el) => {
  const { attrs } = el;
  attrs.rename('suggestions', 'options');
  for (const name of ['multiple', 'group', 'type', 'autocomplete', 'minQueryLength'])
    attrs.take(name);
  const footer = el.takeSlot('footer');
  const inner = dropdown(el);
  if (attrs.rename('dropdown', 'showDropdownButton')) {
    el.check(
      'its button ran the search too: load the list in (gogOpened) if it comes from a server',
    );
  }
  if (!attrs.has('forceSelection')) attrs.bind('forceSelection', 'false');
  attrs.bind('filterLocal', 'false');
  unwrapEvent(el, 'completeMethod', 'gogSearch', 'query');
  unwrapEvent(el, 'onSelect', changeEvent(el, 'valueChange'), 'value');
  attrs.rename('completeOnFocus', 'openOnFocus');
  el.number('minLength');
  el.number('delay', 'searchDebounce');
  el.dropLooks('dropdownMode', 'showEmptyMessage', 'searchMessage', 'selectionMessage');
  el.dropFeatures('onUnselect', 'onAdd', 'onDropdownClick', 'addOnBlur', 'addOnTab', 'separator');
  cleared(el, 'valueChange', '$event ??');
  el.use('autocomplete', 'GogAutocompleteComponent');
  if (!footer) return el.emit('gog-autocomplete', inner);
  el.use('autocomplete', 'GogAutocompleteFooterDirective');
  return el.emit('gog-autocomplete', stack(el, slotAs(el, footer, 'gogAutocompleteFooter'), inner));
});

export function selectButton(el: El): string {
  const { attrs, is } = el;
  field(el);
  // This one shrinks to its buttons by default, the other way round from a field.
  if (!attrs.take('fullWidth')) attrs.set('fullWidth');
  attrs.take('inputId');
  accessors(el);
  const empty = attrs.take('allowEmpty');
  if (!is.isOn(attrs.get('multiple')) && !(empty && is.isOff(empty))) {
    el.check('pressing the chosen option again no longer clears it');
  }
  attrs.take('dataKey');
  unwrapEvent(el, 'onChange', changeEvent(el, 'valueChange'), 'value');
  el.dropFeatures('onOptionClick', 'unselectable');
  const item = el.takeSlot('item');
  el.leftoverSlots();
  el.use('button-toggle', 'GogButtonToggleGroupComponent');
  if (!item) return el.emit('gog-button-toggle-group');
  el.use('button-toggle', 'GogButtonToggleOptionDirective');
  const slot = slotAs(el, item, 'gogButtonToggleOption', 'gogButtonToggleOptionTypeOf');
  return el.emit('gog-button-toggle-group', stack(el, slot, el.inner()));
}

// --- Dates ----------------------------------------------------------------------

/** PrimeNG's `dd.mm.yy` as this library's `dd.MM.yyyy`; `null` when a part has no counterpart. */
export function dateFormat(pattern: string): string | null {
  const parts: Record<string, string> = { dd: 'dd', mm: 'MM', yy: 'yyyy' };
  let known = true;
  const out = pattern.replace(/([a-zA-Z])\1*/g, (token) => {
    known &&= token in parts;
    return parts[token] ?? token;
  });
  return known ? out : null;
}

export const datepicker = guarded((el) => {
  const { attrs, is } = el;
  field(el);
  appendTo(el);
  const format = attrs.take('dateFormat');
  if (format) {
    const next = dateFormat(String(is.literal(format) ?? '?x'));
    const clock = is.literal(attrs.get('hourFormat')) === '12' ? 'hh:mm a' : 'HH:mm';
    if (next === null) {
      el.todo(`dateFormat was ${format.value}: format takes yyyy, MM, dd, HH and mm here`);
    } else attrs.set('format', is.isOff(attrs.get('showTime')) ? next : `${next} ${clock}`);
  }
  const view = attrs.take('view');
  if (view && is.literal(view) !== 'date') attrs.put(view.kind, 'precision', view.value);
  attrs.rename('minDate', 'min');
  attrs.rename('maxDate', 'max');
  attrs.rename('defaultDate', 'defaultMonth');
  el.number('stepMinute', 'minuteStep');
  el.number('numberOfMonths');
  el.number('firstDayOfWeek');
  const readonly = attrs.take('readonlyInput');
  if (readonly && !is.isOff(readonly)) {
    attrs.bind('allowTextInput', is.isOn(readonly) ? 'false' : `!(${readonly.value})`);
  }
  const bar = attrs.take('showButtonBar');
  if (!bar || is.isOff(bar)) attrs.bind('showTodayButton', 'false');
  else if (!is.isOn(bar)) attrs.bind('showTodayButton', bar.value ?? '');
  const picked = attrs.takeEvent('onSelect');
  if (picked) attrs.on('gogDateSelect', picked.value ?? '');
  el.dropLooks(
    'showIcon',
    'iconDisplay',
    'icon',
    'iconAriaLabel',
    'showOnFocus',
    'showOtherMonths',
    'selectOtherMonths',
    'touchUI',
    'showWeek',
    'keepInvalid',
    'todayButtonStyleClass',
    'clearButtonStyleClass',
    'responsiveOptions',
    'shortYearCutoff',
    'hideOnDateTimeSelect',
    'focusTrap',
  );
  for (const name of ['selectionMode', 'timeOnly', 'dataType']) attrs.take(name);
  el.dropFeatures(
    'disabledDates',
    'disabledDays',
    'stepHour',
    'stepSecond',
    'onShow',
    'onClose',
    'onClearClick',
    'onTodayClick',
    'onMonthChange',
    'onYearChange',
    'onInput',
  );
  if (el.takeSlot('inputicon')) {
    el.check('its #inputicon went: the calendar button and clearable are built in');
  }
  el.leftoverSlots();
  cleared(el, 'valueChange', '$event ??');
  el.use('datepicker', 'GogDatepickerComponent');
  return el.emit('gog-datepicker');
});
