import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogColumn } from './column';
import type { GogColumnWidths, GogTableResizeMode } from './column-resize';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table
      [value]="rows"
      [resizable]="resizable()"
      [resizeMode]="mode()"
      [columnWidths]="widths()"
      (columnWidthsChange)="emitted.push($event); widths.set($event)"
      (gogSortChange)="sorts = sorts + 1"
    >
      <gog-column field="name" header="Name" [sortable]="true" />
      <gog-column field="team" header="Team" width="10rem" [resizable]="teamResizable()" />
      @if (extra()) {
        <gog-column field="extra" header="Extra" />
      }
      <gog-column field="note" header="Note" minWidth="80px" />
    </gog-table>
  `,
})
class Host {
  readonly rows = [{ name: 'a', team: 'b', note: 'c' }];
  readonly resizable = signal(true);
  readonly mode = signal<GogTableResizeMode>('expand');
  readonly widths = signal<GogColumnWidths>({});
  readonly teamResizable = signal(true);
  readonly extra = signal(false);
  readonly emitted: GogColumnWidths[] = [];
  sorts = 0;
}

describe('gog-table — resizable columns', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  const handles = () => all('.gog-table__resize-handle');
  const tableWidth = () => all('table')[0].style.width;

  /** jsdom lays nothing out: the number column is 48 wide, the rest 100 each. */
  const layOut = () => {
    all('th').forEach((th, index) => {
      th.getBoundingClientRect = () => ({ width: index === 0 ? 48 : 100 }) as DOMRect;
    });
  };
  const pointer = async (target: HTMLElement, type: string, clientX = 0) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
    await fixture.whenStable();
  };
  const press = async (target: HTMLElement, key: string, shiftKey = false) => {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
    layOut();
  });

  it('draws no handle and no widths unless asked', async () => {
    host.resizable.set(false);
    await fixture.whenStable();
    expect(handles().length).toBe(0);
    expect(tableWidth()).toBe('100%');
    expect(all('th')[1].getAttribute('aria-label')).toBeNull();
  });

  it('leaves out a column that opts out, and in fit mode any edge with no neighbour to pay', async () => {
    expect(handles().length).toBe(3);
    host.mode.set('fit');
    await fixture.whenStable();
    expect(handles().length).toBe(2);
    host.teamResizable.set(false);
    await fixture.whenStable();
    expect(handles().length).toBe(0);
    host.mode.set('expand');
    await fixture.whenStable();
    expect(handles().length).toBe(2);
  });

  it('follows the pointer and emits once, at the end, with every column', async () => {
    const [handle] = handles();
    await pointer(handle, 'pointerdown', 500);
    await pointer(handle, 'pointermove', 520);
    await pointer(handle, 'pointermove', 535);
    expect(all('col')[1].style.width).toBe('135px');
    expect(host.emitted).toEqual([]);

    await pointer(handle, 'pointerup', 535);
    expect(host.emitted).toEqual([{ name: 135, team: 100, note: 100 }]);
    expect(host.sorts).toBe(0);
  });

  it('emits nothing for a press without movement or a cancelled drag', async () => {
    const [handle] = handles();
    await pointer(handle, 'pointerdown', 500);
    await pointer(handle, 'pointerup', 500);

    await pointer(handle, 'pointerdown', 500);
    await pointer(handle, 'pointermove', 560);
    await press(handle, 'Escape');
    await pointer(handle, 'pointerup', 560);

    expect(host.emitted).toEqual([]);
    expect(all('col')[1].style.width).toBe('');
  });

  it('resizes from the keyboard, down to the column’s minWidth', async () => {
    const note = handles()[2];
    expect((await press(note, 'ArrowRight')).defaultPrevented).toBe(true);
    expect(host.widths()['note']).toBe(110);
    await press(note, 'ArrowLeft', true);
    expect(host.widths()['note']).toBe(80);
    await press(note, 'Home');
    expect(host.widths()['note']).toBe(80);
    expect((await press(note, 'Tab')).defaultPrevented).toBe(false);
  });

  it('turns the direction round in a right-to-left page', async () => {
    all('gog-table')[0].style.direction = 'rtl';
    const [handle] = handles();
    const style = getComputedStyle;
    const spy = vi
      .spyOn(window, 'getComputedStyle')
      .mockImplementation((el) => Object.assign(Object.create(style(el)), { direction: 'rtl' }));
    await press(handle, 'ArrowLeft');
    spy.mockRestore();
    expect(host.widths()['name']).toBe(110);
  });

  it('is as wide as its columns once all are set, and at least full width while some are not', async () => {
    host.widths.set({ name: 200, team: 150, note: 90 });
    await fixture.whenStable();
    expect(tableWidth()).toContain('200px + 150px + 90px');
    expect(tableWidth()).not.toContain('100%');

    host.extra.set(true);
    await fixture.whenStable();
    expect(tableWidth()).toContain('max(100%');
    expect(tableWidth()).toContain('120px');

    host.widths.set({});
    await fixture.whenStable();
    expect(tableWidth()).toBe('100%');
    expect(all('col')[2].style.width).toBe('10rem');
  });

  it('keeps the width of a column that is hidden for now', async () => {
    host.widths.set({ name: 200, team: 150, note: 90, extra: 77 });
    await fixture.whenStable();
    layOut();
    await press(handles()[0], 'ArrowRight');
    expect(host.widths()['extra']).toBe(77);
  });

  it('is a named separator with a value, and does not lend its name to the header', async () => {
    const [handle] = handles();
    handle.dispatchEvent(new FocusEvent('focus'));
    await fixture.whenStable();
    expect(handle.getAttribute('role')).toBe('separator');
    expect(handle.getAttribute('aria-label')).toBe('Resize column Name');
    expect(handle.getAttribute('aria-valuenow')).toBe('100');
    expect(handles()[2].getAttribute('aria-valuemin')).toBe('80');
    expect(all('th')[1].getAttribute('aria-label')).toBe('Name');
  });
});
