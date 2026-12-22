import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import type { GogDateRange } from '@guildofgleks/ui/shared/date';

import { GogDatepickerComponent } from '../datepicker.component';
import { GogCalendarComponent, type GogDatepickerValue } from './calendar.component';
import { floorTo, formatWithout } from './date-precision';

describe('date precision', () => {
  it('floors a date to its month or year, at midnight', () => {
    const at = new Date(2026, 5, 15, 14, 30);
    expect(floorTo(at, 'day')).toEqual(new Date(2026, 5, 15));
    expect(floorTo(at, 'month')).toEqual(new Date(2026, 5, 1));
    expect(floorTo(at, 'year')).toEqual(new Date(2026, 0, 1));
  });

  it('takes the day out of a pattern and keeps its order and separator', () => {
    expect(formatWithout('dd.MM.yyyy HH:mm', 'month')).toBe('MM.yyyy');
    expect(formatWithout('MM/dd/yyyy', 'month')).toBe('MM/yyyy');
    expect(formatWithout('yyyy-MM-dd', 'month')).toBe('yyyy-MM');
    expect(formatWithout('yyyy-MM-dd', 'year')).toBe('yyyy');
  });
});

describe('GogCalendarComponent — months and years', () => {
  let fixture: ComponentFixture<GogCalendarComponent>;
  let root: HTMLElement;
  const picked: GogDatepickerValue[] = [];

  const set = async (inputs: Record<string, unknown>) => {
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  };
  const titles = () =>
    Array.from(root.querySelectorAll<HTMLElement>('.gog-calendar__title')).map((el) =>
      el.textContent!.trim(),
    );
  const cells = () => Array.from(root.querySelectorAll<HTMLButtonElement>('.gog-calendar__pick'));
  const cell = (label: string) => cells().find((el) => el.textContent!.trim() === label)!;
  const press = async (el: HTMLElement) => {
    el.click();
    await fixture.whenStable();
  };
  const title = (index = 0) =>
    root.querySelectorAll<HTMLElement>('.gog-calendar__title--button')[index];
  const key = async (name: string) => {
    root
      .querySelector('.gog-calendar__grid')!
      .dispatchEvent(new KeyboardEvent('keydown', { key: name, bubbles: true }));
    await fixture.whenStable();
  };

  beforeEach(async () => {
    picked.length = 0;
    fixture = TestBed.createComponent(GogCalendarComponent);
    root = fixture.nativeElement;
    document.body.append(root);
    fixture.componentInstance.gogDateSelect.subscribe((value) => picked.push(value));
    await set({ locale: 'en-US', firstDayOfWeek: 1, defaultMonth: new Date(2026, 5, 15) });
  });
  afterEach(() => root.remove());

  it('goes from the title to a year, a month and back to its days, picking nothing', async () => {
    expect(title().getAttribute('aria-label')).toBe('June 2026, choose month');
    await press(title());
    expect(titles()).toEqual(['2026']);
    expect(cells().length).toBe(12);
    expect(document.activeElement).toBe(cell('Jun'));
    expect(cell('Jun').getAttribute('aria-label')).toBe('June 2026');

    await press(title());
    expect(titles()).toEqual(['2020 – 2029']);
    expect(cells().map((el) => el.textContent!.trim())).toContain('2030');
    expect(cell('2019').classList).toContain('gog-calendar__day--outside');
    expect(root.querySelector('.gog-calendar__title--button')).toBeNull();

    await press(cell('2023'));
    expect(titles()).toEqual(['2023']);
    expect(document.activeElement).toBe(cell('Jun'));
    await press(cell('Feb'));
    expect(titles()).toEqual(['February 2023']);
    expect(document.activeElement?.textContent?.trim()).toBe('1');
    expect(fixture.componentInstance.value()).toBeNull();
    expect(picked).toEqual([]);
  });

  it('jumps in the month whose title was pressed', async () => {
    await set({ numberOfMonths: 2 });
    await press(title(1));
    expect(document.activeElement).toBe(cell('Jul'));
    await press(cell('Mar'));
    expect(titles()).toEqual(['February 2026', 'March 2026']);
  });

  it('keeps a day Tab can reach after paging with the buttons', async () => {
    await press(root.querySelectorAll<HTMLElement>('.gog-calendar__nav')[2]);
    expect(titles()).toEqual(['July 2026']);
    expect(root.querySelectorAll('.gog-calendar__day[tabindex="0"]').length).toBe(1);
  });

  it('picks a month as its first day', async () => {
    await set({ precision: 'month', value: new Date(2026, 5, 15, 14, 30), showTime: true });
    expect(titles()).toEqual(['2026']);
    expect(cell('Jun').classList).toContain('gog-calendar__day--selected');
    expect(root.querySelector('.gog-calendar__time')).toBeNull();
    await press(cell('Sep'));
    expect(picked).toEqual([new Date(2026, 8, 1)]);

    await press(title());
    await press(cell('2028'));
    expect(titles()).toEqual(['2028']);
    expect(picked.length).toBe(1);
  });

  it('picks a year, and pages by decades', async () => {
    await set({ precision: 'year' });
    expect(titles()).toEqual(['2020 – 2029']);
    const [back, on] = Array.from(root.querySelectorAll<HTMLElement>('.gog-calendar__nav'));
    expect(back.getAttribute('aria-label')).toBe('Previous years');
    await press(on);
    expect(titles()).toEqual(['2030 – 2039']);
    await press(cell('2031'));
    expect(picked).toEqual([new Date(2031, 0, 1)]);
  });

  it('counts min and max by whole months, and asks disabledDates only where a month is picked', async () => {
    const none = () => true;
    await set({ min: new Date(2026, 3, 20), max: new Date(2026, 8, 10), disabledDates: none });
    const enabled = () =>
      cells()
        .filter((el) => !el.disabled)
        .map((el) => el.textContent!.trim());
    await press(title());
    expect(enabled()).toEqual(['Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep']);
    await set({ precision: 'month' });
    expect(enabled()).toEqual([]);
    await set({ disabledDates: (date: Date) => date.getMonth() === 4 });
    expect(enabled()).toEqual(['Apr', 'Jun', 'Jul', 'Aug', 'Sep']);
  });

  it('takes a range of months', async () => {
    await set({ precision: 'month', selectionMode: 'range' });
    await press(cell('Aug'));
    await press(cell('Mar'));
    expect(picked).toEqual([{ start: new Date(2026, 2, 1), end: new Date(2026, 7, 1) }]);
    expect(root.querySelectorAll('.gog-calendar__day--in-range').length).toBe(6);
    expect(cell('Mar').classList).toContain('gog-calendar__day--range-start');
  });

  it('moves by the keyboard, over the year as well', async () => {
    await set({ precision: 'month' });
    await key('ArrowDown');
    expect(document.activeElement).toBe(cell('Sep'));
    await key('Home');
    expect(document.activeElement).toBe(cell('Jul'));
    await key('End');
    await key('ArrowDown');
    await key('ArrowRight');
    expect(titles()).toEqual(['2027']);
    expect(document.activeElement).toBe(cell('Jan'));
    await key('PageUp');
    await key('Enter');
    expect(picked).toEqual([new Date(2026, 0, 1)]);

    await set({ precision: 'year' });
    await key('Home');
    expect(document.activeElement).toBe(cell('2025'));
    await key('PageDown');
    expect(titles()).toEqual(['2030 – 2039']);
  });

  it('names the selecting button after what it selects', async () => {
    const today = () => root.querySelector<HTMLElement>('.gog-calendar__today')!;
    await set({ precision: 'month', showThisMonthButton: true });
    expect(today().textContent!.trim()).toBe('This month');
    expect(root.querySelector('.gog-calendar__action--this-month')).toBeNull();
    await press(today());
    expect(picked).toEqual([floorTo(new Date(), 'month')]);
    await set({ precision: 'year' });
    expect(today().textContent!.trim()).toBe('This year');
  });
});

describe('GogDatepickerComponent — precision', () => {
  async function field(inputs: Record<string, unknown>, format?: string) {
    TestBed.configureTestingModule({
      providers: format ? [{ provide: GOG_CONFIG, useValue: { datepicker: { format } } }] : [],
    });
    const fixture = TestBed.createComponent(GogDatepickerComponent);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    const type = async (text: string) => {
      input.value = text;
      input.dispatchEvent(new Event('input'));
      await fixture.whenStable();
    };
    return { fixture, input, type };
  }
  const value = new Date(2026, 11, 17);

  it('shows and reads a month', async () => {
    const { fixture, input, type } = await field({ precision: 'month', value });
    expect(input.value).toBe('12.2026');
    await type('03.2027');
    expect(fixture.componentInstance.value()).toEqual(new Date(2027, 2, 1));
  });

  it('shows and reads a year, and a range of months', async () => {
    const { fixture, input, type } = await field({ precision: 'year', value });
    expect(input.value).toBe('2026');
    await type('2030');
    expect(fixture.componentInstance.value()).toEqual(new Date(2030, 0, 1));
    const range: GogDateRange = { start: value, end: new Date(2027, 1, 1) };
    fixture.componentRef.setInput('precision', 'month');
    fixture.componentRef.setInput('selectionMode', 'range');
    fixture.componentRef.setInput('value', range);
    await fixture.whenStable();
    (document.activeElement as HTMLElement | null)?.blur();
    input.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
    expect(input.value).toBe('12.2026 — 02.2027');
  });

  it('follows the app’s own format, and an explicit one over it', async () => {
    const { fixture, input, type } = await field({ precision: 'month', value }, 'yyyy-MM-dd');
    expect(input.value).toBe('2026-12');
    fixture.componentRef.setInput('format', 'dd/MM/yyyy');
    await fixture.whenStable();
    expect(input.value).toBe('17/12/2026');
    await type('17/11/2026');
    expect(fixture.componentInstance.value()).toEqual(new Date(2026, 10, 1));
  });

  it('closes on a month picked, whatever showTime says', async () => {
    const { fixture } = await field({ precision: 'month', value, showTime: true });
    const root = fixture.nativeElement as HTMLElement;
    root.querySelector<HTMLElement>('.gog-datepicker__toggle')!.click();
    await fixture.whenStable();
    root.querySelector<HTMLElement>('.gog-calendar__pick')!.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.isOpen()).toBe(false);
    expect(fixture.componentInstance.value()).toEqual(new Date(2026, 0, 1));
  });
});
