import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { GogTimelineEventDirective, GogTimelineMarkerDirective } from './timeline-slots';
import { GogTimelineComponent } from './timeline.component';

interface Entry {
  title: string;
  date?: string | Date | number | null;
  description?: string;
  variant?: string;
  icon?: string;
}

const ENTRIES: readonly Entry[] = [
  { title: 'Paid', date: '2026-12-22T09:00:00Z', description: 'Card', variant: 'success' },
  { title: 'Rejected', date: '2026-12-22T21:30:00Z', variant: 'danger', icon: 'error' },
  { title: 'Sent', date: '2026-12-23T08:00:00Z', variant: 'nonsense' },
];

async function create(
  inputs: Record<string, unknown> = {},
): Promise<ComponentFixture<GogTimelineComponent>> {
  const fixture = TestBed.createComponent(GogTimelineComponent);
  fixture.componentRef.setInput('events', ENTRIES);
  fixture.componentRef.setInput('timeZone', 'UTC');
  for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
  await fixture.whenStable();
  return fixture;
}

const all = (fixture: ComponentFixture<unknown>, selector: string): HTMLElement[] => [
  ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector),
];
/** `Intl` puts a narrow no-break space before AM and PM. */
const texts = (fixture: ComponentFixture<unknown>, selector: string): string[] =>
  all(fixture, selector).map((el) => (el.textContent ?? '').replace(/\s+/g, ' ').trim());

describe('GogTimelineComponent', () => {
  it('draws the events in the order given', async () => {
    const fixture = await create({ events: [...ENTRIES].reverse() });
    expect(texts(fixture, '.gog-timeline__title')).toEqual(['Sent', 'Rejected', 'Paid']);
    expect(texts(fixture, '.gog-timeline__description')).toEqual(['Card']);
  });

  it('is an ordered list that keeps its role, named by ariaLabel', async () => {
    const fixture = await create({ ariaLabel: 'Order history' });
    const list = all(fixture, 'ol')[0];
    expect(list.getAttribute('role')).toBe('list');
    expect(list.getAttribute('aria-label')).toBe('Order history');
    expect(list.children).toHaveLength(3);
  });

  it('writes each time as <time> with the instant', async () => {
    const fixture = await create();
    const time = all(fixture, 'time')[0];
    expect(time.getAttribute('datetime')).toBe('2026-12-22T09:00:00.000Z');
    expect(texts(fixture, 'time')[0]).toBe('Dec 22, 2026, 9:00 AM');
  });

  it('puts the date and the hour on lines of their own beside the line', async () => {
    const fixture = await create({ timePosition: 'beside' });
    const lines = texts(fixture, 'li:first-child .gog-timeline__time-line');
    expect(lines).toEqual(['Dec 22, 2026', '9:00 AM']);
    expect(texts(fixture, 'time')[0]).toBe('Dec 22, 2026 9:00 AM');
  });

  it('formats in its own locale and zone', async () => {
    const fixture = await create({ locale: 'de-DE', timeZone: 'Asia/Tokyo' });
    expect(texts(fixture, 'time')[0]).toBe('22.12.2026, 18:00');
  });

  it("takes the datepicker's configured locale and zone", async () => {
    TestBed.configureTestingModule({
      providers: [provideGogConfig({ datepicker: { locale: 'de-DE', timeZone: 'Asia/Tokyo' } })],
    });
    const fixture = await create({ timeZone: undefined });
    expect(texts(fixture, 'time')[0]).toBe('22.12.2026, 18:00');
  });

  it('draws an event whose date is missing or unreadable, without a time', async () => {
    const fixture = await create({
      events: [{ title: 'A' }, { title: 'B', date: 'not a date' }, { title: 'C', date: null }],
    });
    expect(texts(fixture, '.gog-timeline__title')).toEqual(['A', 'B', 'C']);
    expect(all(fixture, 'time')).toHaveLength(0);
  });

  it('reads the fields through accessors', async () => {
    const fixture = await create({
      events: [{ what: 'Paid', at: { utc: Date.UTC(2026, 0, 2, 3, 4) }, ok: true }],
      eventTitle: 'what',
      eventDate: 'at.utc',
      eventVariant: (event: { ok: boolean }) => (event.ok ? 'success' : 'danger'),
    });
    expect(texts(fixture, '.gog-timeline__title')).toEqual(['Paid']);
    expect(texts(fixture, 'time')).toEqual(['Jan 2, 2026, 3:04 AM']);
    expect(all(fixture, '.gog-timeline__event--success')).toHaveLength(1);
  });

  it('colours the mark by variant, accent for anything else, and hides it', async () => {
    const fixture = await create();
    expect(all(fixture, 'li').map((li) => li.className.split('--')[1])).toEqual([
      'success',
      'danger',
      'accent',
    ]);
    expect(all(fixture, '.gog-timeline__marker[aria-hidden="true"]')).toHaveLength(3);
    expect(all(fixture, '.gog-timeline__dot')).toHaveLength(2);
    expect(all(fixture, '.gog-timeline__badge gog-icon')).toHaveLength(1);
  });

  it('draws nothing with no events', async () => {
    const fixture = await create({ events: [] });
    expect(all(fixture, '*')).toHaveLength(0);
  });

  it('sets the size and time position classes', async () => {
    const fixture = await create({ size: 'sm', timePosition: 'beside' });
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).toContain('gog-timeline--sm');
    expect(host.classList).toContain('gog-timeline--time-beside');
  });

  describe('groupByDay', () => {
    it('says each day once and only the hour in the rows', async () => {
      const fixture = await create({ groupByDay: true });
      expect(texts(fixture, '.gog-timeline__day-title')).toEqual([
        'Tuesday, December 22, 2026',
        'Wednesday, December 23, 2026',
      ]);
      expect(texts(fixture, 'time')).toEqual(['9:00 AM', '9:30 PM', '8:00 AM']);
    });

    it('names each list by its day', async () => {
      const fixture = await create({ groupByDay: true });
      const titles = all(fixture, '.gog-timeline__day-title').map((el) => el.id);
      expect(new Set(titles).size).toBe(2);
      expect(all(fixture, 'ol').map((ol) => ol.getAttribute('aria-labelledby'))).toEqual(titles);
    });

    it('puts ariaLabel around the days', async () => {
      const fixture = await create({ groupByDay: true, ariaLabel: 'History' });
      const host = fixture.nativeElement as HTMLElement;
      expect(host.getAttribute('role')).toBe('group');
      expect(host.getAttribute('aria-label')).toBe('History');
    });

    it('reads the day in the time zone', async () => {
      // 21:30 UTC on the 22nd is the 23rd in Tokyo.
      const fixture = await create({ groupByDay: true, timeZone: 'Asia/Tokyo' });
      expect(all(fixture, 'ol').map((ol) => ol.children.length)).toEqual([1, 2]);
    });

    it('does not sort: a day that comes back is a heading again', async () => {
      const fixture = await create({
        groupByDay: true,
        events: [ENTRIES[0], ENTRIES[2], ENTRIES[1]],
      });
      expect(all(fixture, '.gog-timeline__day-title')).toHaveLength(3);
    });

    it('keeps an event with no date with the ones before it', async () => {
      const fixture = await create({
        groupByDay: true,
        events: [{ title: 'First' }, ENTRIES[0], { title: 'Later' }],
      });
      expect(all(fixture, 'ol').map((ol) => ol.children.length)).toEqual([1, 2]);
      expect(all(fixture, '.gog-timeline__day-title')).toHaveLength(1);
      expect(all(fixture, 'ol')[0].hasAttribute('aria-labelledby')).toBe(false);
    });
  });

  describe('loading', () => {
    it('is busy and shows placeholders in place of the events', async () => {
      const fixture = await create({ loading: true });
      expect((fixture.nativeElement as HTMLElement).getAttribute('aria-busy')).toBe('true');
      expect(all(fixture, 'li')).toHaveLength(0);
      expect(all(fixture, '.gog-timeline__event')).toHaveLength(3);
      fixture.componentRef.setInput('loading', false);
      await fixture.whenStable();
      expect((fixture.nativeElement as HTMLElement).hasAttribute('aria-busy')).toBe(false);
      expect(all(fixture, 'li')).toHaveLength(3);
    });

    it('takes the number of rows from the events, or three', async () => {
      const fixture = await create({ loading: true, events: [] });
      expect(all(fixture, '.gog-timeline__event')).toHaveLength(3);
      fixture.componentRef.setInput('events', [...ENTRIES, ...ENTRIES]);
      await fixture.whenStable();
      expect(all(fixture, '.gog-timeline__event')).toHaveLength(6);
    });
  });

  describe('slots', () => {
    @Component({
      imports: [GogTimelineComponent, GogTimelineEventDirective, GogTimelineMarkerDirective],
      template: `
        <gog-timeline [events]="entries()" timeZone="UTC" groupByDay>
          <ng-template
            gogTimelineEvent
            let-entry
            let-time="time"
            let-index="index"
            [gogTimelineEventTypeOf]="entries()"
          >
            <a href="#">{{ index }} {{ entry.title }} {{ time }}</a>
          </ng-template>
          <ng-template gogTimelineMarker let-entry [gogTimelineMarkerTypeOf]="entries()">
            <b>{{ entry.title.charAt(0) }}</b>
          </ng-template>
        </gog-timeline>
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class Host {
      readonly entries = signal(ENTRIES);
    }

    it('replaces the content and the mark, with the event and its place in the whole array', async () => {
      const fixture = TestBed.createComponent(Host);
      await fixture.whenStable();
      expect(texts(fixture, 'a')).toEqual([
        '0 Paid 9:00 AM',
        '1 Rejected 9:30 PM',
        '2 Sent 8:00 AM',
      ]);
      expect(texts(fixture, 'b')).toEqual(['P', 'R', 'S']);
      expect(all(fixture, '.gog-timeline__title, .gog-timeline__dot')).toHaveLength(0);
      expect(all(fixture, 'time')).toHaveLength(3);
      // An avatar's name is worth hearing, so a custom mark is not hidden.
      expect(all(fixture, '.gog-timeline__marker[aria-hidden]')).toHaveLength(0);
    });
  });
});
