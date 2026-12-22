import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogImageViewerComponent } from './image-viewer.component';

const IMAGES = [1, 2, 3].map((n) => ({
  src: `data:image/gif;base64,${n}`,
  alt: `Photo ${n}`,
  caption: n === 2 ? 'The second' : undefined,
  thumbnail: `data:image/gif;base64,small${n}`,
}));

@Component({
  imports: [GogImageViewerComponent],
  template: `
    @if (present()) {
      <gog-image-viewer
        [images]="images()"
        [(open)]="open"
        [(activeIndex)]="index"
        [loop]="loop()"
        [showThumbnails]="thumbnails()"
        [ariaLabel]="name()"
      />
    }
  `,
})
class Host {
  readonly images = signal(IMAGES);
  readonly open = signal(false);
  readonly index = signal(0);
  readonly loop = signal(false);
  readonly thumbnails = signal(false);
  readonly name = signal('');
  readonly present = signal(true);
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const dialog = root.querySelector('dialog')!;
  const one = <T extends HTMLElement = HTMLElement>(selector: string) =>
    root.querySelector<T>(selector)!;
  const button = (label: string) => one<HTMLButtonElement>(`dialog button[aria-label="${label}"]`);
  const load = () => {
    one('.gog-image-viewer__image').dispatchEvent(new Event('load'));
    fixture.detectChanges();
  };
  const open = (loaded = true) => {
    fixture.componentInstance.open.set(true);
    fixture.detectChanges();
    if (loaded) load();
  };
  const press = (label: string) => {
    button(label).click();
    fixture.detectChanges();
  };
  const key = (name: string) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    dialog.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  const pointer = (type: string, target: HTMLElement, x: number, pointerId = 1) => {
    const event = new MouseEvent(type, { bubbles: true, clientX: x });
    Object.defineProperty(event, 'pointerId', { value: pointerId });
    target.dispatchEvent(event);
    fixture.detectChanges();
  };
  const host = fixture.componentInstance;
  return { fixture, host, root, dialog, one, button, open, load, press, key, pointer };
}

describe('GogImageViewerComponent', () => {
  const proto = HTMLDialogElement.prototype;

  // jsdom has the element and neither of its methods.
  beforeEach(() => {
    proto.showModal = function () {
      this.open = true;
    };
    proto.close = function () {
      this.open = false;
      this.dispatchEvent(new Event('close'));
    };
  });

  it('is empty until it opens, then a modal dialog with a name', () => {
    const { host, fixture, dialog, open } = setup();
    expect(dialog.open).toBe(false);
    expect(dialog.childElementCount).toBe(0);
    open();
    expect(dialog.open).toBe(true);
    expect(dialog.getAttribute('aria-label')).toBe('Image viewer');
    host.name.set('Room 12');
    fixture.detectChanges();
    expect(dialog.getAttribute('aria-label')).toBe('Room 12');
  });

  it('is busy until the image loads, and says when it does not', () => {
    const { fixture, root, one, open, load } = setup();
    open(false);
    expect(one('.gog-image-viewer__stage').getAttribute('aria-busy')).toBe('true');
    load();
    expect(one('.gog-image-viewer__stage').hasAttribute('aria-busy')).toBe(false);
    one('.gog-image-viewer__image').dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(root.querySelector('[role="alert"]')?.textContent).toBe('The image did not load.');
  });

  it('moves, reads the position out, and stops at the ends unless it loops', () => {
    const { fixture, host, one, button, open, press } = setup();
    open();
    expect(button('Previous image').getAttribute('aria-disabled')).toBe('true');
    press('Next image');
    expect(host.index()).toBe(1);
    expect(one('dialog > [role="status"]').textContent).toBe('2 of 3: Photo 2');
    expect(one('.gog-image-viewer__caption').textContent).toBe('The second');
    press('Next image');
    press('Next image');
    expect(host.index()).toBe(2);
    host.loop.set(true);
    fixture.detectChanges();
    press('Next image');
    expect(host.index()).toBe(0);
  });

  it('has the keys for all of it, and keeps them from a dialog around it', () => {
    const { host, root, open, key } = setup();
    const outside = vi.fn();
    root.addEventListener('keydown', outside);
    open();
    key('ArrowRight');
    expect(host.index()).toBe(1);
    key('End');
    expect(host.index()).toBe(2);
    key('Home');
    expect(host.index()).toBe(0);
    expect(key('PageDown').defaultPrevented).toBe(true);
    expect(key('Tab').defaultPrevented).toBe(false);
    key('Escape');
    expect(host.open()).toBe(false);
    expect(outside).not.toHaveBeenCalled();
  });

  it('zooms by the buttons and keys, and starts each image at its own size', () => {
    const { one, button, open, load, press, key } = setup();
    open();
    const zoom = () => one('.gog-image-viewer__image').style.transform;
    expect(button('Zoom out').getAttribute('aria-disabled')).toBe('true');
    press('Zoom in');
    expect(zoom()).toContain('scale(1.5)');
    key('-');
    expect(zoom()).toContain('scale(1)');
    for (let i = 0; i < 9; i++) key('+');
    expect(zoom()).toContain('scale(5)');
    expect(button('Zoom in').getAttribute('aria-disabled')).toBe('true');
    key('ArrowRight');
    load();
    expect(zoom()).toContain('scale(1)');
  });

  it('zooms by the wheel and keeps the page from scrolling', () => {
    const { fixture, one, open } = setup();
    open();
    const wheel = new WheelEvent('wheel', { deltaY: -200, bubbles: true, cancelable: true });
    one('.gog-image-viewer__stage').dispatchEvent(wheel);
    fixture.detectChanges();
    expect(wheel.defaultPrevented).toBe(true);
    expect(one('.gog-image-viewer__image').style.transform).toContain('scale(1.49');
  });

  it('closes on a press beside the image, not on one on it', () => {
    const { host, one, open, pointer } = setup();
    open();
    pointer('pointerdown', one('.gog-image-viewer__image'), 10);
    pointer('pointerup', one('.gog-image-viewer__stage'), 10);
    expect(host.open()).toBe(true);
    pointer('pointerdown', one('.gog-image-viewer__stage'), 10);
    pointer('pointerup', one('.gog-image-viewer__stage'), 10);
    expect(host.open()).toBe(false);
  });

  it('turns a swipe into the next image, and a short one into nothing', () => {
    const { host, one, open, pointer } = setup();
    open();
    const swipe = (to: number) => {
      pointer('pointerdown', one('.gog-image-viewer__image'), 200);
      pointer('pointermove', one('.gog-image-viewer__stage'), to);
      pointer('pointerup', one('.gog-image-viewer__stage'), to);
    };
    swipe(170);
    expect(host.index()).toBe(0);
    swipe(100);
    expect(host.index()).toBe(1);
    swipe(300);
    expect(host.index()).toBe(0);
  });

  it('zooms by a pinch', () => {
    const { one, open, pointer } = setup();
    open();
    const stage = one('.gog-image-viewer__stage');
    pointer('pointerdown', stage, 100, 1);
    pointer('pointerdown', stage, 200, 2);
    pointer('pointermove', stage, 300, 2);
    expect(one('.gog-image-viewer__image').style.transform).toContain('scale(2)');
  });

  it('offers thumbnails, from the small copies', () => {
    const { fixture, host, root, open } = setup();
    host.thumbnails.set(true);
    open();
    const thumbnails = Array.from(
      root.querySelectorAll<HTMLButtonElement>('.gog-image-viewer__thumbnail'),
    );
    expect(thumbnails.map((el) => el.getAttribute('aria-label'))).toEqual([
      'Photo 1',
      'Photo 2',
      'Photo 3',
    ]);
    expect(thumbnails[0].querySelector('img')!.src).toContain('small1');
    thumbnails[2].click();
    fixture.detectChanges();
    expect(host.index()).toBe(2);
    expect(thumbnails[2].getAttribute('aria-current')).toBe('true');
  });

  it('has no arrows, counter or thumbnails for one image', () => {
    const { host, root, open } = setup();
    host.images.set(IMAGES.slice(0, 1));
    host.thumbnails.set(true);
    open();
    expect(root.querySelectorAll('dialog button')).toHaveLength(3);
    expect(root.querySelector('.gog-image-viewer__counter')).toBeNull();
  });

  it('keeps the caption’s row for an image without one', () => {
    const { one, open, press } = setup();
    open();
    expect(one('.gog-image-viewer__caption').textContent).toBe('');
    press('Next image');
    expect(one('.gog-image-viewer__caption').textContent).toBe('The second');
  });

  it('fades the buttons out behind a still mouse, and not for a finger or a key', () => {
    vi.useFakeTimers();
    try {
      const { fixture, dialog, open, key } = setup();
      open();
      const idleAfter = (pointerType: string) => {
        const move = new Event('pointermove');
        Object.defineProperty(move, 'pointerType', { value: pointerType });
        dialog.dispatchEvent(move);
        vi.advanceTimersByTime(3000);
        fixture.detectChanges();
        return dialog.classList.contains('gog-image-viewer--idle');
      };
      expect(idleAfter('touch')).toBe(false);
      expect(idleAfter('mouse')).toBe(true);
      key('ArrowRight');
      vi.advanceTimersByTime(3000);
      fixture.detectChanges();
      expect(dialog.classList.contains('gog-image-viewer--idle')).toBe(false);
    } finally {
      vi.useRealTimers();
    }
  });

  it('closes the dialog when it is removed, so that the focus goes back', () => {
    const { fixture, host, dialog, open } = setup();
    open();
    host.present.set(false);
    fixture.detectChanges();
    expect(dialog.open).toBe(false);
  });
});
