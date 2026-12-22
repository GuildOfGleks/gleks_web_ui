import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GOG_CONFIG, type GogSchedulerView } from '@guildofgleks/ui/shared';
import { GogSchedulerEventDirective } from './scheduler-event.directive';
import {
  GogSchedulerComponent,
  type GogSchedulerEventChange,
  type GogSchedulerEventClick,
  type GogSchedulerPlace,
  type GogSchedulerRange,
  type GogSchedulerSlot,
} from './scheduler.component';

interface Booking {
  title: string;
  start: Date | string;
  end?: Date | string;
  allDay?: boolean;
  variant?: string;
}

/** Wednesday 17 June 2026, local wall time, so the specs hold in any runner zone. */
const at = (day: number, hour = 0, minute = 0) => new Date(2026, 5, day, hour, minute);

describe('GogSchedulerComponent', () => {
  let fixture: ComponentFixture<GogSchedulerComponent<Booking>>;
  let component: GogSchedulerComponent<Booking>;

  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function all<E extends Element = HTMLElement>(selector: string): E[] {
    return Array.from(host().querySelectorAll<E>(selector));
  }

  function title(): string {
    return host().querySelector('.gog-scheduler__title')?.textContent?.trim() ?? '';
  }

  /** A month cell's day button, by its day of the month, skipping the neighbouring months. */
  function dayButton(day: number): HTMLButtonElement {
    return all<HTMLButtonElement>('.gog-scheduler__day:not(.gog-scheduler__day--outside)').find(
      (button) => button.textContent?.trim() === String(day),
    )!;
  }

  /** The event buttons drawn over a month day: every bar whose span covers it. */
  function eventsOn(day: number): HTMLButtonElement[] {
    const key = Number(dayButton(day).dataset['day']);
    const week = dayButton(day).closest('.gog-scheduler__week')!;
    return Array.from(week.querySelectorAll<HTMLButtonElement>('.gog-scheduler__event')).filter(
      (bar) => {
        const first = Number(bar.dataset['day']);
        const last = Number(bar.dataset['last'] ?? bar.dataset['day']);
        return first <= key && key <= last;
      },
    );
  }

  function textOn(day: number): string {
    return eventsOn(day)
      .map((event) => event.textContent)
      .join(' ');
  }

  function moreOn(day: number): HTMLButtonElement | null {
    return host().querySelector<HTMLButtonElement>(
      `.gog-scheduler__more[data-day="${dayButton(day).dataset['day']}"]`,
    );
  }

  function toolbarButton(name: string): HTMLButtonElement {
    return all<HTMLButtonElement>('.gog-scheduler__toolbar button').find(
      (button) => button.getAttribute('aria-label') === name || button.textContent?.trim() === name,
    )!;
  }

  async function set(inputs: Record<string, unknown>): Promise<void> {
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function press(element: Element, key: string): Promise<void> {
    element.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  beforeAll(() => {
    // jsdom lays nothing out and has no element scrolling; the hour grid scrolls to an hour on open.
    Element.prototype.scrollTo ??= () => undefined;
  });

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [GogSchedulerComponent] }).compileComponents();
    fixture = TestBed.createComponent(GogSchedulerComponent<Booking>);
    component = fixture.componentInstance;
    await set({ locale: 'en-US', firstDayOfWeek: 1, date: at(17) });
  });

  /** The slot or day button of a place, by its day, minute and resource position. */
  function place(day: number, minute: number | null, resource: number | null = null): HTMLElement {
    const at_ = at(day).getTime();
    return host().querySelector<HTMLElement>(
      (minute === null ? `[data-kind="day"]` : `[data-kind="slot"][data-minute="${minute}"]`) +
        `[data-day="${at_}"]` +
        (resource === null ? '' : `[data-resource="${resource}"]`),
    )!;
  }

  function menuItem(name: string): HTMLButtonElement {
    return Array.from(document.querySelectorAll<HTMLButtonElement>('[gogMenuItem]')).find((item) =>
      item.textContent?.includes(name),
    )!;
  }

  async function rightClick(element: Element): Promise<void> {
    element.dispatchEvent(new MouseEvent('contextmenu', { bubbles: true, cancelable: true }));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  /** A mouse drag from one element to another, over what jsdom cannot lay out. */
  async function drag(from: Element, to: Element, letGo = true): Promise<void> {
    const pointer = (type: string, x: number) =>
      Object.assign(new MouseEvent(type, { bubbles: true, button: 0, clientX: x, clientY: x }), {
        pointerId: 1,
        pointerType: 'mouse',
      });
    let under = from;
    document.elementsFromPoint = () => [under];
    from.dispatchEvent(pointer('pointerdown', 0));
    under = to;
    from.dispatchEvent(pointer('pointermove', 50));
    if (letGo) from.dispatchEvent(pointer('pointerup', 50));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  describe('closed time', () => {
    const workingHours = [{ days: [1, 2, 3, 4, 5], start: '08:00', end: '17:00' }];

    it('marks closed slots and days, and does not answer a press on one', async () => {
      const pressed: GogSchedulerSlot[] = [];
      component.gogSlotClick.subscribe((slot) => pressed.push(slot));
      await set({ view: 'week', workingHours });
      const early = place(17, 7 * 60);
      expect(early.getAttribute('aria-disabled')).toBe('true');
      expect(early.classList).toContain('gog-scheduler__slot--closed');
      early.click();
      expect(pressed).toEqual([]);
      place(17, 8 * 60).click();
      expect(pressed.length).toBe(1);

      await set({ view: 'month' });
      expect(dayButton(20).getAttribute('aria-disabled')).toBe('true');
      expect(dayButton(17).hasAttribute('aria-disabled')).toBe(false);
      dayButton(20).click();
      expect(pressed.length).toBe(1);
    });

    it('draws a blocked interval and names its slots with the reason', async () => {
      await set({
        view: 'day',
        blocked: [{ start: at(17, 10), end: at(17, 12), label: 'Maintenance' }],
      });
      expect(all('.gog-scheduler__block').map((b) => b.textContent?.trim())).toEqual([
        'Maintenance',
      ]);
      expect(place(17, 10 * 60).getAttribute('aria-label')).toContain('Maintenance');
      expect(place(17, 12 * 60).getAttribute('aria-label')).not.toContain('Maintenance');
    });

    it('offers no new event on a closed slot', async () => {
      await set({ view: 'week', readonly: false, workingHours });
      await rightClick(place(17, 6 * 60));
      expect(menuItem('New event').disabled).toBe(true);
    });

    it('keeps a move waiting when the place is closed, and says so', async () => {
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      await set({
        view: 'week',
        readonly: false,
        workingHours,
        events: [{ title: 'Standup', start: at(17, 9), end: at(17, 10) }],
      });
      await rightClick(all('.gog-scheduler__event')[0]);
      menuItem('Move').click();
      await fixture.whenStable();
      place(17, 16 * 60 + 30).click();
      fixture.detectChanges();
      expect(changes).toEqual([]);
      expect(host().querySelector('[role="status"]')!.textContent).toContain('Not available here');
      place(17, 16 * 60).click();
      expect(changes.map((change) => change.start)).toEqual([at(17, 16)]);
    });
  });

  describe('canPlace', () => {
    it('is asked with the event and the place, and a refused drop emits nothing', async () => {
      const asked: unknown[] = [];
      const changes: unknown[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      const booking = { title: 'Standup', start: at(17, 9), end: at(17, 10) };
      await set({
        view: 'week',
        readonly: false,
        events: [booking],
        canPlace: (to: GogSchedulerPlace<Booking>) => {
          asked.push(to);
          return to.start.getHours() !== 11;
        },
      });
      const event = () => all('.gog-scheduler__event')[0];
      await drag(event(), place(17, 11 * 60), false);
      expect(host().classList).toContain('gog-scheduler--refused');
      event().dispatchEvent(
        Object.assign(new MouseEvent('pointerup', { bubbles: true }), { pointerId: 1 }),
      );
      expect(asked).toEqual([
        { change: 'move', event: booking, start: at(17, 11), end: at(17, 12), allDay: false },
      ]);
      expect(changes).toEqual([]);
    });
  });

  describe('hiddenDays', () => {
    it('leaves them out of the month, and the arrows step over them', async () => {
      await set({ hiddenDays: [0, 6] });
      expect(all('.gog-scheduler__weekday').length).toBe(5);
      expect(all('.gog-scheduler__day').length).toBe(30);
      await press(dayButton(17), 'End');
      expect(dayButton(19).tabIndex).toBe(0);
      await press(dayButton(19), 'ArrowRight');
      expect(dayButton(22).tabIndex).toBe(0);
    });

    it('draws a bar across the gap', async () => {
      await set({
        hiddenDays: [3],
        events: [{ title: 'Trip', start: at(16), end: at(19), allDay: true }],
      });
      expect(eventsOn(16)[0].style.gridColumn).toBe('2 / span 2');
      expect(eventsOn(16)[0]).toBe(eventsOn(18)[0]);
    });
  });

  describe('resources', () => {
    const rooms = [
      { id: 'a', name: 'Atrium' },
      { id: 'l', name: 'Loft' },
    ];
    const booking = (title: string, resource?: unknown) => ({
      title,
      start: at(17, 9),
      end: at(17, 10),
      resource,
    });

    it('gives each a column of the day, and an event in several is in each', async () => {
      await set({
        view: 'day',
        resources: rooms,
        events: [booking('Standup', 'a'), booking('All hands', ['a', 'l'])],
      });
      const columns = all('.gog-scheduler__column');
      expect(columns.map((c) => c.getAttribute('aria-label'))).toEqual([
        'Atrium, Wednesday, June 17',
        'Loft, Wednesday, June 17',
      ]);
      expect(columns.map((c) => c.querySelectorAll('.gog-scheduler__event').length)).toEqual([
        2, 1,
      ]);
    });

    it('keeps events of no known resource in a column of their own', async () => {
      await set({
        view: 'day',
        resources: rooms,
        events: [booking('Lost', 'x'), booking('None')],
      });
      const columns = all('.gog-scheduler__column');
      expect(columns.length).toBe(3);
      expect(columns[2].getAttribute('aria-label')).toContain('Unassigned');
      expect(columns[2].querySelectorAll('.gog-scheduler__event').length).toBe(2);
    });

    it('leaves the week as it was', async () => {
      await set({ view: 'week', resources: rooms, events: [booking('Standup', 'a')] });
      expect(all('.gog-scheduler__column').length).toBe(7);
      expect(place(17, 540).hasAttribute('data-resource')).toBe(false);
    });

    it('says which resource a press, a new event and a move are for', async () => {
      const pressed: GogSchedulerSlot[] = [];
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogSlotClick.subscribe((slot) => pressed.push(slot));
      component.gogEventChange.subscribe((change) => changes.push(change));
      await set({
        view: 'day',
        readonly: false,
        resources: rooms,
        events: [booking('Standup', 'a')],
      });
      place(17, 600, 1).click();
      expect(pressed[0].resource).toBe(rooms[1]);

      await drag(all('.gog-scheduler__event')[0], place(17, 540, 1));
      expect(changes[0]).toMatchObject({
        change: 'move',
        start: at(17, 9),
        resource: rooms[1],
        previousResource: rooms[0],
      });
    });

    it('closes only the resource a blocked interval is about', async () => {
      await set({
        view: 'day',
        resources: rooms,
        blocked: [{ start: at(17, 9), end: at(17, 10), resource: 'l' }],
      });
      expect(place(17, 540, 0).hasAttribute('aria-disabled')).toBe(false);
      expect(place(17, 540, 1).getAttribute('aria-disabled')).toBe('true');
    });

    it('moves between the columns with the arrows', async () => {
      await set({ view: 'day', resources: rooms });
      place(17, 480, 0).focus();
      await press(place(17, 480, 0), 'ArrowRight');
      expect(place(17, 480, 1).tabIndex).toBe(0);
      await press(place(17, 480, 1), 'ArrowRight');
      expect(place(17, 480, 1).tabIndex).toBe(0);
      expect(all('[data-kind="slot"][tabindex="0"]').length).toBe(1);
    });
  });

  describe('timeline', () => {
    const rooms = [
      { id: 'a', name: 'Atrium' },
      { id: 'l', name: 'Loft' },
    ];

    it('is offered only when asked for', async () => {
      const names = () => all('.gog-scheduler__views button').map((b) => b.textContent?.trim());
      expect(names()).toEqual(['Month', 'Week', 'Day', 'Agenda']);
      await set({ views: ['month', 'timeline', 'year'] });
      expect(names()).toEqual(['Month', 'Timeline', 'Year']);
    });

    it('draws one day by the hour, overlapping events one under another', async () => {
      await set({
        view: 'timeline',
        resources: rooms,
        dayStartHour: 8,
        dayEndHour: 18,
        events: [
          { title: 'A', start: at(17, 9), end: at(17, 11), resource: 'a' },
          { title: 'B', start: at(17, 10), end: at(17, 12), resource: 'a' },
        ],
      });
      expect(all('.gog-scheduler__timeline-row').length).toBe(2);
      const [a, b] = all('.gog-scheduler__event');
      expect(a.style.width).toBe('20%');
      expect(a.style.insetInlineStart || a.getAttribute('style')).toContain('10%');
      expect(a.style.top).not.toBe(b.style.top);
    });

    it('draws several by the day, and one row without resources', async () => {
      await set({
        view: 'timeline',
        timelineDays: 7,
        events: [{ title: 'Trip', start: at(18), end: at(20), allDay: true }],
      });
      expect(all('.gog-scheduler__timeline-row').length).toBe(1);
      expect(all('[data-kind="day"]').length).toBe(7);
      expect(all('.gog-scheduler__event')[0].style.gridColumn).toBe('2 / span 2');
      toolbarButton('Next days').click();
      await fixture.whenStable();
      expect(component.date()).toEqual(at(24));
    });

    it('moves along the hours and between the rows with the arrows', async () => {
      await set({ view: 'timeline', resources: rooms });
      await press(place(17, 480, 0), 'ArrowRight');
      expect(place(17, 510, 0).tabIndex).toBe(0);
      await press(place(17, 510, 0), 'ArrowDown');
      expect(place(17, 510, 1).tabIndex).toBe(0);
    });
  });

  describe('year', () => {
    it('draws twelve months, marks the days with events and opens one', async () => {
      const ranges: GogSchedulerRange[] = [];
      component.gogRangeChange.subscribe((range) => ranges.push(range));
      await set({
        view: 'year',
        events: [{ title: 'Trip', start: at(18), end: at(20), allDay: true }],
      });
      expect(title()).toBe('2026');
      expect(all('.gog-scheduler__year-month').length).toBe(12);
      expect(all('.gog-scheduler__year-day').length).toBe(365);
      expect(all('.gog-scheduler__year-day--busy').length).toBe(2);
      expect(place(18, null).getAttribute('aria-label')).toBe('Thursday, June 18, 1 event');
      expect(ranges.at(-1)).toMatchObject({
        start: new Date(2026, 0, 1),
        end: new Date(2027, 0, 1),
      });

      place(18, null).click();
      await fixture.whenStable();
      expect(component.view()).toBe('day');
      expect(component.date()).toEqual(at(18));
    });
  });

  describe('month', () => {
    it('draws six weeks under weekday headers named in full', () => {
      expect(all('.gog-scheduler__day').length).toBe(42);
      expect(all('.gog-scheduler__week').length).toBe(6);
      const headers = all('.gog-scheduler__weekday');
      expect(headers.map((h) => h.textContent?.trim())[0]).toBe('Mon');
      // The weekday row is for the eye; each day's own button carries its weekday in full.
      expect(headers[0].closest('[aria-hidden="true"]')).not.toBeNull();
      expect(all('.gog-scheduler__day')[0].getAttribute('aria-label')).toMatch(/^Monday, June 1$/);
      expect(title()).toBe('June 2026');
    });

    it('names the region by the title unless given a name', async () => {
      const titleId = host().querySelector('.gog-scheduler__title')!.id;
      expect(host().getAttribute('role')).toBe('region');
      expect(host().getAttribute('aria-labelledby')).toBe(titleId);

      await set({ ariaLabel: 'Room bookings' });
      expect(host().getAttribute('aria-label')).toBe('Room bookings');
      expect(host().hasAttribute('aria-labelledby')).toBe(false);
    });

    it('draws each event in the cells of the days it touches', async () => {
      await set({
        events: [
          { title: 'Standup', start: at(17, 9), end: at(17, 9, 15) },
          { title: 'Trip', start: at(18), end: at(20), allDay: true },
        ],
      });
      const names = (day: number) => eventsOn(day).map((e) => e.getAttribute('aria-label'));
      expect(textOn(17)).toContain('Standup');
      expect(names(18)).toEqual([expect.stringContaining('Trip')]);
      expect(names(19)).toEqual([expect.stringContaining('Trip')]);
      expect(names(20)).toEqual([]);
      // One button across both days, not a piece per day: nothing to break where the days meet.
      expect(eventsOn(18)[0]).toBe(eventsOn(19)[0]);
      expect(eventsOn(18)[0].style.gridColumn).toBe('4 / span 2');
    });

    it('names an event by its title and its time', async () => {
      await set({ events: [{ title: 'Standup', start: at(17, 9), end: at(17, 9, 15) }] });
      const name = eventsOn(17)[0].getAttribute('aria-label')!;
      expect(name.startsWith('Standup, Wednesday, June 17')).toBe(true);
      expect(name).toContain('9:00');
      expect(name).toContain('9:15');
    });

    it('reads events through accessors and skips one whose start cannot be read', async () => {
      await set({
        events: [
          { name: 'ISO string', from: '2026-06-17T09:00:00', to: '2026-06-17T10:00:00' },
          { name: 'No start', from: 'not a date' },
        ],
        eventTitle: 'name',
        eventStart: (event: { from: string }) => event.from,
        eventEnd: 'to',
      });
      expect(eventsOn(17).length).toBe(1);
      expect(textOn(17)).toContain('ISO string');
    });

    it('ends a full cell in "+N more", which lists the day in a popover', async () => {
      const events = Array.from({ length: 5 }, (_, i) => ({
        title: `E${i}`,
        start: at(17, 9 + i),
        end: at(17, 10 + i),
      }));
      await set({ events, monthEventLimit: 3 });
      expect(eventsOn(17).length).toBe(2);
      const more = moreOn(17)!;
      expect(more.textContent?.trim()).toBe('+3 more');

      const clicks: GogSchedulerEventClick<Booking>[] = [];
      component.gogEventClick.subscribe((click) => clicks.push(click));
      more.click();
      await fixture.whenStable();
      fixture.detectChanges();
      const popover = document.querySelector<HTMLElement>('.gog-popover')!;
      expect(popover.getAttribute('aria-label')).toBe('Wednesday, June 17');
      const listed = popover.querySelectorAll<HTMLButtonElement>('.gog-scheduler__event');
      // The list renders in the same pass the popover opens in; focus still lands on its first event.
      expect(document.activeElement).toBe(listed[0]);
      expect(Array.from(listed).map((e) => e.textContent?.trim())).toEqual([
        expect.stringContaining('E0'),
        expect.stringContaining('E1'),
        expect.stringContaining('E2'),
        expect.stringContaining('E3'),
        expect.stringContaining('E4'),
      ]);

      listed[3].click();
      await fixture.whenStable();
      expect(clicks.map((c) => c.event.title)).toEqual(['E3']);
      expect(document.querySelector('.gog-popover')).toBeNull();
    });

    it('opens the day instead when moreEventsAction is "day"', async () => {
      const events = Array.from({ length: 4 }, (_, i) => ({
        title: `E${i}`,
        start: at(17, 9 + i),
      }));
      await set({ events, monthEventLimit: 2, moreEventsAction: 'day' });
      moreOn(17)!.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(component.view()).toBe('day');
      expect(title()).toBe('Wednesday, June 17, 2026');
    });

    it('sizes a cell for as many rows as monthEventLimit allows', async () => {
      const events = Array.from({ length: 6 }, (_, i) => ({
        title: `E${i}`,
        start: at(17, 9 + i),
      }));
      await set({ events, monthEventLimit: 5 });
      expect(eventsOn(17).length).toBe(4);
      expect(
        (dayButton(17).closest('.gog-scheduler__week') as HTMLElement).style.gridTemplateRows,
      ).toContain('repeat(5, var(--gog-scheduler-event-min-height))');
    });

    it('keeps a multi-day bar in one row across the week, holding the row open on other days', async () => {
      await set({
        events: [
          { title: 'Early', start: at(18, 8) },
          { title: 'Trip', start: at(17), end: at(20), allDay: true },
        ],
      });
      // Grid row 2 is the first event row, under the day number's.
      const placed = (day: number) =>
        eventsOn(day).map(
          (e) => `${(e.getAttribute('aria-label') ?? '').split(',')[0]}@${e.style.gridRow}`,
        );
      expect(placed(17)).toEqual(['Trip@2']);
      expect(placed(18)).toEqual(['Trip@2', 'Early@3']);
      expect(placed(19)).toEqual(['Trip@2']);
    });

    it('emits the whole day when a cell is pressed', async () => {
      const slots: GogSchedulerSlot[] = [];
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      dayButton(17).click();
      expect(slots).toEqual([{ start: at(17), end: at(18), allDay: true }]);
    });

    it('emits the event and the instants it was read as when an event is pressed', async () => {
      const standup = { title: 'Standup', start: at(17, 9), end: at(17, 9, 15) };
      await set({ events: [standup] });
      const clicks: GogSchedulerEventClick<Booking>[] = [];
      component.gogEventClick.subscribe((click) => clicks.push(click));

      eventsOn(17)[0].click();
      expect(clicks).toEqual([
        { event: standup, start: at(17, 9), end: at(17, 9, 15), allDay: false },
      ]);
    });

    it('colours an event by its severity, and anything else as the accent', async () => {
      await set({
        events: [
          { title: 'Ok', start: at(17, 9), variant: 'success' },
          { title: 'Odd', start: at(17, 10), variant: 'purple' },
        ],
      });
      const [ok, odd] = all('.gog-scheduler__event');
      expect(ok.classList.contains('gog-scheduler__event--success')).toBe(true);
      expect(odd.className).not.toMatch(/--(success|danger|warning|info)/);
    });
  });

  describe('navigation', () => {
    it('steps by the period, returns to today, and writes the date back', async () => {
      toolbarButton('Next month').click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(title()).toBe('July 2026');
      expect(component.date()?.getMonth()).toBe(6);

      toolbarButton('Previous month').click();
      toolbarButton('Previous month').click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(title()).toBe('May 2026');

      toolbarButton('Today').click();
      await fixture.whenStable();
      fixture.detectChanges();
      const now = new Date();
      expect(component.date()?.getMonth()).toBe(now.getMonth());
    });

    it('reports the drawn period on first render and after every move', async () => {
      const ranges: GogSchedulerRange[] = [];
      const fresh = TestBed.createComponent(GogSchedulerComponent<Booking>);
      fresh.componentInstance.gogRangeChange.subscribe((range) => ranges.push(range));
      fresh.componentRef.setInput('firstDayOfWeek', 1);
      fresh.componentRef.setInput('date', at(17));
      await fresh.whenStable();
      expect(ranges).toEqual([{ start: at(1), end: new Date(2026, 6, 13), view: 'month' }]);

      fresh.componentRef.setInput('view', 'week');
      await fresh.whenStable();
      expect(ranges[1]).toEqual({ start: at(15), end: at(22), view: 'week' });

      // A date inside the same week draws the same period, and says nothing.
      fresh.componentRef.setInput('date', at(18, 12));
      await fresh.whenStable();
      expect(ranges.length).toBe(2);
    });

    it('switches view from the toolbar', async () => {
      const radios = all<HTMLElement>('.gog-scheduler__views [role="radio"]');
      expect(radios.map((r) => r.textContent?.trim())).toEqual(['Month', 'Week', 'Day', 'Agenda']);
      radios[1].click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(component.view()).toBe('week');
      expect(all('.gog-scheduler__column').length).toBe(7);
    });

    it('hides the switch when it offers one view or none', async () => {
      await set({ views: ['week'] satisfies GogSchedulerView[] });
      expect(host().querySelector('.gog-scheduler__views')).toBeNull();
    });
  });

  describe('week and day', () => {
    beforeEach(async () => {
      await set({ view: 'week' });
    });

    it('draws the week as columns of slots, under a header per day', async () => {
      expect(title()).toMatch(/Jun 15\D+21, 2026/);
      expect(all('.gog-scheduler__column').length).toBe(7);
      // 24 hours of 30-minute slots.
      expect(all('.gog-scheduler__column')[0].querySelectorAll('.gog-scheduler__slot').length).toBe(
        48,
      );
      expect(all('.gog-scheduler__column-day')[2].getAttribute('aria-label')).toBe(
        'Wednesday, June 17',
      );
    });

    it('draws only the hours asked for, in slots of the length asked for', async () => {
      await set({ dayStartHour: 8, dayEndHour: 18, slotDuration: 60 });
      expect(all('.gog-scheduler__column')[0].querySelectorAll('.gog-scheduler__slot').length).toBe(
        10,
      );
      expect(all('.gog-scheduler__hour-label').length).toBe(10);
    });

    it('places a timed event by its start and length, in slots', async () => {
      await set({ events: [{ title: 'Review', start: at(17, 9, 30), end: at(17, 11) }] });
      const event =
        all('.gog-scheduler__column')[2].querySelector<HTMLElement>('.gog-scheduler__event')!;
      expect(event.style.top).toBe('calc(var(--gog-scheduler-slot-height) * 19)');
      expect(event.style.height).toBe('calc(var(--gog-scheduler-slot-height) * 3)');
      expect(event.textContent).toContain('Review');
    });

    it('sets overlapping events side by side', async () => {
      await set({
        events: [
          { title: 'A', start: at(17, 9), end: at(17, 11) },
          { title: 'B', start: at(17, 10), end: at(17, 12) },
        ],
      });
      const [a, b] =
        all<HTMLElement>('.gog-scheduler__column')[2].querySelectorAll<HTMLElement>(
          '.gog-scheduler__event',
        );
      expect([a.style.width, b.style.width]).toEqual(['50%', '50%']);
      expect([a.style.insetInlineStart, b.style.insetInlineStart]).toEqual(['0%', '50%']);
    });

    it('puts all-day and day-long events in the all-day row', async () => {
      await set({
        events: [
          { title: 'Holiday', start: at(17), allDay: true },
          { title: 'Shift', start: at(18, 8), end: at(19, 8) },
        ],
      });
      const row = host().querySelector('.gog-scheduler__all-day')!;
      expect(row.textContent).toContain('Holiday');
      expect(row.textContent).toContain('Shift');
      expect(host().querySelector('.gog-scheduler__grid')!.textContent).not.toContain('Holiday');
    });

    it('draws a multi-day event in the all-day row as one bar across its columns', async () => {
      await set({
        events: [
          { title: 'Offsite', start: at(16), end: at(19), allDay: true },
          { title: 'Holiday', start: at(18), allDay: true },
        ],
      });
      const bars = all<HTMLElement>('.gog-scheduler__all-day-grid .gog-scheduler__event');
      expect(
        bars.map((bar) => [bar.textContent?.trim(), bar.style.gridColumn, bar.style.gridRow]),
      ).toEqual([
        ['Offsite', '2 / span 3', '2'],
        ['Holiday', '4 / span 1', '3'],
      ]);
    });

    it('emits a slot of the grid when it is pressed', async () => {
      const slots: GogSchedulerSlot[] = [];
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      all<HTMLButtonElement>('.gog-scheduler__column')[2]
        .querySelector<HTMLButtonElement>('[data-minute="600"]')!
        .click();
      expect(slots).toEqual([{ start: at(17, 10), end: at(17, 10, 30), allDay: false }]);
    });

    it('opens a day from its header', async () => {
      all<HTMLButtonElement>('button.gog-scheduler__column-day')[2].click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(component.view()).toBe('day');
      expect(all('.gog-scheduler__column').length).toBe(1);
      expect(host().querySelector('button.gog-scheduler__column-day')).toBeNull();
    });

    it('draws the "now" line in today’s column only', async () => {
      await set({ date: new Date() });
      const lines = all('.gog-scheduler__now');
      expect(lines.length).toBe(1);
      expect(lines[0].closest('.gog-scheduler__column')!.classList).toContain(
        'gog-scheduler__column--today',
      );
    });
  });

  describe('keyboard', () => {
    function tabStops(kind: string): HTMLElement[] {
      return all<HTMLElement>(`[data-kind="${kind}"][tabindex="0"]`);
    }

    it('keeps one day tab stop and moves it with the arrows', async () => {
      expect(tabStops('day').length).toBe(1);
      dayButton(17).focus();
      dayButton(17).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await press(dayButton(17), 'ArrowRight');
      expect(tabStops('day')[0]).toBe(dayButton(18));
      await press(dayButton(18), 'ArrowDown');
      expect(tabStops('day')[0]).toBe(dayButton(25));
    });

    it('gives the focused day’s events the tab stops, and no other day’s', async () => {
      await set({
        events: [
          { title: 'Here', start: at(17, 9) },
          { title: 'There', start: at(18, 9) },
        ],
      });
      dayButton(17).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      fixture.detectChanges();
      expect(tabStops('event').map((e) => e.textContent)).toEqual([
        expect.stringContaining('Here'),
      ]);
    });

    it('moves the view when the focus leaves what is drawn', async () => {
      dayButton(30).dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await press(dayButton(30), 'PageDown');
      expect(title()).toBe('July 2026');
    });

    it('moves by slot in the hour grid', async () => {
      await set({ view: 'week', scrollToHour: 9 });
      const start = tabStops('slot')[0];
      expect(start.dataset['minute']).toBe('540');
      start.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      await press(start, 'ArrowDown');
      expect(tabStops('slot')[0].dataset['minute']).toBe('570');
      await press(tabStops('slot')[0], 'Home');
      expect(tabStops('slot')[0].dataset['minute']).toBe('0');
    });
  });

  describe('editing', () => {
    function rightClick(element: Element): MouseEvent {
      const event = new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 40,
        clientY: 40,
      });
      element.dispatchEvent(event);
      return event;
    }

    async function menuItem(name: string): Promise<HTMLButtonElement> {
      await fixture.whenStable();
      fixture.detectChanges();
      const items = Array.from(document.querySelectorAll<HTMLButtonElement>('.gog-menu__item'));
      return items.find((item) => item.textContent?.trim() === name)!;
    }

    async function choose(name: string): Promise<void> {
      (await menuItem(name)).click();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    it('leaves the browser menu alone while readonly, which is the default', async () => {
      const event = rightClick(dayButton(17));
      await fixture.whenStable();
      expect(event.defaultPrevented).toBe(false);
      expect(document.querySelector('.gog-menu')).toBeNull();
    });

    it('offers "New event" on a day, and emits it as an all-day slot', async () => {
      await set({ readonly: false });
      const created: GogSchedulerSlot[] = [];
      component.gogEventCreate.subscribe((slot) => created.push(slot));
      expect(rightClick(dayButton(17)).defaultPrevented).toBe(true);
      await choose('New event');
      expect(created).toEqual([{ start: at(17), end: at(18), allDay: true }]);
    });

    it('offers "New event" on a slot of the hour grid', async () => {
      await set({ readonly: false, view: 'week' });
      const created: GogSchedulerSlot[] = [];
      component.gogEventCreate.subscribe((slot) => created.push(slot));
      rightClick(all('.gog-scheduler__column')[2].querySelector('[data-minute="600"]')!);
      await choose('New event');
      expect(created).toEqual([{ start: at(17, 10), end: at(17, 10, 30), allDay: false }]);
    });

    it('deletes an event through the menu', async () => {
      const standup = { title: 'Standup', start: at(17, 9), end: at(17, 9, 30) };
      await set({ readonly: false, events: [standup] });
      const deleted: GogSchedulerEventClick<Booking>[] = [];
      component.gogEventDelete.subscribe((click) => deleted.push(click));
      rightClick(eventsOn(17)[0]);
      expect(await menuItem('New event')).toBeUndefined();
      await choose('Delete');
      expect(deleted.map((d) => d.event)).toEqual([standup]);
    });

    it('moves an event to the next slot pressed, keeping its length', async () => {
      const review = { title: 'Review', start: at(17, 9), end: at(17, 10, 30) };
      await set({ readonly: false, view: 'week', events: [review] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));

      rightClick(all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__event')!);
      await choose('Move');
      expect(host().querySelector('.gog-scheduler__status')?.textContent).toContain(
        'Moving "Review": choose a new start',
      );
      expect(host().classList).toContain('gog-scheduler--picking');

      all('.gog-scheduler__column')[4]
        .querySelector<HTMLButtonElement>('[data-minute="840"]')!
        .click();
      expect(changes).toEqual([
        {
          event: review,
          change: 'move',
          start: at(19, 14),
          end: at(19, 15, 30),
          allDay: false,
          previousStart: at(17, 9),
          previousEnd: at(17, 10, 30),
        },
      ]);
      fixture.detectChanges();
      expect(host().classList).not.toContain('gog-scheduler--picking');
    });

    it('moves an event dropped on a month day, keeping its time of day', async () => {
      const review = { title: 'Review', start: at(17, 9), end: at(17, 10) };
      await set({ readonly: false, events: [review] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      rightClick(eventsOn(17)[0]);
      await choose('Move');
      dayButton(24).click();
      expect([changes[0].start, changes[0].end]).toEqual([at(24, 9), at(24, 10)]);
    });

    it('changes the end to the slot pressed, and ignores one before the start', async () => {
      const review = { title: 'Review', start: at(17, 9), end: at(17, 10) };
      await set({ readonly: false, view: 'week', events: [review] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      const column = all('.gog-scheduler__column')[2];

      rightClick(column.querySelector('.gog-scheduler__event')!);
      await choose('Change end');
      column.querySelector<HTMLButtonElement>('[data-minute="480"]')!.click();
      expect(changes).toEqual([]);

      column.querySelector<HTMLButtonElement>('[data-minute="660"]')!.click();
      expect(changes.map((c) => [c.change, c.start, c.end])).toEqual([
        ['resize', at(17, 9), at(17, 11, 30)],
      ]);
    });

    it('cancels a pending change with Escape, and the next press is a slot press again', async () => {
      await set({ readonly: false, view: 'week', events: [{ title: 'Review', start: at(17, 9) }] });
      const changes: unknown[] = [];
      const slots: unknown[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      rightClick(all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__event')!);
      await choose('Move');
      host().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      all('.gog-scheduler__column')[3]
        .querySelector<HTMLButtonElement>('[data-minute="600"]')!
        .click();
      expect(changes).toEqual([]);
      expect(slots.length).toBe(1);
    });

    it('opens the menu from the keyboard with Shift+F10', async () => {
      await set({ readonly: false });
      dayButton(17).dispatchEvent(
        new KeyboardEvent('keydown', {
          key: 'F10',
          shiftKey: true,
          bubbles: true,
          cancelable: true,
        }),
      );
      expect(await menuItem('New event')).toBeTruthy();
    });
  });

  describe('dragging', () => {
    /** What the stubbed `elementsFromPoint` reports under the pointer — jsdom lays nothing out. */
    let under: Element[] = [];
    let original: typeof document.elementsFromPoint | undefined;

    beforeEach(() => {
      original = document.elementsFromPoint;
      document.elementsFromPoint = () => under;
    });

    afterEach(() => {
      if (original) document.elementsFromPoint = original;
      else delete (document as { elementsFromPoint?: unknown }).elementsFromPoint;
    });

    function pointer(
      type: string,
      target: Element,
      y: number,
      { pointerType = 'mouse', button = 0 } = {},
    ): void {
      const event = new MouseEvent(type, {
        bubbles: true,
        cancelable: true,
        clientX: 10,
        clientY: y,
        button,
      });
      Object.defineProperties(event, {
        pointerId: { value: 1 },
        pointerType: { value: pointerType },
      });
      target.dispatchEvent(event);
    }

    /** Press on `from` with `fromUnder` beneath it, drag to `to`, release; then the click it makes. */
    async function drag(from: Element, fromUnder: Element[], to: Element[]): Promise<void> {
      under = fromUnder;
      pointer('pointerdown', from, 0);
      under = to;
      pointer('pointermove', from, 40);
      fixture.detectChanges();
      pointer('pointerup', host(), 40);
      (to[0] as HTMLElement).click();
      await fixture.whenStable();
      fixture.detectChanges();
    }

    const slot = (column: number, minute: number) =>
      all('.gog-scheduler__column')[column].querySelector<HTMLElement>(
        `[data-minute="${minute}"]`,
      )!;

    it('moves an event to where it is dropped, by the minute it was grabbed at', async () => {
      const review = { title: 'Review', start: at(17, 9), end: at(17, 10, 30) };
      await set({ readonly: false, view: 'week', events: [review] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      const clicks: unknown[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      component.gogEventClick.subscribe((click) => clicks.push(click));
      component.gogSlotClick.subscribe((click) => clicks.push(click));

      const event = all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__event')!;
      // Grabbed half an hour into it; dropped with the pointer on Thursday's 11:00.
      await drag(event, [event, slot(2, 570)], [slot(3, 660)]);

      expect(changes.map((c) => [c.change, c.start, c.end, c.previousStart])).toEqual([
        ['move', at(18, 10, 30), at(18, 12), at(17, 9)],
      ]);
      // The release's click is not also a press.
      expect(clicks).toEqual([]);
      expect(host().classList).not.toContain('gog-scheduler--dragging');
    });

    it('draws the dragged event where it would land, until it is dropped', async () => {
      await set({
        readonly: false,
        view: 'week',
        events: [{ title: 'Review', start: at(17, 9), end: at(17, 10) }],
      });
      const event = all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__event')!;
      under = [event, slot(2, 540)];
      pointer('pointerdown', event, 0);
      under = [slot(4, 600)];
      pointer('pointermove', event, 40);
      fixture.detectChanges();
      expect(host().classList).toContain('gog-scheduler--dragging');
      const moved = all('.gog-scheduler__column')[4].querySelector('.gog-scheduler__event');
      expect(moved?.classList).toContain('gog-scheduler__event--dragged');
      expect(all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__event')).toBeNull();
    });

    it('changes the end from the end handle', async () => {
      const review = { title: 'Review', start: at(17, 9), end: at(17, 10) };
      await set({ readonly: false, view: 'week', events: [review] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      const handle = all('.gog-scheduler__column')[2].querySelector('.gog-scheduler__resize')!;
      await drag(handle, [handle, slot(2, 570)], [slot(2, 690)]);
      expect(changes.map((c) => [c.change, c.start, c.end])).toEqual([
        ['resize', at(17, 9), at(17, 12)],
      ]);
    });

    it('creates an event over the slots dragged across', async () => {
      await set({ readonly: false, view: 'week' });
      const created: GogSchedulerSlot[] = [];
      const slots: unknown[] = [];
      component.gogEventCreate.subscribe((slot) => created.push(slot));
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      await drag(slot(2, 690), [slot(2, 690)], [slot(2, 600)]);
      expect(created).toEqual([{ start: at(17, 10), end: at(17, 12), allDay: false }]);
      expect(slots).toEqual([]);
    });

    it('moves a month bar by the days it is dragged, and creates across days', async () => {
      const offsite = { title: 'Offsite', start: at(17), end: at(19), allDay: true };
      await set({ readonly: false, events: [offsite] });
      const changes: GogSchedulerEventChange<Booking>[] = [];
      const created: GogSchedulerSlot[] = [];
      component.gogEventChange.subscribe((change) => changes.push(change));
      component.gogEventCreate.subscribe((slot) => created.push(slot));

      const bar = eventsOn(18)[0];
      await drag(bar, [bar, dayButton(18)], [dayButton(25)]);
      expect(changes.map((c) => [c.start, c.end])).toEqual([[at(24), at(26)]]);

      await drag(dayButton(2), [dayButton(2)], [dayButton(4)]);
      expect(created).toEqual([{ start: at(2), end: at(5), allDay: true }]);
    });

    it('leaves a short press a click, and ignores touch and a read-only scheduler', async () => {
      await set({ readonly: false, view: 'week', events: [] });
      const slots: unknown[] = [];
      const created: unknown[] = [];
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      component.gogEventCreate.subscribe((slot) => created.push(slot));

      under = [slot(2, 600)];
      pointer('pointerdown', slot(2, 600), 0);
      pointer('pointermove', slot(2, 600), 2);
      pointer('pointerup', slot(2, 600), 2);
      slot(2, 600).click();
      expect(slots.length).toBe(1);

      under = [slot(2, 690)];
      pointer('pointerdown', slot(2, 600), 0, { pointerType: 'touch' });
      pointer('pointermove', host(), 40, { pointerType: 'touch' });
      pointer('pointerup', host(), 40, { pointerType: 'touch' });

      await set({ readonly: true });
      await drag(slot(2, 600), [slot(2, 600)], [slot(2, 690)]);
      expect(created).toEqual([]);
      expect(host().querySelector('.gog-scheduler__resize')).toBeNull();
    });

    it('drops a drag on Escape, emitting nothing', async () => {
      await set({ readonly: false, view: 'week' });
      const created: unknown[] = [];
      component.gogEventCreate.subscribe((slot) => created.push(slot));
      under = [slot(2, 600)];
      pointer('pointerdown', slot(2, 600), 0);
      under = [slot(2, 690)];
      pointer('pointermove', host(), 40);
      fixture.detectChanges();
      expect(all('.gog-scheduler__slot--selected').length).toBe(4);
      host().dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      pointer('pointerup', host(), 40);
      fixture.detectChanges();
      expect(created).toEqual([]);
      expect(all('.gog-scheduler__slot--selected').length).toBe(0);
    });
  });

  describe('agenda', () => {
    const agendaDays = () =>
      all('.gog-scheduler__agenda-day').map((day) => ({
        date: day.querySelector('.gog-scheduler__agenda-date')!.getAttribute('aria-label'),
        events: Array.from(day.querySelectorAll('.gog-scheduler__event')).map((event) =>
          Array.from(event.children)
            .map((part) => part.textContent?.replace(/\s+/g, ' ').trim())
            .join(' '),
        ),
      }));

    it('lists the days with events, from the anchor day on, for agendaDays days', async () => {
      await set({
        view: 'agenda',
        events: [
          { title: 'Review', start: at(17, 9), end: at(17, 10) },
          { title: 'Standup', start: at(19, 9, 30), end: at(19, 9, 45) },
          { title: 'Later', start: at(24, 9) },
          { title: 'Before', start: at(16, 9) },
        ],
      });
      // Wednesday the 17th to Tuesday the 23rd: the agenda opens on its anchor, not on the week's start.
      expect(title()).toMatch(/Jun 17\D+23, 2026/);
      expect(agendaDays().map((day) => day.date)).toEqual([
        'Wednesday, June 17',
        'Friday, June 19',
      ]);
      expect(agendaDays()[0].events[0]).toContain('Review');
      expect(agendaDays()[0].events[0]).toContain('9:00');

      await set({ agendaDays: 1 });
      expect(title()).toBe('Wednesday, June 17, 2026');
      expect(agendaDays().length).toBe(1);
    });

    it('lists a multi-day event on each of its days, an all-day one as "All day"', async () => {
      await set({
        view: 'agenda',
        events: [{ title: 'Offsite', start: at(18), end: at(20), allDay: true }],
      });
      expect(agendaDays().map((day) => day.date)).toEqual(['Thursday, June 18', 'Friday, June 19']);
      expect(agendaDays()[1].events).toEqual(['All day Offsite']);
    });

    it('says so when the period has no events', async () => {
      await set({ view: 'agenda', events: [] });
      expect(host().querySelector('.gog-scheduler__agenda-empty')?.textContent?.trim()).toBe(
        'No events',
      );
    });

    it('steps by agendaDays and reports that period', async () => {
      const ranges: GogSchedulerRange[] = [];
      component.gogRangeChange.subscribe((range) => ranges.push(range));
      await set({ view: 'agenda', agendaDays: 3 });
      expect(ranges.at(-1)).toEqual({ start: at(17), end: at(20), view: 'agenda' });
      toolbarButton('Next days').click();
      await fixture.whenStable();
      expect(ranges.at(-1)).toEqual({ start: at(20), end: at(23), view: 'agenda' });
    });

    it('opens a day from its heading, and reports a pressed event', async () => {
      const review = { title: 'Review', start: at(19, 9) };
      await set({ view: 'agenda', events: [review] });
      const clicks: GogSchedulerEventClick<Booking>[] = [];
      component.gogEventClick.subscribe((click) => clicks.push(click));
      host()
        .querySelector<HTMLButtonElement>('.gog-scheduler__agenda .gog-scheduler__event')!
        .click();
      expect(clicks.map((click) => click.event)).toEqual([review]);

      host().querySelector<HTMLButtonElement>('.gog-scheduler__agenda-date')!.click();
      await fixture.whenStable();
      fixture.detectChanges();
      expect(component.view()).toBe('day');
      expect(title()).toBe('Friday, June 19, 2026');
    });

    it('moves along the list with the arrows, every item a tab stop', async () => {
      await set({
        view: 'agenda',
        events: [
          { title: 'A', start: at(17, 9) },
          { title: 'B', start: at(18, 9) },
        ],
      });
      const items = all('.gog-scheduler__agenda [data-kind]');
      expect(items.length).toBe(4);
      expect(items.every((item) => item.tabIndex === 0)).toBe(true);
      items[0].focus();
      await press(items[0], 'ArrowDown');
      expect(document.activeElement).toBe(items[1]);
      await press(items[1], 'End');
      expect(document.activeElement).toBe(items[3]);
    });
  });

  describe('loading', () => {
    it('is busy, inert and barred while loading, and none of it otherwise', async () => {
      expect(host().getAttribute('aria-busy')).toBeNull();
      expect(host().querySelector('gog-progressbar')).toBeNull();

      await set({ loading: true, events: [{ title: 'Review', start: at(17, 9) }] });
      expect(host().getAttribute('aria-busy')).toBe('true');
      const bar = host().querySelector('gog-progressbar')!;
      expect(bar.getAttribute('aria-label')).toBe('Loading events');
      expect(bar.closest('.gog-scheduler__toolbar')).not.toBeNull();
      // The grid stays drawn, as the shape of what is coming, but does not answer.
      expect(all('.gog-scheduler__day').length).toBe(42);
      expect((host().querySelector('.gog-scheduler__view') as HTMLElement).inert).toBe(true);

      await set({ loading: false });
      expect(host().getAttribute('aria-busy')).toBeNull();
      expect((host().querySelector('.gog-scheduler__view') as HTMLElement).inert).toBe(false);
    });

    it('keeps the toolbar live while loading, since stepping is what starts the next load', async () => {
      await set({ loading: true });
      const ranges: GogSchedulerRange[] = [];
      component.gogRangeChange.subscribe((range) => ranges.push(range));
      toolbarButton('Next month').click();
      await fixture.whenStable();
      expect(ranges.length).toBe(1);
      expect(title()).toBe('July 2026');
    });
  });

  describe('GOG_CONFIG.scheduler', () => {
    async function configured(config: Record<string, unknown>) {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogSchedulerComponent],
        providers: [{ provide: GOG_CONFIG, useValue: config }],
      }).compileComponents();
      fixture = TestBed.createComponent(GogSchedulerComponent<Booking>);
      component = fixture.componentInstance;
      await set({
        locale: 'en-US',
        firstDayOfWeek: 1,
        date: at(17),
        events: Array.from({ length: 6 }, (_, i) => ({ title: `E${i}`, start: at(17, 9 + i) })),
      });
    }

    it('takes the month cell limit from the config, and the instance wins', async () => {
      await configured({ scheduler: { monthEventLimit: 5 } });
      expect(eventsOn(17).length).toBe(4);
      await set({ monthEventLimit: 2 });
      expect(eventsOn(17).length).toBe(1);
    });

    it('words "+N more" through GOG_CONFIG.labels.moreEvents', async () => {
      await configured({ labels: { moreEvents: (count: number) => `+${count} weitere` } });
      expect(moreOn(17)?.textContent?.trim()).toBe('+4 weitere');
    });

    it('takes readonly and the "+N more" action from the config', async () => {
      await configured({ scheduler: { readonly: false, moreEventsAction: 'day' } });
      const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
      dayButton(17).dispatchEvent(event);
      expect(event.defaultPrevented).toBe(true);
      moreOn(17)!.click();
      await fixture.whenStable();
      expect(component.view()).toBe('day');
    });
  });

  describe('timeZone', () => {
    it('draws events on the zone’s clock and emits slots as instants in it', async () => {
      // 20:00 UTC on 16 June is 05:00 on 17 June in Tokyo.
      await set({
        view: 'week',
        timeZone: 'Asia/Tokyo',
        date: new Date(Date.UTC(2026, 5, 17, 3)),
        events: [{ title: 'Early', start: new Date(Date.UTC(2026, 5, 16, 20)) }],
      });
      const column = all('.gog-scheduler__column')[2];
      expect(column.getAttribute('aria-label')).toBe('Wednesday, June 17');
      expect(column.textContent).toContain('Early');

      const slots: GogSchedulerSlot[] = [];
      component.gogSlotClick.subscribe((slot) => slots.push(slot));
      column.querySelector<HTMLButtonElement>('[data-minute="540"]')!.click();
      expect(slots[0].start.toISOString()).toBe('2026-06-17T00:00:00.000Z');
    });

    it('takes locale, first day and zone from GOG_CONFIG.datepicker', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogSchedulerComponent],
        providers: [
          {
            provide: GOG_CONFIG,
            useValue: { datepicker: { locale: 'de-DE', firstDayOfWeek: 0, timeZone: 'UTC' } },
          },
        ],
      }).compileComponents();
      fixture = TestBed.createComponent(GogSchedulerComponent<Booking>);
      await set({ date: new Date(Date.UTC(2026, 5, 17, 12)) });
      expect(title()).toBe('Juni 2026');
      expect(all('.gog-scheduler__day')[0].getAttribute('aria-label')).toMatch(/^Sonntag/);
    });
  });

  it('takes its toolbar labels from GOG_CONFIG.labels', async () => {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [GogSchedulerComponent],
      providers: [
        {
          provide: GOG_CONFIG,
          useValue: {
            labels: {
              today: 'Heute',
              previousPeriod: (view: GogSchedulerView) => `Zurück (${view})`,
              monthView: 'Monat',
            },
          },
        },
      ],
    }).compileComponents();
    fixture = TestBed.createComponent(GogSchedulerComponent<Booking>);
    await set({ date: at(17) });
    expect(toolbarButton('Heute')).toBeTruthy();
    expect(toolbarButton('Zurück (month)')).toBeTruthy();
    expect(all('.gog-scheduler__views [role="radio"]')[0].textContent?.trim()).toBe('Monat');
  });

  describe('gogSchedulerEvent', () => {
    @Component({
      imports: [GogSchedulerComponent, GogSchedulerEventDirective],
      template: `
        <gog-scheduler [events]="events()" [date]="day">
          <ng-template
            gogSchedulerEvent
            let-booking
            let-time="time"
            [gogSchedulerEventTypeOf]="events()"
          >
            <em class="custom">{{ booking.title }} at {{ time }}</em>
          </ng-template>
        </gog-scheduler>
      `,
    })
    class CustomEventHost {
      readonly day = at(17);
      readonly events = signal<Booking[]>([
        { title: 'Standup', start: at(17, 9), end: at(17, 10) },
      ]);
    }

    it('fills each event with the template, handed the event and its time', async () => {
      const custom = TestBed.createComponent(CustomEventHost);
      await custom.whenStable();
      custom.detectChanges();
      const em = (custom.nativeElement as HTMLElement).querySelector(
        '.gog-scheduler__event .custom',
      );
      expect(em?.textContent).toMatch(/^Standup at 9:00\D+10:00/);
    });
  });
});
