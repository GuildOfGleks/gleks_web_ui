import { provideHttpClient } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { App } from './app';

describe('App shell', () => {
  async function render(): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture.nativeElement as HTMLElement;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([]), provideHttpClient()],
    }).compileComponents();
  });

  it('names the site and lists the components in the navigation', async () => {
    const page = await render();

    expect(page.querySelector('.logo-title')?.textContent).toContain('GUILD OF GLEKS UI');
    const links = Array.from(page.querySelectorAll('#lab-nav a'), (a) => a.getAttribute('href'));
    expect(links).toContain('/components/button');
    expect(links).toContain('/components/table');
  });

  it('scrolls the page and its outline with gog-scroll, and mounts both overlay outlets', async () => {
    const page = await render();

    expect(page.querySelector('gog-scroll.lab-main-scroll router-outlet')).toBeTruthy();
    expect(page.querySelector('.lab-sidebar-right gog-scroll app-toc')).toBeTruthy();
    expect(page.querySelector('gog-dynamic-dialog')).toBeTruthy();
    expect(page.querySelector('gog-toast-container')).toBeTruthy();
  });
});
