import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import {
  GogMenuComponent,
  GogMenuItemDirective,
  GogMenuTriggerDirective,
} from '@guildofgleks/ui/menu';
import { GogMenubarComponent, GogMenubarItemDirective } from './menubar.component';

@Component({
  imports: [
    GogMenubarComponent,
    GogMenubarItemDirective,
    GogMenuComponent,
    GogMenuItemDirective,
    GogMenuTriggerDirective,
  ],
  template: `
    <gog-menubar ariaLabel="Main menu">
      <button gogMenubarItem class="file" [gogMenuTrigger]="file">File</button>
      <button gogMenubarItem class="locked" disabled>Locked</button>
      <button gogMenubarItem class="edit" [gogMenuTrigger]="edit">Edit</button>
      <a gogMenubarItem class="help" href="#help" (click)="help = true; $event.preventDefault()">
        Help
      </a>
    </gog-menubar>
    <gog-menu #file ariaLabel="File">
      <button gogMenuItem class="new" (click)="created = true">New</button>
    </gog-menu>
    <gog-menu #edit ariaLabel="Edit"><button gogMenuItem class="undo">Undo</button></gog-menu>
    <button class="outside">Elsewhere</button>
  `,
})
class Host {
  help = false;
  created = false;
}

describe('GogMenubarComponent', () => {
  let fixture: ComponentFixture<Host>;
  const el = (selector: string) => document.querySelector(selector) as HTMLElement;
  const open = () => [...document.querySelectorAll('[role="menu"]')].map((m) => m.ariaLabel);

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await settle();
  });

  afterEach(() => fixture.destroy());

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }
  async function click(selector: string): Promise<void> {
    el(selector).click();
    await settle();
  }
  async function key(name: string): Promise<void> {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
    await settle();
  }
  async function hover(selector: string): Promise<void> {
    const event = new MouseEvent('pointerenter');
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    el(selector).dispatchEvent(event);
    await settle();
  }
  /** jsdom lays nothing out: the row needs `needed` px and has `available`. */
  async function fold(needed: number, available: number): Promise<void> {
    const host = el('gog-menubar');
    Object.defineProperty(host, 'clientWidth', { value: available, configurable: true });
    Object.defineProperty(el('[role="menubar"]'), 'scrollWidth', {
      value: needed,
      configurable: true,
    });
    const bar = fixture.debugElement.children[0].componentInstance as { fit(): void };
    bar.fit();
    await settle();
  }

  it('is a named menubar with one tab stop, on the item the focus was on last', async () => {
    expect(el('[role="menubar"]').getAttribute('aria-label')).toBe('Main menu');
    const stops = () =>
      [...document.querySelectorAll('[gogMenubarItem]')].map((item) =>
        item.getAttribute('tabindex'),
      );
    expect(stops()).toEqual(['0', '-1', '-1', '-1']);
    el('.edit').focus();
    await settle();
    expect(stops()).toEqual(['-1', '-1', '0', '-1']);
  });

  it('moves along the items by arrow, past a disabled one, and round the ends', async () => {
    el('.file').focus();
    await key('ArrowRight');
    expect(document.activeElement).toBe(el('.edit'));
    await key('End');
    expect(document.activeElement).toBe(el('.help'));
    await key('ArrowRight');
    expect(document.activeElement).toBe(el('.file'));
    expect(open()).toEqual([]);
  });

  it('swaps the open menu from inside it, and stops at an item that has none', async () => {
    el('.file').focus();
    await key('ArrowDown');
    expect(document.activeElement).toBe(el('.new'));
    await key('ArrowRight');
    expect(open()).toEqual(['Edit']);
    expect(document.activeElement).toBe(el('.undo'));
    await key('ArrowRight');
    expect(open()).toEqual([]);
    expect(document.activeElement).toBe(el('.help'));
  });

  it('follows the mouse only while a menu is open', async () => {
    await hover('.edit');
    expect(open()).toEqual([]);
    await click('.file');
    await hover('.edit');
    expect(open()).toEqual(['Edit']);
    expect(document.activeElement).toBe(el('.edit'));
    await key('Escape');
    expect(open()).toEqual([]);
    expect(document.activeElement).toBe(el('.edit'));
  });

  it('activates a link with Space', async () => {
    el('.help').focus();
    await key(' ');
    expect(fixture.componentInstance.help).toBe(true);
  });

  describe('when the items do not fit', () => {
    const toggle = () => document.querySelector('.gog-menubar__toggle') as HTMLButtonElement;

    it('folds into a button, and back into a row when there is room', async () => {
      await fold(400, 300);
      expect(toggle().getAttribute('aria-label')).toBe('Menu');
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(el('[role="menubar"]').getAttribute('aria-orientation')).toBe('vertical');
      await fold(0, 500);
      expect(toggle()).toBeNull();
    });

    it('opens as a list: up and down move, right goes into a menu and left comes back', async () => {
      await fold(400, 300);
      toggle().click();
      await settle();
      expect(document.activeElement).toBe(el('.file'));
      await key('ArrowDown');
      expect(document.activeElement).toBe(el('.edit'));
      await key('ArrowRight');
      expect(document.activeElement).toBe(el('.undo'));
      await key('ArrowLeft');
      expect(open()).toEqual([]);
      expect(document.activeElement).toBe(el('.edit'));
      await key('Escape');
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle());
    });

    it('folds away once a command is chosen, in the list or in a menu', async () => {
      await fold(400, 300);
      toggle().click();
      await settle();
      await click('.file');
      await click('.new');
      expect(fixture.componentInstance.created).toBe(true);
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
      expect(document.activeElement).toBe(toggle());

      toggle().click();
      await settle();
      await click('.help');
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });

    it('folds away on a press outside, and not on one in a menu opened from it', async () => {
      await fold(400, 300);
      toggle().click();
      await settle();
      await click('.file');
      el('.new').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      await settle();
      expect(toggle().getAttribute('aria-expanded')).toBe('true');
      el('.outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
      await settle();
      expect(toggle().getAttribute('aria-expanded')).toBe('false');
    });
  });
});
