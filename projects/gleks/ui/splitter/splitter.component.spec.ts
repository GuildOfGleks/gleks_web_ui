import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { type GogOrientation, provideGogConfig } from '@guildofgleks/ui/shared';

import { GogSplitterComponent, GogSplitterPaneComponent } from './splitter.component';

@Component({
  imports: [GogSplitterComponent, GogSplitterPaneComponent],
  template: `
    <gog-splitter id="outer" [(sizes)]="sizes" [orientation]="orientation()" [dir]="dir()">
      <gog-splitter-pane ariaLabel="Files" minSize="100px">files</gog-splitter-pane>
      @if (middle()) {
        <gog-splitter-pane>middle</gog-splitter-pane>
      }
      <gog-splitter-pane ariaLabel="Preview" minSize="25%">
        <gog-splitter id="inner">
          <gog-splitter-pane>a</gog-splitter-pane>
          <gog-splitter-pane>b</gog-splitter-pane>
        </gog-splitter>
      </gog-splitter-pane>
    </gog-splitter>
  `,
})
class Host {
  readonly sizes = signal<readonly number[]>([]);
  readonly orientation = signal<GogOrientation>('horizontal');
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly middle = signal(false);
}

describe('GogSplitterComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  const all = (selector: string) =>
    Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
  /** Of the outer splitter: its handles and panes are its panes' children. */
  const handles = () => all('#outer > gog-splitter-pane > [role="separator"]');
  const panes = () => all('#outer > gog-splitter-pane > .gog-splitter__pane');
  const shares = () => panes().map((pane) => Math.round(Number(pane.style.flexGrow)));
  const settle = () => fixture.whenStable();

  /** jsdom lays nothing out, so the panes are given what a 400px splitter would. */
  const layOut = () => {
    vi.spyOn(all('#outer')[0], 'clientWidth', 'get').mockReturnValue(400);
    vi.spyOn(all('#outer')[0], 'clientHeight', 'get').mockReturnValue(400);
    for (const pane of panes()) {
      pane.getBoundingClientRect = () => {
        const px = (Number(pane.style.flexGrow) / 100) * 400;
        return new DOMRect(0, 0, px, px);
      };
    }
  };
  const pointer = async (type: string, at: number, pointerId = 1) => {
    handles()[0].dispatchEvent(
      new PointerEvent(type, { clientX: at, clientY: at, pointerId, button: 0, bubbles: true }),
    );
    await settle();
  };
  const press = async (key: string, init: KeyboardEventInit = {}) => {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init });
    handles()[0].dispatchEvent(event);
    await settle();
    return event;
  };

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    await settle();
    layOut();
  });

  it('shares the room equally, with one handle between every two panes', async () => {
    expect(shares()).toEqual([50, 50]);
    expect(handles().length).toBe(1);
    host.middle.set(true);
    await settle();
    expect(shares()).toEqual([33, 33, 33]);
    expect(handles().length).toBe(2);
    expect(all('#inner [role="separator"]').length).toBe(1);
  });

  it('takes the sizes it is given, and the limits as CSS', async () => {
    host.sizes.set([30, 70]);
    await settle();
    expect(shares()).toEqual([30, 70]);
    expect(panes().map((pane) => pane.style.minWidth)).toEqual(['100px', '25%']);

    host.orientation.set('vertical');
    await settle();
    expect(panes().map((pane) => pane.style.minHeight)).toEqual(['100px', '25%']);
    expect(panes()[0].style.minWidth).toBe('');
  });

  it('is a named separator with the size of the pane before it', async () => {
    const handle = handles()[0];
    expect(handle.getAttribute('aria-orientation')).toBe('vertical');
    expect(handle.getAttribute('aria-label')).toBe('Resize Files');
    expect(handle.getAttribute('aria-controls')).toBe(panes()[0].id);
    expect(handle.getAttribute('aria-valuenow')).toBe('50');
    expect(handle.tabIndex).toBe(0);
    expect(panes()[0].getAttribute('role')).toBe('group');
    host.orientation.set('vertical');
    await settle();
    expect(handle.getAttribute('aria-orientation')).toBe('horizontal');
  });

  it('follows a drag, stops at the limits, and emits once at the end', async () => {
    await pointer('pointerdown', 200);
    await pointer('pointermove', 240);
    expect(shares()).toEqual([60, 40]);
    expect(host.sizes()).toEqual([]);
    await pointer('pointermove', 20, 2);
    expect(shares()).toEqual([60, 40]);
    await pointer('pointermove', 20);
    expect(shares()).toEqual([25, 75]);
    await pointer('pointermove', 390);
    expect(shares()).toEqual([75, 25]);
    await pointer('pointerup', 390);
    expect(host.sizes()).toEqual([75, 25]);
  });

  it('changes nothing for a press without a move, and drops a drag on Escape', async () => {
    await pointer('pointerdown', 200);
    await pointer('pointerup', 200);
    expect(host.sizes()).toEqual([]);

    await pointer('pointerdown', 200);
    await pointer('pointermove', 240);
    await press('Escape');
    await pointer('pointerup', 240);
    expect(shares()).toEqual([50, 50]);
    expect(host.sizes()).toEqual([]);
  });

  it('moves with the arrows along it, Home and End', async () => {
    expect((await press('ArrowRight')).defaultPrevented).toBe(true);
    expect(host.sizes()).toEqual([52.5, 47.5]);
    await press('ArrowLeft', { shiftKey: true });
    expect(host.sizes()).toEqual([40, 60]);
    await press('Home');
    expect(host.sizes()).toEqual([25, 75]);
    await press('End');
    expect(host.sizes()).toEqual([75, 25]);
    expect((await press('ArrowDown')).defaultPrevented).toBe(false);
    expect((await press('ArrowLeft', { altKey: true })).defaultPrevented).toBe(false);
  });

  it('turns round under RTL, and only sideways', async () => {
    host.dir.set('rtl');
    await settle();
    await press('ArrowRight');
    expect(host.sizes()).toEqual([47.5, 52.5]);
    await pointer('pointerdown', 200);
    await pointer('pointermove', 190);
    await pointer('pointerup', 190);
    expect(host.sizes()).toEqual([50, 50]);

    host.orientation.set('vertical');
    await settle();
    await press('ArrowDown');
    expect(host.sizes()).toEqual([52.5, 47.5]);
  });

  it('takes the handle’s name from GOG_CONFIG', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideGogConfig({ labels: { resizePane: (pane) => `${pane || 'Bereich'}: Größe` } }),
      ],
    });
    fixture = TestBed.createComponent(Host);
    await settle();
    expect(handles()[0].getAttribute('aria-label')).toBe('Files: Größe');
  });
});
