import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogBadgeComponent } from './badge.component';

describe('GogBadgeComponent', () => {
  let fixture: ComponentFixture<GogBadgeComponent>;
  let host: HTMLElement;

  async function set(inputs: Record<string, unknown>) {
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }
  beforeEach(() => {
    fixture = TestBed.createComponent(GogBadgeComponent);
    host = fixture.nativeElement;
  });

  it('caps a count and leaves a word alone', async () => {
    for (const [value, text] of [
      [12, '12'],
      [99, '99'],
      [100, '99+'],
      ['150', '99+'],
      ['NEW', 'NEW'],
    ]) {
      await set({ value });
      expect(host.textContent!.trim()).toBe(text);
    }
    await set({ value: 12, max: 9 });
    expect(host.textContent!.trim()).toBe('9+');
  });

  it('shows a zero, and nothing for no value', async () => {
    await set({ value: 0 });
    expect(host.textContent!.trim()).toBe('0');
    expect(host.classList).not.toContain('gog-inline-badge--empty');
    for (const value of [null, undefined, '', ' ']) {
      await set({ value });
      expect(host.classList).toContain('gog-inline-badge--empty');
    }
  });

  it('is a dot without text, shown with no value', async () => {
    await set({ value: 5, dot: true });
    expect(host.textContent!.trim()).toBe('');
    expect(host.classList).toContain('gog-inline-badge--dot');
    await set({ value: null });
    expect(host.classList).not.toContain('gog-inline-badge--empty');
  });

  it('is read by its label in place of the value', async () => {
    await set({ value: 12 });
    expect(host.querySelector('[aria-hidden]')).toBeNull();
    await set({ ariaLabel: '12 unread' });
    expect(host.querySelector('[aria-hidden="true"]')!.textContent).toBe('12');
    expect(host.querySelector('.gog-visually-hidden')!.textContent).toBe('12 unread');
  });

  it('carries its variant and size', async () => {
    await set({ value: 1 });
    expect(host.className.split(' ').sort()).toEqual(
      'gog-inline-badge gog-badge--danger gog-inline-badge--md'.split(' ').sort(),
    );
    await set({ variant: 'neutral', size: 'lg' });
    expect(host.className.split(' ').sort()).toEqual(
      'gog-inline-badge gog-badge--neutral gog-inline-badge--lg'.split(' ').sort(),
    );
  });
});
