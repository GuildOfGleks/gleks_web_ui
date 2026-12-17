import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router, RouterLink, RouterLinkActive } from '@angular/router';

import { gogResetUnnamedWarnings } from '@guildofgleks/ui/shared';

import {
  GogNavGroupComponent,
  GogNavItemDirective,
  GogNavMenuComponent,
} from './nav-menu.component';

const PARTS = [GogNavMenuComponent, GogNavGroupComponent, GogNavItemDirective];

@Component({
  imports: PARTS,
  template: `
    <gog-nav-menu [ariaLabel]="name()">
      <a gogNavItem href="#orders" [attr.aria-current]="mark('orders')">Orders</a>
      <gog-nav-group class="places" label="Places" icon="folder" [(open)]="open">
        <a gogNavItem href="#sites" [attr.aria-current]="mark('sites')">Sites</a>
        <a gogNavItem href="#halls" [attr.aria-current]="mark('halls')">Halls</a>
        <gog-nav-group class="old" label="Old places">
          <a gogNavItem href="#barns" [attr.aria-current]="mark('barns')">Barns</a>
        </gog-nav-group>
      </gog-nav-group>
    </gog-nav-menu>
  `,
})
class Host {
  readonly name = signal('Main');
  readonly page = signal('orders');
  readonly open = signal(false);
  readonly mark = (page: string) => (this.page() === page ? 'page' : null);
}

@Component({
  imports: [...PARTS, RouterLink, RouterLinkActive],
  template: `
    <gog-nav-menu ariaLabel="Main">
      <gog-nav-group label="Places">
        <a gogNavItem routerLink="/sites" routerLinkActive ariaCurrentWhenActive="page">Sites</a>
      </gog-nav-group>
    </gog-nav-menu>
  `,
})
class Routed {}

describe('GogNavMenuComponent', () => {
  let fixture: ComponentFixture<unknown>;
  const el = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector)!;
  const heading = (group: string) => el(`${group} button`);
  const isOpen = (group: string) => heading(group).getAttribute('aria-expanded');
  /** Past the mutation record, which is a microtask behind the attribute. */
  const settle = async () => {
    await fixture.whenStable();
    await Promise.resolve();
    await fixture.whenStable();
  };
  const create = async () => {
    const created = TestBed.createComponent(Host);
    fixture = created;
    await settle();
    return created.componentInstance;
  };

  it('is a named navigation of the app’s own links', async () => {
    await create();
    const nav = el('gog-nav-menu');
    expect(nav.getAttribute('role')).toBe('navigation');
    expect(nav.getAttribute('aria-label')).toBe('Main');
    expect(el('a').className).toContain('gog-nav-menu__item');
    expect(el('a').getAttribute('role')).toBeNull();
  });

  it('opens and closes a group from its heading, which names what it controls', async () => {
    const host = await create();
    expect(isOpen('.places')).toBe('false');
    const content = document.getElementById(heading('.places').getAttribute('aria-controls')!)!;
    expect(content.hasAttribute('inert')).toBe(true);
    expect(content.querySelector('[role="group"]')!.getAttribute('aria-label')).toBe('Places');

    heading('.places').click();
    await settle();
    expect(isOpen('.places')).toBe('true');
    expect(content.hasAttribute('inert')).toBe(false);
    expect(host.open()).toBe(true);
  });

  it('opens every group around the current page, and only then', async () => {
    const host = await create();
    host.page.set('barns');
    await settle();
    expect(isOpen('.places')).toBe('true');
    expect(isOpen('.old')).toBe('true');

    host.page.set('orders');
    await settle();
    expect(isOpen('.places')).toBe('true');
  });

  it('stays closed when the reader closes it, marked, until another page of it is current', async () => {
    const host = await create();
    host.page.set('sites');
    await settle();
    heading('.places').click();
    await settle();
    expect(isOpen('.places')).toBe('false');
    expect(heading('.places').className).toContain('holds-current');

    host.page.set('halls');
    await settle();
    expect(isOpen('.places')).toBe('true');
    expect(heading('.places').className).not.toContain('holds-current');
  });

  it('follows RouterLinkActive with ariaCurrentWhenActive', async () => {
    TestBed.configureTestingModule({
      providers: [provideRouter([{ path: '**', children: [] }])],
    });
    fixture = TestBed.createComponent(Routed);
    await settle();
    expect(isOpen('gog-nav-group')).toBe('false');
    await TestBed.inject(Router).navigateByUrl('/sites');
    await settle();
    expect(el('a').getAttribute('aria-current')).toBe('page');
    expect(isOpen('gog-nav-group')).toBe('true');
  });

  it('warns without a name', async () => {
    gogResetUnnamedWarnings();
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const created = TestBed.createComponent(Host);
    created.componentInstance.name.set('');
    fixture = created;
    await settle();
    expect(warn.mock.calls.flat().join()).toContain('[gog-nav-menu] has no accessible name');
    warn.mockRestore();
  });
});
