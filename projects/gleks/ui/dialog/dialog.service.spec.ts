import { vi } from 'vitest';
import { TestBed } from '@angular/core/testing';

import { DialogService } from './dialog.service';

class DummyDialogComponent {}

describe('DialogService', () => {
  let service: DialogService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(DialogService);
  });

  it('should open and close dialogs', async () => {
    const ref = service.open({ component: DummyDialogComponent });

    expect(service.dialogs().length).toBe(1);
    expect(service.dialogs()[0].zIndex).toBe(1000);
    expect(document.body.style.overflow).toBe('hidden');

    ref.close('done');

    await ref.afterClosed.then((result) => expect(result).toBe('done'));
    expect(service.dialogs()).toEqual([]);
    expect(document.body.style.overflow).toBe('');
  });

  describe('the stacking layer', () => {
    afterEach(() => {
      service.closeAll();
      document.body.style.removeProperty('--gog-dialog-z');
    });

    it('starts from --gog-dialog-z, so moving --gog-z-base moves dialogs with every other layer', () => {
      // theme.css declares it as calc(var(--gog-z-base) + 1000); an app raising the base above
      // another library's overlays must not leave its dialogs under its own dropdowns.
      document.body.style.setProperty('--gog-dialog-z', '2500');

      service.open({ component: DummyDialogComponent });
      service.open({ component: DummyDialogComponent });

      expect(service.dialogs().map((d) => d.zIndex)).toEqual([2500, 2501]);
    });

    it('stacks the next dialog above an explicit zIndex', () => {
      service.open({ component: DummyDialogComponent, zIndex: 1500 });
      service.open({ component: DummyDialogComponent });

      expect(service.dialogs().map((d) => d.zIndex)).toEqual([1500, 1501]);
    });
  });

  it('should close all dialogs', async () => {
    const first = service.open({ component: DummyDialogComponent });
    const second = service.open({ component: DummyDialogComponent });

    expect(service.dialogs()[1].zIndex).toBe(1001);

    service.closeAll(true);

    await first.afterClosed.then((result) => expect(result).toBe(true));
    await second.afterClosed.then((result) => expect(result).toBe(true));
    expect(service.dialogs()).toEqual([]);
    expect(document.body.style.overflow).toBe('');
  });

  describe('the outlet check', () => {
    const ours = (spy: { mock: { calls: unknown[][] } }) =>
      spy.mock.calls.filter(([message]) => String(message).includes('no <gog-dynamic-dialog />'));

    it('warns once, in dev mode, when no outlet is registered', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      service.open({ component: DummyDialogComponent, title: 'One' });
      service.open({ component: DummyDialogComponent, title: 'Two' });
      await Promise.resolve();
      expect(ours(warn)).toHaveLength(1);
      warn.mockRestore();
    });

    it('stays quiet while an outlet is registered', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      const detach = service.registerOutlet();
      service.open({ component: DummyDialogComponent, title: 'One' });
      await Promise.resolve();
      expect(ours(warn)).toHaveLength(0);
      detach();
      warn.mockRestore();
    });
  });
});
