import type { El } from '../element.cjs';
import { common } from '../fields.cjs';

/** What a handler read off PrimeNG's event, off this library's. */
const EVENT = { first: '$event.first', rows: '$event.pageSize', page: '($event.page - 1)' };
const WHOLE = '{ first: $event.first, rows: $event.pageSize, page: $event.page - 1 }';

/** `<p-paginator>` → `<gog-paginator>`, whose pages count from 1. */
export function paginator(el: El): string {
  const { attrs, is } = el;
  const simple = (text: string): string =>
    is.isSimple(text) || /^\d+$/.test(text) ? text : `(${text})`;
  common(el);
  const rows = attrs.take('rows');
  if (rows) attrs.put(rows.kind === 'static' ? 'input' : rows.kind, 'pageSize', rows.value);
  const first = attrs.take('first');
  if (first && String(is.literal(first)) !== '0') {
    const size = rows ? (rows.value ?? '').trim() : '10';
    attrs.bind('page', `${simple((first.value ?? '').trim())} / ${simple(size)} + 1`);
    if (first.kind === 'both') attrs.on('gogPaginate', `${first.value} = $event.first`);
  }
  if (attrs.rename('rowsPerPageOptions', 'pageSizeOptions')) attrs.set('showPageSizeSelect');

  const changed = attrs.takeEvent('onPageChange');
  if (changed) {
    const statement = is.mapEvent(changed.value ?? '', EVENT, WHOLE);
    if (statement === null) {
      el.todo(`(onPageChange)="${changed.value}": (gogPaginate) has page, pageSize and first`);
    } else attrs.on('gogPaginate', statement);
  }

  const shown = attrs.take('showCurrentPageReport');
  const report = attrs.take('currentPageReportTemplate');
  if (report && shown && !is.isOff(shown)) {
    el.todo(`the text beside it was ${is.expression(report)}: write it next to the paginator`);
  }
  el.dropLooks(
    'style',
    'alwaysShow',
    'showFirstLastIcon',
    'showPageLinks',
    'showJumpToPageDropdown',
    'showJumpToPageInput',
    'dropdownScrollHeight',
    'locale',
  );
  for (const name of ['dropdownAppendTo', 'appendTo']) attrs.take(name);
  el.number('pageLinkSize', 'visiblePages');
  el.number('totalRecords');
  el.leftoverSlots();
  el.use('paginator', 'GogPaginatorComponent');
  return el.emit('gog-paginator');
}
