import { Component, Injectable, inject, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogDialogComponent } from './dialog.component';
import { GogDynamicDialogComponent } from './dynamic-dialog.component';
import { DialogService } from './dialog.service';

/** Provided only by the host component — the shape of a lazy route's service. */
@Injectable()
class HostScopedService {
  readonly name = 'host-scoped';
}

@Component({
  selector: 'gog-test-scoped-reader',
  template: `<span class="scoped">{{ service?.name }}</span>`,
})
class ScopedReaderComponent {
  readonly service = inject(HostScopedService, { optional: true });
}

@Component({
  imports: [GogDynamicDialogComponent, GogDialogComponent, ScopedReaderComponent],
  providers: [HostScopedService],
  template: `
    <gog-dynamic-dialog />
    @if (present()) {
      <gog-dialog
        [(open)]="open"
        title="Edit project"
        width="20rem"
        maximizable
        [(maximized)]="maximized"
      >
        <p class="body">Name: {{ name() }}</p>
        <gog-test-scoped-reader />
        <button type="button" class="save" (click)="open.set(false)">Save</button>
      </gog-dialog>
    }
  `,
})
class HostComponent {
  readonly open = signal(false);
  readonly name = signal('Atlas');
  readonly present = signal(true);
  readonly maximized = signal(false);
}

describe('GogDialogComponent (declarative)', () => {
  async function render(initiallyOpen = false) {
    // jsdom lays nothing out; the outlet's focus trap treats zero-size elements as hidden.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 100,
      height: 20,
      top: 0,
      left: 0,
      right: 100,
      bottom: 20,
      x: 0,
      y: 0,
      toJSON: () => ({}),
    });
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.open.set(initiallyOpen);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const settle = async () => {
      await fixture.whenStable();
      await Promise.resolve();
      await fixture.whenStable();
    };
    return { fixture, host: fixture.componentInstance, root, settle };
  }

  afterEach(() => vi.restoreAllMocks());

  it('renders nothing while closed', async () => {
    const { root } = await render();
    expect(root.querySelector('.gog-dialog__panel')).toBeNull();
    expect(TestBed.inject(DialogService).dialogs()).toHaveLength(0);
  });

  it('opens through the outlet with its options and the projected content', async () => {
    const { host, root, settle } = await render();
    host.open.set(true);
    await settle();

    const panel = root.querySelector('.gog-dialog__panel') as HTMLElement;
    expect(panel).toBeTruthy();
    expect(panel.style.width).toBe('20rem');
    expect(root.querySelector('.gog-dialog__title')?.textContent).toContain('Edit project');
    expect(panel.querySelector('.body')?.textContent).toContain('Name: Atlas');
  });

  it('opens when open starts true', async () => {
    const { root, settle } = await render(true);
    await settle();
    expect(root.querySelector('.gog-dialog__panel .body')).toBeTruthy();
  });

  it('keeps the content bound to the declaring template', async () => {
    const { host, root, settle } = await render(true);
    await settle();
    host.name.set('Borealis');
    await settle();
    expect(root.querySelector('.gog-dialog__panel .body')?.textContent).toContain('Borealis');
  });

  it("resolves the declaring component's providers inside the content", async () => {
    const { root, settle } = await render(true);
    await settle();
    expect(root.querySelector('.gog-dialog__panel .scoped')?.textContent).toBe('host-scoped');
  });

  it('closes when open is set false from the content', async () => {
    const { root, settle } = await render(true);
    await settle();
    (root.querySelector('.gog-dialog__panel .save') as HTMLButtonElement).click();
    await settle();
    expect(root.querySelector('.gog-dialog__panel')).toBeNull();
    expect(TestBed.inject(DialogService).dialogs()).toHaveLength(0);
  });

  it('sets open false when the dialog closes itself', async () => {
    const { host, root, settle } = await render(true);
    await settle();
    (root.querySelector('.gog-dialog__close') as HTMLButtonElement).click();
    await settle();
    expect(host.open()).toBe(false);
    expect(root.querySelector('.gog-dialog__panel')).toBeNull();
  });

  it('fills the window by its button and by the app, and opens again as it was left', async () => {
    const { host, root, settle } = await render(true);
    await settle();
    const panel = () => root.querySelector('.gog-dialog__panel') as HTMLElement;
    const button = () => root.querySelector('.gog-dialog__maximize') as HTMLButtonElement;
    expect(button().getAttribute('aria-label')).toBe('Maximize dialog');

    button().click();
    await settle();
    expect(host.maximized()).toBe(true);
    expect(panel().classList).toContain('gog-dialog__panel--maximized');
    expect(panel().style.width).toBe('');
    expect(button().getAttribute('aria-label')).toBe('Restore dialog size');

    host.open.set(false);
    await settle();
    expect(host.maximized()).toBe(true);
    host.open.set(true);
    await settle();
    expect(panel().classList).toContain('gog-dialog__panel--maximized');

    host.maximized.set(false);
    await settle();
    expect(panel().classList).not.toContain('gog-dialog__panel--maximized');
    expect(panel().style.width).toBe('20rem');
  });

  it('opens again after closing', async () => {
    const { host, root, settle } = await render(true);
    await settle();
    host.open.set(false);
    await settle();
    host.open.set(true);
    await settle();
    expect(root.querySelectorAll('.gog-dialog__panel')).toHaveLength(1);
    expect(root.querySelector('.gog-dialog__panel .body')).toBeTruthy();
  });

  it('closes its dialog when it is destroyed while open', async () => {
    const { host, root, settle } = await render(true);
    await settle();
    host.present.set(false);
    await settle();
    expect(TestBed.inject(DialogService).dialogs()).toHaveLength(0);
    expect(root.querySelector('.gog-dialog__panel')).toBeNull();
  });
});
