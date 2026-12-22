import { Component, inject, Injectable, input } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import {
  DialogService as GogDialogService,
  GogDynamicDialogComponent,
} from '@guildofgleks/ui/dialog';
import { ToastService } from '@guildofgleks/ui/toast';

import { ConfirmationService, ConfirmEventType } from './confirmation.service';
import { DialogService } from './dialog.service';
import { DynamicDialogConfig } from './dynamic-dialog-config';
import { DynamicDialogRef } from './dynamic-dialog-ref';
import { MessageService } from './message.service';

@Injectable()
class RouteService {
  readonly name = 'route';
}

@Component({ template: '<p class="content">{{ text }} {{ extra() }}</p>' })
class ContentComponent {
  readonly config = inject(DynamicDialogConfig);
  readonly ref = inject(DynamicDialogRef);
  readonly route = inject(RouteService, { optional: true });
  readonly extra = input('');
  readonly text = `${this.config.data?.id} ${this.route?.name}`;
}

@Component({ template: '', providers: [DialogService, RouteService] })
class OpenerComponent {
  readonly dialogs = inject(DialogService);
}

describe('primeng-compat', () => {
  describe('MessageService', () => {
    const shown = () => TestBed.inject(ToastService).toasts();

    it('shows the summary as a title, or alone as the message', () => {
      const service = TestBed.inject(MessageService);
      service.add({ severity: 'warn', summary: 'Order', detail: 'Late', life: 900 });
      service.add({ severity: 'secondary', summary: 'Saved', sticky: true });

      expect(shown()).toMatchObject([
        { title: 'Order', message: 'Late', type: 'warning', duration: 900, isSticky: false },
        { message: 'Saved', type: 'info', isSticky: true },
      ]);
      expect(shown()[1].title).toBeUndefined();
    });

    it('clears by key, or everything', () => {
      const service = TestBed.inject(MessageService);
      service.addAll([{ summary: 'A', key: 'a' }, { summary: 'B' }]);
      service.clear('a');
      expect(shown().map((toast) => toast.message)).toEqual(['B']);
      service.clear();
      expect(shown()).toEqual([]);
    });
  });

  describe('through the outlet', () => {
    let fixture: ComponentFixture<GogDynamicDialogComponent>;
    const root = () => fixture.nativeElement as HTMLElement;
    const panel = () => root().querySelector('.gog-dialog__panel') as HTMLElement | null;
    const settle = async () => {
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
      await fixture.whenStable();
    };
    const escape = async () => {
      panel()!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      await settle();
    };
    const pressBackdrop = async () => {
      const backdrop = root().querySelector('.gog-dialog__backdrop')!;
      for (const type of ['pointerdown', 'pointerup'])
        backdrop.dispatchEvent(new MouseEvent(type, { bubbles: true }));
      await settle();
    };

    beforeEach(() => {
      fixture = TestBed.createComponent(GogDynamicDialogComponent);
    });
    // An open dialog leaves the page's scroll locked for the specs after this one.
    afterEach(() => TestBed.inject(GogDialogService).closeAll());

    describe('ConfirmationService', () => {
      const button = (index: number) =>
        root().querySelectorAll<HTMLButtonElement>('.gog-confirm-prompt__actions .gog-btn')[index];

      it('asks with the header, and calls the side that was chosen', async () => {
        const service = TestBed.inject(ConfirmationService);
        const calls: unknown[] = [];
        const ask = () =>
          service.confirm({
            header: 'Delete?',
            message: 'For good',
            acceptLabel: 'Yes',
            rejectLabel: 'No',
            acceptButtonStyleClass: 'p-button-text p-button-danger',
            accept: () => calls.push('accepted'),
            reject: (type) => calls.push(type),
          });

        ask();
        await settle();
        expect(root().querySelector('.gog-dialog__title')?.textContent).toContain('Delete?');
        expect(panel()?.textContent).toContain('For good');
        expect(root().querySelector('.gog-confirm-prompt--danger')).not.toBeNull();
        expect(button(0).textContent?.trim()).toBe('No');
        button(1).click();
        await settle();

        ask();
        await settle();
        button(0).click();
        await settle();
        expect(calls).toEqual(['accepted', ConfirmEventType.REJECT]);
      });

      it('closes without calling either side', async () => {
        const service = TestBed.inject(ConfirmationService);
        const called = vi.fn();
        service.confirm({ message: 'Reload?', accept: called, reject: called });
        await settle();
        expect(panel()).not.toBeNull();

        service.close();
        await settle();
        expect(panel()).toBeNull();
        expect(called).not.toHaveBeenCalled();
      });
    });

    describe('DialogService', () => {
      const open = (config: DynamicDialogConfig = {}) =>
        TestBed.createComponent(OpenerComponent).componentInstance.dialogs.open(ContentComponent, {
          header: 'Edit',
          ...config,
        })!;

      it('hands the content its config, its inputs and the opener’s services', async () => {
        open({ data: { id: 7 }, inputValues: { extra: 'given' } });
        await settle();
        expect(root().querySelector('.content')?.textContent).toBe('7 route given');
      });

      it('tells the result once, then completes', async () => {
        const ref = open();
        const events: unknown[] = [];
        ref.onClose.subscribe({
          next: (value) => events.push(value),
          complete: () => events.push('complete'),
        });
        await settle();
        ref.close({ saved: true });
        ref.close('again');
        await settle();
        expect(events).toEqual([{ saved: true }, 'complete']);
        expect(panel()).toBeNull();
      });

      it('closes only the ways PrimeNG did', async () => {
        const bare = open({ modal: true });
        await settle();
        expect(root().querySelector('.gog-dialog__close')).toBeNull();
        await escape();
        expect(panel()).not.toBeNull();
        bare.close();
        await settle();

        const closed = vi.fn();
        open({ modal: true, closable: true }).onClose.subscribe(closed);
        await settle();
        await pressBackdrop();
        expect(panel()).not.toBeNull();
        await escape();
        expect(panel()).toBeNull();
        expect(closed).toHaveBeenCalledWith(undefined);
      });

      it('tells the content when it fills the window', async () => {
        const ref = open({ maximizable: true });
        const told: unknown[] = [];
        ref.onMaximize.subscribe((value) => told.push(value));
        await settle();
        const button = () => root().querySelector<HTMLButtonElement>('.gog-dialog__maximize')!;
        button().click();
        await settle();
        button().click();
        await settle();
        expect(told).toEqual([{ maximized: true }, { maximized: false }]);
      });

      it('does not open a second one of the same', async () => {
        const { dialogs } = TestBed.createComponent(OpenerComponent).componentInstance;
        const first = dialogs.open(ContentComponent, { header: 'A' });
        expect(dialogs.open(ContentComponent, { header: 'A' })).toBeNull();
        expect(dialogs.open(ContentComponent, { header: 'A', duplicate: true })).not.toBeNull();
        first?.close();
        await settle();
      });
    });
  });
});
