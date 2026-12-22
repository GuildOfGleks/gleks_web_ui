import type { El } from '../element.cjs';
import { common } from '../fields.cjs';
import { slotAs } from './fields.cjs';

const MOVES = [
  'onMoveToTarget',
  'onMoveAllToTarget',
  'onMoveToSource',
  'onMoveAllToSource',
  'onTargetReorder',
];

/**
 * `<p-picklist [source] [target]>` → `<gog-picklist [options] [(value)]>`. The value is the target
 * list as it was, of whole objects. What no rule can do is said: `options` holds both lists here.
 */
export function picklist(el: El): string | null {
  const { attrs, is, template } = el;
  const [source, target] = [attrs.get('source'), attrs.get('target')];
  if (!source || !target)
    return el.stuck('gog-picklist needs both of its lists, and one is not here');
  common(el);
  attrs.remove(source);
  attrs.remove(target);
  const from = is.expression(source);
  const to = is.expression(target);
  attrs.bind('options', from);
  attrs.bind('optionValue', 'null');
  const signal = /^(\w+)\(\)$/.exec(to)?.[1];
  if (signal && template.signals.has(signal)) attrs.put('both', 'value', signal);
  else if (is.isSimple(to)) attrs.put('both', 'value', to);
  else {
    attrs.bind('value', to);
    el.todo(`[target]="${to}" was changed in place: (valueChange) has the new list`);
  }
  const same = attrs.has('dataKey')
    ? ''
    : ', the same objects, or copies with dataKey naming the field that tells them apart';
  el.todo(
    `options is both lists together here, and nothing leaves it: "${from}" has to hold what "${to}" starts with as well${same}`,
  );

  for (const [header, label] of [
    ['sourceHeader', 'sourceLabel'],
    ['targetHeader', 'targetLabel'],
  ]) {
    attrs.rename(header, label);
    const slot = el.slot(header.toLowerCase());
    const text = slot?.text();
    if (!slot || !text) continue;
    slot.omit();
    if (!attrs.has(label)) attrs.set(label, text);
  }

  const slot = el.takeSlot('item', 'option');
  let label: string | null = null;
  let row = '';
  if (slot) {
    const name = slot.variable();
    const said = [...template.raw(slot.node).matchAll(/\{\{([\s\S]*?)\}\}/g)];
    for (const [, expression] of said) label ??= name ? is.firstPath(expression, name) : null;
    row = slotAs(el, slot, 'gogPicklistOption', 'gogPicklistOptionTypeOf');
    el.use('picklist', 'GogPicklistOptionDirective');
  }
  if (label && label !== 'name') attrs.set('optionLabel', label);
  else if (!label) {
    el.todo(
      'optionLabel is the field a row is searched and announced by: "name" unless it is given',
    );
  }

  const by = attrs.take('filterBy');
  const shown = ['showSourceFilter', 'showTargetFilter'].map((name) => attrs.take(name));
  if (by && !shown.every((attr) => attr && is.isOff(attr))) {
    attrs.set('filter');
    const fields = String(is.literal(by) ?? by.value);
    if (fields !== (label ?? 'name')) {
      el.todo(
        `the search looked in ${fields}: here it looks in the label, or give it a filterMatch`,
      );
    }
  }
  const hints = ['sourceFilterPlaceholder', 'targetFilterPlaceholder'].map((n) => attrs.take(n));
  const hint = hints.find((attr) => attr);
  if (hint) attrs.put(hint.kind, 'filterPlaceholder', hint.value);

  if (!is.isOff(attrs.get('showTargetControls') ?? ON)) attrs.set('reorder');
  for (const name of ['showSourceControls', 'showTargetControls']) attrs.take(name);
  for (const name of ['sourceStyle', 'targetStyle']) {
    const height = is.object(attrs.take(name)?.value ?? '')?.get('height');
    const length = height && /^'([^']+)'$/.exec(height)?.[1];
    if (length) attrs.set('height', length);
  }

  const statements = new Set<string>();
  for (const name of MOVES) {
    const statement = attrs.event(name)?.value?.trim();
    if (!statement || is.reads(statement, '$event')) continue;
    attrs.takeEvent(name);
    statements.add(statement.replace(/;$/, ''));
  }
  if (statements.size) attrs.on('valueChange', [...statements].join('; '));
  el.dropFeatures(...MOVES, 'onSourceReorder', 'onSourceSelect', 'onTargetSelect');
  el.dropFeatures('onSourceFilter', 'onTargetFilter');
  const drag = attrs.take('dragdrop');
  if (drag && !is.isOff(drag)) el.check('its rows were dragged: they move by buttons and keys');
  el.dropLooks('responsive', 'breakpoint', 'stripedRows', 'keepSelection', 'trackBy');
  el.dropLooks('sourceTrackBy', 'targetTrackBy', 'buttonProps', 'filterLocale', 'filterMatchMode');
  for (const name of [
    'metaKeySelection',
    'autoOptionFocus',
    'scrollHeight',
    'vertical',
    'tabindex',
  ])
    attrs.take(name);

  el.leftoverSlots();
  el.use('picklist', 'GogPicklistComponent');
  const rest = el.inner().trim() ? el.inner() : '';
  return el.emit('gog-picklist', row + rest);
}

/** What `showTargetControls` is when nothing is said. */
const ON = { kind: 'static', name: '', value: '', space: '' } as const;
