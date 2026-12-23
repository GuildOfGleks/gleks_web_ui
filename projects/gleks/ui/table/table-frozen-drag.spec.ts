import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogColumn } from './column';
import type { GogColumnWidths } from './column-resize';
import type { GogColumnFrozen } from './frozen-columns';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table
      [value]="rows"
      [resizable]="true"
      [reorderable]="true"
      [(columnOrder)]="order"
      [(columnWidths)]="widths"
      [showRowNumbers]="false"
      [groupBy]="group()"
    >
      <gog-column field="a" />
      <gog-column field="b" [frozen]="b()" />
      <gog-column field="c" />
      <gog-column field="d" [frozen]="d()" />
      <gog-column field="e" />
      <gog-column field="f" frozen="end" />
    </gog-table>
  `,
})
class Host {
  readonly rows = [{ a: 1, b: 2, c: 3, d: 4, e: 5, f: 6 }];
  readonly order = signal<readonly string[]>([]);
  readonly widths = signal<GogColumnWidths>({});
  readonly b = signal<GogColumnFrozen>('start');
  readonly d = signal<GogColumnFrozen>('start');
  readonly group = signal('');
}

/** Drawn as b, d | a, c, e | f, each 100 wide, in a room of 700; a, c and e are scrolled by 80. */
const LEFT: Record<string, number> = { b: 0, d: 100, a: 120, c: 220, e: 320, f: 600 };

describe('gog-table — dragging with frozen columns', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  const header = (field: string) => all('th').find((th) => th.textContent?.trim() === field)!;
  const drawn = () =>
    all('th')
      .map((th) => th.textContent?.trim())
      .join('');
  const line = () => all('.gog-table__drop-line')[0]?.style.left;
  const pointer = async (target: EventTarget, type: string, clientX: number) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, buttons: 1 });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    target.dispatchEvent(event);
    await fixture.whenStable();
  };
  const press = async (target: HTMLElement, key: string, held = false) => {
    target.dispatchEvent(
      new KeyboardEvent('keydown', {
        key,
        ctrlKey: held,
        shiftKey: held,
        bubbles: true,
        cancelable: true,
      }),
    );
    await fixture.whenStable();
  };

  beforeEach(async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ) {
      const left = this.tagName === 'TH' ? LEFT[this.textContent!.trim()] : undefined;
      return left === undefined ? new DOMRect(0, 0, 700, 120) : new DOMRect(left, 0, 100, 40);
    });
    vi.spyOn(Element.prototype, 'clientWidth', 'get').mockReturnValue(700);
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await fixture.whenStable();
  });
  afterEach(() => vi.restoreAllMocks());

  it('drops a scrolling column among the scrolling ones, however far the pointer goes', async () => {
    await pointer(header('e'), 'pointerdown', 370);
    await pointer(document, 'pointermove', 20);
    // `a` starts at 120 and is half under the held ones, which end at 200.
    expect(line()).toBe('220px');
    await pointer(document, 'pointerup', 20);
    expect(drawn()).toBe('bdaecf');
  });

  it('drops a held column among the held ones', async () => {
    await pointer(header('b'), 'pointerdown', 50);
    await pointer(document, 'pointermove', 650);
    expect(line()).toBe('200px');
    await pointer(document, 'pointerup', 650);
    expect(drawn()).toBe('dbacef');
  });

  it('keeps the place a column has when it is let go of', async () => {
    await press(header('b'), 'ArrowRight', true);
    expect(drawn()).toBe('dbacef');
    host.b.set(false);
    host.d.set(false);
    await fixture.whenStable();
    expect(drawn()).toBe('adcbef');
  });

  it('stops at the end of its part from the keyboard too', async () => {
    await press(header('a'), 'ArrowLeft', true);
    await press(header('e'), 'ArrowRight', true);
    await press(header('d'), 'ArrowRight', true);
    await press(header('f'), 'ArrowLeft', true);
    expect(host.order()).toEqual([]);
  });

  it('resizes a column held at the end from its start', async () => {
    const handle = header('f').querySelector<HTMLElement>('.gog-table__resize-handle')!;
    expect(handle.classList).toContain('gog-table__resize-handle--start');
    expect(all('.gog-table__resize-handle--start')).toHaveLength(1);
    await press(handle, 'ArrowRight');
    expect(host.widths()['f']).toBeLessThan(100);
    await pointer(handle, 'pointerdown', 600);
    await pointer(handle, 'pointermove', 580);
    await pointer(handle, 'pointerup', 580);
    expect(host.widths()['f']).toBe(120);
  });

  it('stops a held column before the table would let go of it', async () => {
    const handle = header('b').querySelector<HTMLElement>('.gog-table__resize-handle')!;
    // 300 of 350 are held.
    expect(handle.getAttribute('aria-valuemax')).toBe('150');
    await pointer(handle, 'pointerdown', 100);
    await pointer(handle, 'pointermove', 400);
    await pointer(handle, 'pointerup', 400);
    expect(host.widths()['b']).toBe(150);
  });

  it('holds the name of a group in the room there is', async () => {
    host.group.set('a');
    await fixture.whenStable();
    const text = all('.gog-table__group-text')[0];
    expect(text.style.getPropertyValue('--gog-table-heading-room')).toBe('700px');
    expect(text.classList).toContain('gog-table__group-text--held');
  });
});
