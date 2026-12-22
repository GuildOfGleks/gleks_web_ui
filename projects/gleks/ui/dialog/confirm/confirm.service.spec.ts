import { Component, ErrorHandler } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { DialogService } from '../dialog.service';
import { GogDynamicDialogComponent } from '../dynamic-dialog.component';
import { ConfirmService } from './confirm.service';

@Component({ template: '<input class="typed" /><button type="button">Save</button>' })
class FormContent {}

describe('ConfirmService', () => {
  let fixture: ComponentFixture<GogDynamicDialogComponent>;
  let confirm: ConfirmService;
  let root: HTMLElement;
  const handled: unknown[] = [];

  function create(labels?: { confirm: string; cancel: string }) {
    handled.length = 0;
    TestBed.configureTestingModule({
      providers: [
        { provide: ErrorHandler, useValue: { handleError: (e: unknown) => handled.push(e) } },
        ...(labels ? [provideGogConfig({ labels })] : []),
      ],
    });
    fixture = TestBed.createComponent(GogDynamicDialogComponent);
    root = fixture.nativeElement;
    document.body.append(root);
    confirm = TestBed.inject(ConfirmService);
  }
  beforeEach(() => {
    // jsdom lays nothing out, and the outlet focuses only what has a size.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockReturnValue({
      width: 10,
      height: 10,
    } as DOMRect);
  });
  afterEach(() => {
    // An open dialog leaves the page's scroll locked for the specs after this one.
    TestBed.inject(DialogService).closeAll();
    root.remove();
    vi.restoreAllMocks();
  });

  const settle = async () => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  const panel = () => root.querySelector<HTMLElement>('.gog-dialog__panel');
  const buttons = () =>
    Array.from(root.querySelectorAll<HTMLButtonElement>('.gog-confirm-prompt__actions .gog-btn'));
  const cross = () => root.querySelector<HTMLElement>('.gog-dialog__close');
  const texts = () => buttons().map((button) => button.textContent!.trim());
  const press = async (key: string) => {
    panel()!.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await settle();
  };

  it('asks with a title alone, and answers true', async () => {
    create();
    const answer = confirm.ask({ title: 'Archive?' });
    await settle();
    expect(panel()!.getAttribute('role')).toBe('alertdialog');
    expect(root.querySelector('.gog-dialog__title')!.textContent!.trim()).toBe('Archive?');
    expect(panel()!.hasAttribute('aria-describedby')).toBe(false);
    expect(texts()).toEqual(['Cancel', 'Confirm']);
    expect(document.activeElement).toBe(buttons()[1]);
    buttons()[1].click();
    expect(await answer).toBe(true);
  });

  it('answers false to cancelling, the cross and Escape', async () => {
    create();
    const closings = [
      () => buttons()[0].click(),
      () => cross()!.click(),
      () => void press('Escape'),
    ];
    for (const close of closings) {
      const answer = confirm.ask({ title: 'Archive?' });
      await settle();
      close();
      expect(await answer).toBe(false);
      await settle();
      expect(panel()).toBeNull();
    }
  });

  it('describes itself, and opens a dangerous question on Cancel', async () => {
    create();
    void confirm.ask({
      title: 'Delete?',
      description: 'For good.',
      icon: 'warning',
      severity: 'danger',
    });
    await settle();
    const id = panel()!.getAttribute('aria-describedby')!;
    expect(root.querySelector(`#${id}`)!.textContent!.trim()).toBe('For good.');
    expect(root.querySelector('.gog-confirm-prompt__icon')).not.toBeNull();
    expect(document.activeElement).toBe(buttons()[0]);
  });

  it('takes its buttons from the call, then from the labels', async () => {
    create({ confirm: 'Ja', cancel: 'Nein' });
    void confirm.ask({ title: 'Archive?', confirmText: 'Archive' });
    await settle();
    expect(texts()).toEqual(['Nein', 'Archive']);
  });

  it('stays open and cannot be closed while its action runs', async () => {
    create();
    let finish!: () => void;
    const answer = confirm.ask({
      title: 'Delete?',
      action: () => new Promise<void>((resolve) => (finish = resolve)),
    });
    await settle();
    const button = buttons()[1];
    button.click();
    await settle();
    expect(button.getAttribute('aria-busy')).toBe('true');
    expect(buttons()[0].disabled).toBe(true);
    expect(cross()).toBeNull();
    expect(buttons()[1]).toBe(button);
    expect(document.activeElement).toBe(button);
    await press('Escape');
    expect(panel()).not.toBeNull();

    finish();
    expect(await answer).toBe(true);
  });

  it('stays open when the action fails, and lets the reader cancel', async () => {
    create();
    const failure = new Error('offline');
    const answer = confirm.ask({ title: 'Delete?', action: () => Promise.reject(failure) });
    await settle();
    buttons()[1].click();
    await settle();
    expect(handled).toEqual([failure]);
    expect(buttons()[1].getAttribute('aria-busy')).toBeNull();
    expect(cross()).not.toBeNull();
    buttons()[0].click();
    expect(await answer).toBe(false);
  });

  it('waits for an observable to complete, and for nothing where nothing is returned', async () => {
    create();
    let subscribed = 0;
    const observable = {
      subscribe: (observer: { complete: () => void }) => {
        subscribed++;
        observer.complete();
      },
    };
    for (const action of [() => observable, () => undefined]) {
      const answer = confirm.ask({ title: 'Delete?', action });
      await settle();
      buttons()[1].click();
      expect(await answer).toBe(true);
      await settle();
    }
    expect(subscribed).toBe(1);
  });

  it('answers no when the app takes the question back', async () => {
    create();
    const answer = confirm.ask({ title: 'Reload?' });
    await settle();
    confirm.dismiss();
    expect(await answer).toBe(false);
    await settle();
    expect(panel()).toBeNull();
  });

  it('keeps a dialog’s content and focus when the dialog is moved', async () => {
    create();
    const dialogs = TestBed.inject(DialogService);
    dialogs.open({ title: 'Edit', component: FormContent });
    await settle();
    const input = root.querySelector<HTMLInputElement>('.typed')!;
    input.value = 'draft';
    input.focus();
    dialogs.updatePosition(dialogs.dialogs()[0].id, 10, 10);
    await settle();
    expect(root.querySelector('.typed')).toBe(input);
    expect(document.activeElement).toBe(input);
  });
});
