import { Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GogMenuComponent, GogMenuItemDirective, GogMenuTriggerDirective } from './menu.component';

@Component({
  imports: [GogMenuComponent, GogMenuItemDirective, GogMenuTriggerDirective],
  template: `
    <button class="trigger" [gogMenuTrigger]="file">File</button>
    <gog-menu #file ariaLabel="File">
      <button gogMenuItem class="open" (click)="ran.push('open')">Open</button>
      <button gogMenuItem class="export" [gogMenuTrigger]="exportTo">Export</button>
      <button gogMenuItem class="share" [gogMenuTrigger]="share">Share</button>
      <a gogMenuItem class="link" href="#x" (click)="ran.push('link'); $event.preventDefault()">
        Help
      </a>
    </gog-menu>
    <gog-menu #exportTo ariaLabel="Export">
      <button gogMenuItem class="pdf" (click)="ran.push('pdf')">PDF</button>
      <button gogMenuItem class="image" [gogMenuTrigger]="images">Image</button>
    </gog-menu>
    <gog-menu #images ariaLabel="Image">
      <button gogMenuItem class="png" (click)="ran.push('png')">PNG</button>
    </gog-menu>
    <gog-menu #share ariaLabel="Share">
      <button gogMenuItem class="mail">Mail</button>
    </gog-menu>
    <button class="outside">Elsewhere</button>
  `,
})
class Host {
  readonly ran: string[] = [];
}

describe('gog-menu submenus', () => {
  let fixture: ComponentFixture<Host>;

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await settle();
  });

  afterEach(() => fixture.destroy());

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }
  const el = (selector: string) => document.querySelector(selector) as HTMLElement;
  const open = () => [...document.querySelectorAll('[role="menu"]')].map((m) => m.ariaLabel);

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
  async function hover(selector: string, wait: number): Promise<void> {
    const event = new MouseEvent('pointerover', { bubbles: true });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    el(selector).dispatchEvent(event);
    await new Promise((resolve) => setTimeout(resolve, wait));
    await settle();
  }

  it('says which items open a menu, and whether it is open', async () => {
    await click('.trigger');
    expect(el('.open').hasAttribute('aria-haspopup')).toBe(false);
    expect(el('.export').getAttribute('aria-haspopup')).toBe('menu');
    expect(el('.export').getAttribute('aria-expanded')).toBe('false');
    await click('.export');
    expect(el('.export').getAttribute('aria-expanded')).toBe('true');
  });

  it('goes in and out with the sideways arrows, and up and down stay the menu’s', async () => {
    await click('.trigger');
    await key('ArrowDown');
    expect(document.activeElement).toBe(el('.export'));
    expect(open()).toEqual(['File']);

    await key('ArrowRight');
    expect(open()).toEqual(['File', 'Export']);
    expect(document.activeElement).toBe(el('.pdf'));
    await key('ArrowDown');
    await key('ArrowRight');
    expect(document.activeElement).toBe(el('.png'));

    await key('ArrowLeft');
    expect(open()).toEqual(['File', 'Export']);
    expect(document.activeElement).toBe(el('.image'));
    await key('Escape');
    expect(open()).toEqual(['File']);
    expect(document.activeElement).toBe(el('.export'));
  });

  it('closes every level when a command is chosen, with the focus back on the trigger', async () => {
    await click('.trigger');
    await click('.export');
    await click('.image');
    await click('.png');
    expect(fixture.componentInstance.ran).toEqual(['png']);
    expect(open()).toEqual([]);
    expect(document.activeElement).toBe(el('.trigger'));
  });

  it('closes every level on a press outside, and only the submenu on one in its parent', async () => {
    await click('.trigger');
    await click('.export');
    el('.open').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle();
    expect(open()).toEqual(['File']);

    await click('.export');
    el('.pdf').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle();
    expect(open()).toEqual(['File', 'Export']);
    el('.outside').dispatchEvent(new MouseEvent('pointerdown', { bubbles: true }));
    await settle();
    expect(open()).toEqual([]);
  });

  it('closes every level on Tab', async () => {
    await click('.trigger');
    await click('.export');
    await key('Tab');
    expect(open()).toEqual([]);
  });

  it('opens on hover without taking the focus in, and swaps for another item’s', async () => {
    await click('.trigger');
    await hover('.export', 150);
    expect(open()).toEqual(['File', 'Export']);
    expect(document.activeElement).toBe(el('.export'));
    // The click that follows a hover leaves it open.
    await click('.export');
    expect(open()).toEqual(['File', 'Export']);

    await hover('.share', 350);
    expect(open()).toEqual(['File', 'Share']);
    await hover('.open', 350);
    expect(open()).toEqual(['File']);
  });

  it('lets the pointer cross another item on its way to the submenu', async () => {
    await click('.trigger');
    await hover('.export', 150);
    await hover('.share', 50);
    await hover('.pdf', 400);
    expect(open()).toEqual(['File', 'Export']);
  });

  it('activates a link with Space too', async () => {
    await click('.trigger');
    await key('End');
    expect(document.activeElement).toBe(el('.link'));
    await key(' ');
    expect(fixture.componentInstance.ran).toEqual(['link']);
    expect(open()).toEqual([]);
  });
});
