import { Component, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  DIALOG_REF,
  DialogService,
  GogDialogComponent,
  GogDialogFooterDirective,
  GogDynamicDialogComponent,
} from '@guildofgleks/ui/dialog';
import { vi } from 'vitest';

import { GogDrawerComponent, GogDrawerFooterDirective, type GogDrawerSide } from './public-api';

@Component({
  imports: [
    GogDynamicDialogComponent,
    GogDialogComponent,
    GogDialogFooterDirective,
    GogDrawerComponent,
    GogDrawerFooterDirective,
  ],
  template: `
    <gog-dynamic-dialog />
    <gog-drawer
      [(open)]="open"
      title="Filters"
      [side]="side()"
      [width]="width()"
      [height]="height()"
    >
      <p class="body">Body</p>
      @if (buttons()) {
        <div gogDrawerFooter><button type="button" class="apply">Apply</button></div>
      }
    </gog-drawer>
    <gog-dialog [(open)]="dialogOpen" title="Edit">
      <p class="edit">Edit</p>
      <div gogDialogFooter><button type="button">Save</button></div>
    </gog-dialog>
  `,
})
class HostComponent {
  readonly open = signal(false);
  readonly dialogOpen = signal(false);
  readonly buttons = signal(true);
  readonly side = signal<GogDrawerSide>('end');
  readonly width = signal<string | undefined>(undefined);
  readonly height = signal<string | undefined>(undefined);
}

@Component({ template: `<p>Order</p>` })
class OrderComponent {
  readonly ref = inject(DIALOG_REF);
}

describe('GogDrawerComponent', () => {
  async function render() {
    // jsdom lays nothing out; the outlet's focus trap treats zero-size elements as hidden.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue(
      new DOMRect(0, 0, 100, 20),
    );
    const fixture = TestBed.createComponent(HostComponent);
    document.body.appendChild(fixture.nativeElement);
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      await fixture.whenStable();
      await Promise.resolve();
      await fixture.whenStable();
    };
    await settle();
    const panel = () => root.querySelector<HTMLElement>('.gog-dialog__panel');
    return { host: fixture.componentInstance, root, settle, panel };
  }

  afterEach(() => {
    document.body.style.overflow = '';
    vi.restoreAllMocks();
  });

  it('opens at its side, sized by the stylesheet, with a name', async () => {
    const { host, root, settle, panel } = await render();
    expect(panel()).toBeNull();
    host.open.set(true);
    await settle();
    expect(root.querySelector('.gog-dialog__backdrop')?.getAttribute('data-side')).toBe('end');
    expect(panel()?.style.width).toBe('');
    expect(panel()?.style.maxWidth).toBe('');
    expect(panel()?.getAttribute('role')).toBe('dialog');
    const name = document.getElementById(panel()?.getAttribute('aria-labelledby') ?? '');
    expect(name?.textContent?.trim()).toBe('Filters');
    expect(root.querySelector('.gog-dialog__header--draggable')).toBeNull();
  });

  it('takes a width at the start and the end, and a height at the top and the bottom', async () => {
    const { host, settle, panel } = await render();
    host.width.set('30rem');
    host.height.set('50vh');
    host.open.set(true);
    await settle();
    expect(panel()?.style.width).toBe('30rem');
    expect(panel()?.style.height).toBe('');

    host.open.set(false);
    host.side.set('bottom');
    await settle();
    host.open.set(true);
    await settle();
    expect(panel()?.style.width).toBe('');
    expect(panel()?.style.height).toBe('50vh');
  });

  it('is modal: it locks the page, and Escape closes it and gives the page back', async () => {
    const { host, settle, panel } = await render();
    host.open.set(true);
    await settle();
    expect(document.body.style.overflow).toBe('hidden');
    expect(panel()?.contains(document.activeElement)).toBe(true);
    panel()?.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(host.open()).toBe(false);
    expect(panel()).toBeNull();
    expect(document.body.style.overflow).toBe('');
  });

  it('keeps the footer outside what scrolls, and follows it coming and going', async () => {
    const { host, root, settle, panel } = await render();
    host.open.set(true);
    await settle();
    const footer = () => root.querySelector('.gog-dialog__panel > [gogDrawerFooter]');
    expect(footer()?.textContent).toBe('Apply');
    expect(panel()?.querySelector('.gog-dialog__body .body')).toBeTruthy();
    expect(panel()?.querySelector('.gog-dialog__body .apply')).toBeNull();
    host.buttons.set(false);
    await settle();
    expect(footer()).toBeNull();
  });

  it('gives gog-dialog a footer too, and leaves the rest of it a dialog', async () => {
    const { host, root, settle, panel } = await render();
    host.dialogOpen.set(true);
    await settle();
    expect(root.querySelector('.gog-dialog__panel > [gogDialogFooter]')).toBeTruthy();
    expect(root.querySelector('.gog-dialog__backdrop')?.hasAttribute('data-side')).toBe(false);
    expect(panel()?.style.maxWidth).toBe('90vw');
    expect(root.querySelector('.gog-dialog__header--draggable')).toBeTruthy();
  });

  it('opens from code, and is not maximized', async () => {
    const { root, settle, panel } = await render();
    const handle = TestBed.inject(DialogService).open({
      component: OrderComponent,
      title: 'Order 42',
      side: 'start',
      maximizable: true,
      maximized: true,
    });
    await settle();
    expect(panel()?.textContent).toContain('Order');
    expect(handle.maximized()).toBe(false);
    expect(root.querySelector('.gog-dialog__maximize')).toBeNull();
    handle.close();
    await settle();
    expect(panel()).toBeNull();
  });
});
