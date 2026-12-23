import { write } from '../attrs.cjs';
import type { El } from '../element.cjs';
import { common, size, unwrapEvent } from '../fields.cjs';
import { iconName } from '../icons.cjs';
import { severity } from '../severity.cjs';
import { asContent, iconMarkup } from './actions.cjs';

export function divider(el: El): string {
  const { attrs } = el;
  common(el);
  attrs.rename('layout', 'orientation');
  attrs.rename('type', 'variant');
  if (el.text() === '') attrs.take('align');
  el.dropLooks('align');
  el.use('divider', 'GogDividerComponent');
  return el.emit('gog-divider');
}

export function tag(el: El): string {
  const { attrs, is } = el;
  common(el);
  const plain = !attrs.has('severity');
  severity(el, 'variant', 'info', { absent: 'info' });
  if (plain) el.check('a tag with no severity was in the primary colour: it is "info" now');
  const rounded = attrs.take('rounded');
  if (rounded && is.literal(rounded) === undefined) {
    attrs.bind('shape', `${rounded.value} ? 'pill' : 'rounded'`);
  } else if (is.isOn(rounded)) attrs.set('shape', 'pill');
  const icon = leadingIcon(el, 'gogTagIcon', () => el.use('tag', 'GogTagIconDirective'));
  const value = asContent(el, attrs.take('value'));
  el.leftoverSlots();
  el.use('tag', 'GogTagComponent');
  return el.emit('gog-tag', [icon, value, el.inner()].filter((s) => s.trim()).join(' '));
}

/** `iconName` where the glyph is known, or the old markup in the component's icon slot. */
function leadingIcon(el: El, slot: string, use: () => void): string {
  const attr = el.attrs.take('icon');
  if (!attr) return '';
  const known = iconName(String(el.is.literal(attr) ?? ''));
  if (known) {
    el.attrs.set('iconName', known);
    return '';
  }
  use();
  return `<ng-template ${slot}>${iconMarkup(el, attr)}</ng-template>`;
}

export function carousel(el: El): string {
  const { attrs, is } = el;
  common(el);
  for (const name of ['aria-label', 'attr.aria-label']) attrs.rename(name, 'ariaLabel');
  const items = attrs.rename('value', 'items');

  const visible = attrs.get('numVisible');
  if (visible && String(is.literal(visible)) === '1') attrs.remove(visible);
  else el.number('numVisible', 'itemsPerView');
  const scroll = attrs.take('numScroll');
  if (scroll && String(is.literal(scroll)) !== '1') {
    el.todo(`it moved by numScroll="${scroll.value}" slides: it moves by one here`);
  }
  const circular = attrs.take('circular');
  if (circular && is.isOn(circular)) attrs.set('loop');
  else if (circular && !is.isOff(circular)) attrs.bind('loop', is.expression(circular));
  el.number('autoplayInterval');
  if (attrs.has('autoplayInterval') && !attrs.has('loop')) {
    el.check('it went round while it played: without loop it stops at the last slide');
  }

  const dots = attrs.take('showIndicators');
  if (dots && is.literal(dots) === undefined) {
    attrs.bind('indicator', `${is.expression(dots)} ? 'dots' : 'none'`);
  } else if (dots && is.isOff(dots)) attrs.set('indicator', 'none');
  const arrows = attrs.rename('showNavigators', 'showArrows');
  if (arrows && is.isOn(arrows)) attrs.remove(arrows);

  const page = attrs.rename('page', 'activeIndex');
  if (page?.kind === 'static') page.kind = 'input';
  unwrapEvent(el, 'onPage', 'activeIndexChange', 'page');
  const orientation = attrs.take('orientation');
  if (orientation && is.literal(orientation) !== 'horizontal') {
    el.todo('a vertical carousel has no counterpart: this one is horizontal');
  }
  const responsive = attrs.take('responsiveOptions');
  if (responsive) {
    el.todo(`[responsiveOptions]="${responsive.value}" is gone: bind itemsPerView to the width`);
  }
  el.dropLooks(
    'verticalViewPortHeight',
    'contentClass',
    'indicatorsContentClass',
    'indicatorsContentStyle',
    'indicatorStyleClass',
    'indicatorStyle',
    'prevButtonProps',
    'nextButtonProps',
  );

  const slide = el.takeSlot('item');
  let inner = '';
  if (slide) {
    const name = slide.variable();
    const typed =
      items?.kind === 'input' ? ` ${write({ ...items, name: 'gogCarouselItemTypeOf' })}` : '';
    el.use('carousel', 'GogCarouselItemDirective');
    inner = `<ng-template gogCarouselItem${typed}${name ? ` let-${name}` : ''}>${slide.inner()}</ng-template>`;
  } else {
    el.todo(
      'its items are drawn as photos, { src, alt, caption }: give it a gogCarouselItem template',
    );
  }
  el.leftoverSlots();
  if (!attrs.has('ariaLabel'))
    el.check('give the carousel an ariaLabel, such as "Photos of the room"');
  el.use('carousel', 'GogCarouselComponent');
  return el.emit('gog-carousel', inner + el.inner());
}

/**
 * `<p-timeline>` → `<gog-timeline>`: its content goes in as it is. The time PrimeNG had none of is
 * drawn here when an event has a `date`, so the reader of the report is told to look.
 */
export function timeline(el: El): string | null {
  const { attrs, is } = el;
  const layout = attrs.get('layout');
  if (layout && is.literal(layout) !== 'vertical') {
    return el.stuck('gog-timeline is vertical only: convert it by hand');
  }
  common(el);
  attrs.take('layout');
  for (const name of ['aria-label', 'attr.aria-label']) attrs.rename(name, 'ariaLabel');
  const events = attrs.rename('value', 'events');
  const align = attrs.take('align');
  if (align && is.literal(align) !== 'left') {
    el.todo(`it had align="${align.value}": the events are on one side of the line here`);
  }

  const slot = (from: string, to: string, directive: string): string => {
    const template = el.takeSlot(from);
    if (!template) return '';
    const name = template.variable();
    const typed = events?.kind === 'input' ? ` ${write({ ...events, name: `${to}TypeOf` })}` : '';
    el.use('timeline', directive);
    return `<ng-template ${to}${typed}${name ? ` let-${name}` : ''}>${template.inner()}</ng-template>`;
  };
  const marker = slot('marker', 'gogTimelineMarker', 'GogTimelineMarkerDirective');
  const content = slot('content', 'gogTimelineEvent', 'GogTimelineEventDirective');
  if (el.slot('opposite')) {
    el.todo(
      'what was opposite the content: a time is drawn there by eventDate and timePosition="beside", anything else goes in gogTimelineEvent',
    );
  }
  el.leftoverSlots();
  el.check(
    'an event with a date field has its time drawn: take it out of the template, or point eventDate elsewhere',
  );
  el.use('timeline', 'GogTimelineComponent');
  return el.emit('gog-timeline', marker + content + el.inner());
}

export function chip(el: El): string {
  const { attrs } = el;
  common(el);
  const label = asContent(el, attrs.take('label'));
  attrs.rename('image', 'avatarUrl');
  attrs.rename('alt', 'avatarAlt');
  const attr = attrs.take('icon');
  const known = iconName(String(el.is.literal(attr) ?? ''));
  if (known) attrs.set('iconName', known);
  const icon = known ? '' : iconMarkup(el, attr);
  el.dropLooks('removeIcon', 'chipProps');
  const removed = attrs.takeEvent('onRemove');
  if (removed) attrs.on('gogRemove', removed.value ?? '');
  el.dropFeatures('onImageError');
  // A chip here is a button unless told otherwise; PrimeNG's is a label.
  const click = attrs.takeEvent('click');
  if (click) attrs.on('gogClick', click.value ?? '');
  else attrs.bind('clickable', 'false');
  el.leftoverSlots();
  el.use('chip', 'GogChipComponent');
  return el.emit('gog-chip', [icon, label, el.inner()].filter((s) => s.trim()).join(' '));
}

export function skeleton(el: El): string {
  const { attrs, is } = el;
  common(el);
  const shape = is.literal(attrs.take('shape'));
  attrs.set('shape', shape === 'circle' ? 'circle' : 'rect');
  const side = attrs.take('size');
  if (side) {
    for (const name of ['width', 'height']) attrs.put(side.kind, name, side.value);
  } else {
    if (!attrs.has('width')) attrs.set('width', '100%');
    if (!attrs.has('height')) attrs.set('height', '1rem');
  }
  const radius = attrs.take('borderRadius');
  if (radius) {
    if (attrs.has('style')) el.template.report.look('borderRadius');
    else if (radius.kind === 'static') attrs.set('style', `--gog-skeleton-radius: ${radius.value}`);
    else attrs.bind('style.--gog-skeleton-radius', radius.value ?? '');
  }
  if (is.literal(attrs.get('animation')) !== 'none') attrs.take('animation');
  el.use('skeleton', 'GogSkeletonComponent');
  return el.emit('gog-skeleton');
}

/** Shared by `p-badge` and the two that put a badge on something. */
function hiddenWhen(el: El): string | null {
  const attr = el.attrs.take('badgeDisabled');
  return attr && !el.is.isOff(attr) ? el.is.expression(attr) : null;
}

export function badge(el: El): string {
  const { attrs } = el;
  common(el);
  const badgeSize = attrs.take('badgeSize');
  if (badgeSize) attrs.put(badgeSize.kind, 'size', badgeSize.value);
  size(el);
  severity(el, 'variant', 'neutral', { absent: 'neutral' });
  if (!attrs.has('value')) attrs.set('dot');
  const hidden = hiddenWhen(el);
  el.use('badge', 'GogBadgeComponent');
  const out = el.emit('gog-badge');
  return hidden ? `@if (!(${hidden})) { ${out} }` : out;
}

/** `pBadge` and `p-overlaybadge`, which are one directive here. */
function badgeOn(el: El): void {
  const { attrs } = el;
  common(el);
  const value = attrs.take('value');
  if (value) attrs.put(value.kind, 'gogBadge', value.value);
  else {
    attrs.set('gogBadge');
    attrs.set('badgeDot');
  }
  severity(el, 'badgeVariant', 'neutral', { absent: 'neutral' });
  attrs.rename('badgeDisabled', 'badgeHidden');
  el.dropLooks('badgeSize', 'size', 'badgeStyle', 'badgeStyleClass');
  el.use('badge', 'GogBadgeDirective');
}

/** `pBadge`, on any element: what it sits on may be a component with a rule of its own. */
export function badgeDirective(el: El): void {
  if (!el.attrs.has('pBadge')) return;
  const { attrs } = el;
  attrs.take('pBadge');
  // On a button both read `severity` and `size`.
  const shared =
    el.tag.startsWith('p-') || attrs.has('pButton')
      ? ['severity', 'size'].flatMap((name) => attrs.get(name) ?? []).map((attr) => ({ ...attr }))
      : [];
  badgeOn(el);
  attrs.list.push(...shared);
  el.template.report.count('pBadge');
}

export function overlayBadge(el: El): string {
  badgeOn(el);
  if (!el.attrs.has('style')) el.attrs.set('style', 'display: inline-flex');
  return el.emit('span');
}

export function spinner(el: El): string {
  common(el);
  el.dropLooks('strokeWidth', 'fill', 'animationDuration');
  const sized = el.attrs.get('style') ?? el.attrs.get('ngStyle');
  if (sized && /width|height/.test(sized.value ?? '')) {
    el.check('its size came from a style: use size, or the --gog-spinner-size-* tokens');
  }
  el.use('spinner', 'GogSpinnerComponent');
  return el.emit('gog-spinner');
}

export function progressbar(el: El): string {
  const { attrs, is } = el;
  common(el);
  // PrimeNG writes the number unless told not to; here it is the other way round.
  const show = attrs.get('showValue');
  const busy = is.literal(attrs.get('mode')) === 'indeterminate';
  if (!show && !busy) attrs.set('showValue');
  else if (is.isOff(show) || busy) attrs.take('showValue');
  el.number('value');
  el.dropLooks('color', 'valueStyleClass');
  const unit = attrs.take('unit');
  if (unit && is.literal(unit) !== '%') el.check('the value was written with its own unit');
  el.leftoverSlots();
  el.use('progressbar', 'GogProgressbarComponent');
  return el.emit('gog-progressbar');
}

const ALERTS = { absent: 'info' };

export function message(el: El): string {
  const { attrs } = el;
  common(el);
  size(el);
  if (attrs.take('size')) el.template.report.look('size');
  el.dropLooks('variant', 'closeIcon');
  severity(el, 'severity', 'accent', ALERTS);
  const slot = el.takeSlot('icon');
  const attr = attrs.take('icon');
  const known = iconName(String(el.is.literal(attr) ?? ''));
  if (known) attrs.set('iconName', known);
  let icon = known ? '' : iconMarkup(el, attr);
  if (slot) icon = slot.inner().trim();
  if (icon) {
    el.use('alert', 'GogAlertIconDirective');
    icon = `<ng-template gogAlertIcon>${icon}</ng-template>`;
  }
  attrs.rename('closable', 'dismissible');
  const closed = attrs.takeEvent('onClose');
  if (closed) attrs.on('dismissed', closed.value ?? '');
  if (attrs.has('escape')) el.dropFeatures('escape');
  el.dropFeatures('life');
  const text = asContent(el, attrs.take('text'));
  el.leftoverSlots();
  el.use('alert', 'GogAlertComponent');
  return el.emit('gog-alert', [icon, text, el.inner()].filter((s) => s.trim()).join(' '));
}

export function avatar(el: El): string {
  const { attrs } = el;
  common(el);
  size(el);
  attrs.rename('image', 'src');
  attrs.rename('label', 'initials');
  const icon = attrs.take('icon');
  const known = iconName(String(el.is.literal(icon) ?? ''));
  if (known && known !== 'user') attrs.set('iconName', known);
  else if (icon && !known) el.check('its icon has no counterpart: it shows the person icon');
  if (el.is.literal(attrs.get('shape')) !== 'circle') attrs.set('shape', 'rounded');
  else attrs.take('shape');
  attrs.rename('ariaLabel', 'name');
  if (!attrs.has('name')) el.check('an avatar needs a name: it is what a screen reader says');
  el.dropFeatures('onImageError');
  el.use('avatar', 'GogAvatarComponent');
  return el.emit('gog-avatar');
}

export function avatarGroup(el: El): string {
  common(el);
  el.use('avatar', 'GogAvatarGroupComponent');
  return el.emit('gog-avatar-group');
}

export function scrollPanel(el: El): string {
  common(el);
  el.dropLooks('step');
  el.use('scroll', 'GogScrollComponent');
  return el.emit('gog-scroll');
}
