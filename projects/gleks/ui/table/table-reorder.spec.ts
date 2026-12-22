import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogColumn, GogColumnHeaderDirective } from './column';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn, GogColumnHeaderDirective],
  template: `
    <gog-table
      [value]="rows"
      [reorderable]="reorderable()"
      [resizable]="true"
      [columnOrder]="order()"
      (columnOrderChange)="emitted.push($event); order.set($event)"
      (gogSortChange)="sorts = sorts + 1"
    >
      <gog-column field="name" header="Name" [sortable]="true" />
      @if (teamShown()) {
        <gog-column field="team" header="Team" />
      }
      <gog-column field="note" header="Note">
        <ng-template gogColumnHeader><input class="probe" /></ng-template>
      </gog-column>
    </gog-table>
  `,
})
class Host {
  readonly rows = [{ name: 'a', team: 'b', note: 'c' }];
  readonly reorderable = signal(true);
  readonly order = signal<readonly string[]>([]);
  readonly teamShown = signal(true);
  readonly emitted: (readonly string[])[] = [];
  sorts = 0;
}

describe('gog-table — reorderable columns', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  /** Without the row number column. */
  const headers = () => all('th').slice(1);
  const cells = () =>
    all('tbody td')
      .slice(1)
      .map((td) => td.textContent?.trim());

  /** jsdom lays nothing out: the number column ends at 50, and each column is 100 wide. */
  const layOut = () => {
    headers().forEach((th, index) => {
      th.getBoundingClientRect = () => new DOMRect(50 + index * 100, 0, 100, 40);
    });
    for (const box of all('.gog-table-wrapper, .gog-scroll__viewport')) {
      box.getBoundingClientRect = () => new DOMRect(0, 0, 350, 120);
    }
  };
  const ghost = () => all('.gog-table__drag')[0];
  const line = () => all('.gog-table__drop-line')[0]?.style.left;
  const dispatchPointer = (
    target: EventTarget,
    type: string,
    clientX: number,
    { buttons = 1, pointerType = 'mouse' } = {},
  ) => {
    const event = new MouseEvent(type, { bubbles: true, cancelable: true, clientX, buttons });
    Object.defineProperty(event, 'pointerId', { value: 1 });
    Object.defineProperty(event, 'pointerType', { value: pointerType });
    target.dispatchEvent(event);
  };
  const pointer = async (...args: Parameters<typeof dispatchPointer>) => {
    dispatchPointer(...args);
    await fixture.whenStable();
  };
  const press = async (target: HTMLElement, key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', {
      key,
      ctrlKey: true,
      shiftKey: true,
      bubbles: true,
      cancelable: true,
      ...init,
    });
    target.dispatchEvent(event);
    await fixture.whenStable();
    return event;
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    host = fixture.componentInstance;
    await fixture.whenStable();
    layOut();
  });

  it('does nothing unless asked, though a given order still applies', async () => {
    host.reorderable.set(false);
    host.order.set(['note', 'name']);
    await fixture.whenStable();
    expect(cells()).toEqual(['c', 'a', 'b']);
    expect((await press(headers()[1], 'ArrowLeft')).defaultPrevented).toBe(false);
    expect(headers().some((th) => th.hasAttribute('tabindex'))).toBe(false);
    expect(host.emitted).toEqual([]);
  });

  it('drags a header to the gap under the pointer, marks it, and does not sort', async () => {
    const button = all('.gog-table__sort-button')[0];
    await pointer(button, 'pointerdown', 100);
    await pointer(document, 'pointermove', 102);
    expect(all('.gog-table--reordering').length).toBe(0);
    await pointer(document, 'pointermove', 220);
    expect(line()).toBe('250px');
    expect(ghost().textContent?.trim()).toBe('Name');
    // Held where it was taken, 50px into the header.
    expect(ghost().style.left).toBe('170px');
    expect(cells()).toEqual(['a', 'b', 'c']);
    await pointer(document, 'pointermove', 340);
    expect(line()).toBe('350px');
    // Not past the table's own edge.
    expect(ghost().style.left).toBe('250px');

    // A browser sends the click straight after the release.
    dispatchPointer(document, 'pointerup', 340);
    button.click();
    await fixture.whenStable();
    expect(host.emitted).toEqual([['team', 'note', 'name']]);
    expect(host.sorts).toBe(0);
    expect(cells()).toEqual(['b', 'c', 'a']);
    expect(all('.gog-table--reordering').length).toBe(0);
  });

  it('still sorts on a press that did not travel', async () => {
    const button = all('.gog-table__sort-button')[0];
    await pointer(button, 'pointerdown', 100);
    await pointer(document, 'pointerup', 101);
    button.click();
    expect(host.sorts).toBe(1);
    expect(host.emitted).toEqual([]);
  });

  it('drops the drag on Escape, on a release it never saw, and beside its own place', async () => {
    const [name] = headers();
    await pointer(name, 'pointerdown', 100);
    await pointer(document, 'pointermove', 340);
    await press(name, 'Escape', { ctrlKey: false, shiftKey: false });
    await pointer(document, 'pointerup', 340);

    await pointer(name, 'pointerdown', 100);
    await pointer(document, 'pointermove', 340);
    await pointer(document, 'pointermove', 340, { buttons: 0 });
    await pointer(document, 'pointerup', 340);

    await pointer(name, 'pointerdown', 100);
    await pointer(document, 'pointermove', 180);
    expect(all('.gog-table__drag').length).toBe(1);
    expect(all('.gog-table__drop-line').length).toBe(0);
    await pointer(document, 'pointerup', 180);
    expect(host.emitted).toEqual([]);
  });

  it('leaves a finger, the resize handle and a control in a header template alone', async () => {
    const starts: [HTMLElement, string][] = [
      [headers()[0], 'touch'],
      [all('.gog-table__resize-handle')[0], 'mouse'],
      [all('.probe')[0], 'mouse'],
    ];
    for (const [target, pointerType] of starts) {
      await pointer(target, 'pointerdown', 100, { pointerType });
      await pointer(document, 'pointermove', 340);
      expect(all('.gog-table--reordering').length).toBe(0);
      await pointer(document, 'pointerup', 340);
    }
    expect((await press(all('.probe')[0], 'ArrowLeft')).defaultPrevented).toBe(false);
    expect(host.emitted).toEqual([]);
  });

  it('moves from the keyboard, keeps focus, says where the column is, and stops at the ends', async () => {
    const button = all('.gog-table__sort-button')[0];
    button.focus();
    await press(button, 'ArrowLeft');
    expect(host.emitted).toEqual([]);

    await press(button, 'ArrowRight');
    expect(host.order()).toEqual(['team', 'name', 'note']);
    expect(document.activeElement).toBe(button);
    expect(all('[aria-live="polite"]')[0].textContent).toBe('Name: 2 / 3');
    await press(button, 'ArrowRight');
    await press(button, 'ArrowRight');
    expect(host.order()).toEqual(['team', 'note', 'name']);
    expect(host.emitted.length).toBe(2);
  });

  it('gives focus to a header with no sort button of its own', () => {
    expect(headers().map((th) => th.getAttribute('tabindex'))).toEqual([null, '0', '0']);
    expect(headers()[1].getAttribute('aria-keyshortcuts')).toContain('Control+Shift+ArrowLeft');
  });

  it('keeps the place of a column that is hidden for now', async () => {
    host.order.set(['team', 'name', 'note']);
    host.teamShown.set(false);
    await fixture.whenStable();
    await press(headers()[1], 'ArrowLeft');
    expect(host.order()).toEqual(['team', 'note', 'name']);
  });
});
