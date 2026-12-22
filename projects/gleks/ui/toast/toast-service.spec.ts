import { TestBed } from '@angular/core/testing';

import { ToastService } from './toast-service';

describe('ToastService', () => {
  let service: ToastService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(ToastService);
  });

  it('should show toasts with defaults', () => {
    const id = service.show({ message: 'Saved' });

    expect(id).toBeTruthy();
    expect(service.toasts()).toEqual([
      {
        id,
        message: 'Saved',
        type: 'info',
        iconName: 'info',
        iconTemplate: null,
        actions: [],
        isSticky: false,
        duration: 4000,
        position: 'bottom-right',
        dedupeKey: 'Saved|info|info|bottom-right|default|',
        revision: 0,
      },
    ]);
  });

  it('should dismiss and clear toasts', () => {
    const first = service.show({ message: 'Saved' });
    const second = service.show({ message: 'Done', type: 'success' });

    service.dismiss(first);
    expect(service.toasts().map((toast) => toast.id)).toEqual([second]);

    service.dismissAll();
    expect(service.toasts()).toEqual([]);
  });

  it('should refresh duplicate toasts', () => {
    const first = service.show({ message: 'Saved' });
    const second = service.show({ message: 'Saved' });

    expect(second).toBe(first);
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].revision).toBe(1);
  });

  it('should refresh duplicate toasts even when they carry equivalent actions', () => {
    const makeConfig = () => ({
      message: 'Saved successfully',
      actions: [{ label: 'Undo', onClick: () => {} }],
    });

    const first = service.show(makeConfig());
    const second = service.show(makeConfig());
    const third = service.show(makeConfig());

    expect(second).toBe(first);
    expect(third).toBe(first);
    expect(service.toasts().length).toBe(1);
    expect(service.toasts()[0].revision).toBe(2);
  });

  describe('group', () => {
    it('dismissAll(group) removes only that group, and leaves ungrouped toasts', () => {
      const plain = service.show({ message: 'Saved' });
      service.info('Uploading a.png', { group: 'upload' });
      const other = service.info('Report ready', { group: 'reports' });
      service.error('b.png failed', { group: 'upload', isSticky: true });

      service.dismissAll('upload');
      expect(service.toasts().map((toast) => toast.id)).toEqual([plain, other]);
    });

    it('dismissAll() with no group still removes everything', () => {
      service.show({ message: 'Saved' });
      service.info('Uploading', { group: 'upload' });
      service.dismissAll();
      expect(service.toasts()).toEqual([]);
    });

    it('keeps the same message in two groups as two toasts', () => {
      service.info('Done', { group: 'a' });
      service.info('Done', { group: 'b' });
      service.info('Done', { group: 'a' });
      expect(service.toasts().map((toast) => toast.group)).toEqual(['a', 'b']);
    });

    it('leaves the inferred dedupeKey of an ungrouped toast unchanged', () => {
      service.show({ message: 'Saved' });
      const [toast] = service.toasts();
      expect(toast.dedupeKey).toBe('Saved|info|info|bottom-right|default|');
      expect('group' in toast).toBe(false);
    });
  });
});
