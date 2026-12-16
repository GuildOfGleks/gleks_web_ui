import { Component, ErrorHandler, inject, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogPopoverComponent, GogPopoverTriggerDirective } from '@guildofgleks/ui/popover';

import { DialogService } from '../dialog.service';
import { ConfirmService, type ConfirmOptions } from './confirm.service';

@Component({
  imports: [GogPopoverComponent, GogPopoverTriggerDirective],
  template: `
    @if (shown()) {
      <button id="row" type="button" (click)="ask($event)"><i>Delete</i></button>
    }
    <button id="menu-item" type="button" (click)="shown.set(false)">Close</button>
    <button id="outside" type="button">Elsewhere</button>
    <button id="parent" type="button" [gogPopoverTrigger]="pop">More</button>
    <gog-popover #pop
      ><button id="nested" type="button" (click)="ask($event)">Delete</button></gog-popover
    >
  `,
})
class Host {
  readonly confirm = inject(ConfirmService);
  readonly shown = signal(true);
  options: ConfirmOptions = { title: 'Delete the row?' };
  readonly answers: boolean[] = [];

  async ask(anchor: Event | HTMLElement): Promise<void> {
    this.answers.push(await this.confirm.ask({ ...this.options, anchor }));
  }
}

describe('ConfirmService beside an element', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;

  const byId = (id: string) => document.getElementById(id)!;
  const panel = () =>
    document.querySelector('.gog-confirm-popover')?.closest<HTMLElement>('.gog-popover') ?? null;
  const buttons = () =>
    Array.from(document.querySelectorAll<HTMLButtonElement>('.gog-confirm-popover .gog-btn'));
  const settle = async () => {
    for (let i = 0; i < 3; i++) {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  };
  const click = async (element: HTMLElement) => {
    element.click();
    await settle();
  };

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [{ provide: ErrorHandler, useValue: { handleError: () => {} } }],
    });
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    document.body.append(fixture.nativeElement);
    await settle();
  });
  afterEach(() => fixture.nativeElement.remove());

  it('asks in a popover that has the question for a name, and answers true', async () => {
    host.options = { title: 'Delete?', description: 'For good.' };
    await click(byId('row'));
    const opened = panel()!;
    expect(opened.getAttribute('role')).toBe('alertdialog');
    expect(byId(opened.getAttribute('aria-labelledby')!).textContent).toBe('Delete?');
    expect(byId(opened.getAttribute('aria-describedby')!).textContent!.trim()).toBe('For good.');
    expect(TestBed.inject(DialogService).dialogs()).toEqual([]);
    expect(document.activeElement).toBe(buttons()[1]);
    await click(buttons()[1]);
    expect(host.answers).toEqual([true]);
    expect(panel()).toBeNull();
    expect(document.activeElement).toBe(byId('row'));
  });

  it('answers false to Cancel, Escape and a press outside', async () => {
    const closings = [
      () => buttons()[0].click(),
      () => panel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })),
      () => byId('outside').dispatchEvent(new Event('pointerdown', { bubbles: true })),
    ];
    for (const close of closings) {
      await click(byId('row'));
      close();
      await settle();
      expect(panel()).toBeNull();
    }
    expect(host.answers).toEqual([false, false, false]);
  });

  it('takes an element too, and opens a dangerous question on Cancel', async () => {
    host.options = { title: 'Delete?', severity: 'danger' };
    void host.ask(byId('outside'));
    await settle();
    expect(document.activeElement).toBe(buttons()[0]);
    await click(buttons()[0]);
    expect(document.activeElement).toBe(byId('outside'));
  });

  it('answers false when its element leaves the page', async () => {
    await click(byId('row'));
    host.shown.set(false);
    await settle();
    expect(panel()).toBeNull();
    expect(host.answers).toEqual([false]);
  });

  it('asks in a dialog when its element left before the question opened', async () => {
    host.shown.set(true);
    void host.ask(byId('row'));
    host.shown.set(false);
    await settle();
    expect(panel()).toBeNull();
    const [dialog] = TestBed.inject(DialogService).dialogs();
    expect(dialog.config.title).toBe('Delete the row?');
    TestBed.inject(DialogService).closeAll();
    await settle();
    expect(host.answers).toEqual([false]);
  });

  it('holds while its action runs, even with its element gone', async () => {
    let finish!: () => void;
    host.options = {
      title: 'Delete?',
      action: () => new Promise<void>((resolve) => (finish = resolve)),
    };
    await click(byId('row'));
    await click(buttons()[1]);
    byId('outside').dispatchEvent(new Event('pointerdown', { bubbles: true }));
    host.shown.set(false);
    await settle();
    expect(panel()).not.toBeNull();
    finish();
    await settle();
    expect(panel()).toBeNull();
    expect(host.answers).toEqual([true]);
  });

  it('lets the reader try again or cancel after a failure', async () => {
    host.options = { title: 'Delete?', action: () => Promise.reject(new Error('offline')) };
    await click(byId('row'));
    await click(buttons()[1]);
    expect(buttons()[0].disabled).toBe(false);
    await click(buttons()[0]);
    expect(host.answers).toEqual([false]);
  });

  it('answers the question already open with false when another is asked', async () => {
    await click(byId('row'));
    void host.ask(byId('outside'));
    await settle();
    expect(host.answers).toEqual([false]);
    expect(document.querySelectorAll('.gog-confirm-popover').length).toBe(1);
    await click(buttons()[1]);
    expect(host.answers).toEqual([false, true]);
  });

  it('leaves open the popover it was asked from', async () => {
    await click(byId('parent'));
    await click(byId('nested'));
    expect(panel()).not.toBeNull();
    buttons()[1].dispatchEvent(new Event('pointerdown', { bubbles: true }));
    await click(buttons()[1]);
    expect(host.answers).toEqual([true]);
    expect(document.activeElement).toBe(byId('nested'));
  });
});
