import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogColumn } from './column';
import { GogTableComponent } from './table.component';

/*
 * A column from an `@for` is in the table's query before its inputs are set. What the table reads of
 * its columns in an effect runs in between.
 */
@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table
      [value]="rows"
      [filter]="text()"
      [showColumnFilters]="fields()"
      [columnFilters]="asked()"
      [columnOrder]="order()"
      [showRowNumbers]="false"
    >
      <gog-column field="a" />
      @for (field of more(); track field) {
        <gog-column [field]="field" />
      }
      <gog-column field="z" />
    </gog-table>
  `,
})
class Host {
  readonly rows = [
    { a: 'one', b: 'two', c: 'three', z: 'end' },
    { a: 'four', b: 'five', c: 'six', z: 'end' },
  ];
  readonly more = signal(['b', 'c']);
  readonly text = signal('');
  readonly fields = signal(false);
  readonly asked = signal<Record<string, unknown>>({});
  readonly order = signal<readonly string[]>([]);
}

describe('gog-table — columns from a loop', () => {
  const show = async (set: (host: Host) => void) => {
    const fixture = TestBed.createComponent(Host);
    set(fixture.componentInstance);
    await fixture.whenStable();
    const texts = (selector: string) =>
      Array.from((fixture.nativeElement as HTMLElement).querySelectorAll(selector)).map((cell) =>
        cell.textContent?.trim(),
      );
    return { fixture, titles: () => texts('th'), cells: () => texts('.gog-table__td') };
  };

  it('stands where the loop puts them, and takes one more', async () => {
    const { fixture, titles } = await show(() => undefined);
    expect(titles()).toEqual(['a', 'b', 'c', 'z']);
    fixture.componentInstance.more.set(['b', 'c', 'd']);
    await fixture.whenStable();
    expect(titles()).toEqual(['a', 'b', 'c', 'd', 'z']);
  });

  it('works with a text to filter by from the start', async () => {
    const { cells } = await show((host) => host.text.set('six'));
    expect(cells()).toEqual(['four', 'five', 'six', 'end']);
  });

  it('works with a field over each column, one asked from the start', async () => {
    const { cells } = await show((host) => {
      host.fields.set(true);
      host.asked.set({ c: 'thr' });
    });
    expect(cells()).toEqual(['one', 'two', 'three', 'end']);
  });

  it('works with an order from the start', async () => {
    const { titles } = await show((host) => host.order.set(['c', 'a', 'b', 'z']));
    expect(titles()).toEqual(['c', 'a', 'b', 'z']);
  });
});
