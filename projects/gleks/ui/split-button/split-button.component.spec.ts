import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GogMenuComponent, GogMenuItemDirective } from '@guildofgleks/ui/menu';
import { GogSplitButtonComponent } from './split-button.component';

@Component({
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  template: `
    <gog-split-button
      [menu]="more"
      [disabled]="disabled()"
      [loading]="loading()"
      [menuLabel]="label()"
      (gogClick)="ran.push('save')"
      >Save</gog-split-button
    >
    <gog-menu #more ariaLabel="Other ways">
      <button gogMenuItem class="close" (click)="ran.push('close')">Save and close</button>
      <button gogMenuItem class="copy">Save a copy</button>
    </gog-menu>
  `,
})
class Host {
  readonly disabled = signal(false);
  readonly loading = signal(false);
  readonly label = signal<string | undefined>(undefined);
  readonly ran: string[] = [];
}

describe('GogSplitButtonComponent', () => {
  let fixture: ComponentFixture<Host>;
  const main = () => document.querySelector('.gog-split-button__main button') as HTMLButtonElement;
  const toggle = () => document.querySelector('.gog-split-button__toggle') as HTMLButtonElement;
  const panel = () => document.querySelector<HTMLElement>('[role="menu"]');

  beforeEach(async () => {
    fixture = TestBed.createComponent(Host);
    await settle();
  });

  afterEach(() => fixture.destroy());

  async function settle(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
  }

  it('runs the main action, and opens nothing', async () => {
    main().click();
    await settle();
    expect(fixture.componentInstance.ran).toEqual(['save']);
    expect(panel()).toBeNull();
  });

  it('opens the menu from the second button, and comes back to it', async () => {
    expect(toggle().getAttribute('aria-label')).toBe('More options');
    expect(toggle().getAttribute('aria-haspopup')).toBe('menu');
    expect(toggle().getAttribute('aria-expanded')).toBe('false');
    toggle().click();
    await settle();
    expect(toggle().getAttribute('aria-expanded')).toBe('true');
    expect(toggle().getAttribute('aria-controls')).toBe(panel()?.id);

    (document.querySelector('.close') as HTMLElement).click();
    await settle();
    expect(fixture.componentInstance.ran).toEqual(['close']);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(toggle());
  });

  it('opens by arrow, at the first item or the last', async () => {
    toggle().dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await settle();
    expect(document.activeElement).toBe(document.querySelector('.copy'));
  });

  it('ends the menu where the second button ends, and gives it no width of its own', async () => {
    toggle().getBoundingClientRect = () =>
      ({ top: 10, bottom: 40, left: 760, right: 800, width: 40, height: 30 }) as DOMRect;
    const width = vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(130);
    toggle().click();
    await settle();
    expect(panel()?.style.left).toBe('670px');
    expect(panel()?.classList).toContain('gog-menu--end');
    width.mockRestore();
  });

  it('refuses both while loading, without dropping the focus', async () => {
    toggle().focus();
    fixture.componentInstance.loading.set(true);
    await settle();
    expect(document.activeElement).toBe(toggle());
    expect(toggle().getAttribute('aria-disabled')).toBe('true');
    toggle().click();
    main().click();
    await settle();
    expect(panel()).toBeNull();
    expect(fixture.componentInstance.ran).toEqual([]);
  });

  it('disables both, and takes a name for the second', async () => {
    fixture.componentInstance.disabled.set(true);
    fixture.componentInstance.label.set('Ways to save');
    await settle();
    expect(main().disabled).toBe(true);
    expect(toggle().disabled).toBe(true);
    expect(toggle().getAttribute('aria-label')).toBe('Ways to save');
  });
});
