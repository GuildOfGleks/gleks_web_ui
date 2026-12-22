import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import {
  GogCarouselComponent,
  type GogCarouselIndicator,
  type GogCarouselItemClick,
  GogCarouselItemDirective,
} from './carousel.component';

const PHOTOS = [1, 2, 3, 4, 5].map((n) => ({
  src: `data:image/gif;base64,${n}`,
  alt: `Photo ${n}`,
  caption: n === 1 ? 'The first' : undefined,
}));

@Component({
  imports: [GogCarouselComponent],
  template: `
    <gog-carousel
      [items]="photos()"
      [(activeIndex)]="index"
      [itemsPerView]="perView()"
      [loop]="loop()"
      [clickable]="clickable()"
      [indicator]="indicator()"
      [autoplayInterval]="interval()"
      ariaLabel="Photos"
      (gogItemClick)="clicked = $event"
    />
  `,
})
class Host {
  readonly photos = signal(PHOTOS);
  readonly index = signal(0);
  readonly perView = signal(1);
  readonly loop = signal(false);
  readonly clickable = signal(false);
  readonly interval = signal(0);
  readonly indicator = signal<GogCarouselIndicator>('dots');
  clicked: GogCarouselItemClick<unknown> | null = null;
}

@Component({
  imports: [GogCarouselComponent, GogCarouselItemDirective],
  template: `
    <gog-carousel [items]="rooms" ariaLabel="Rooms">
      <ng-template
        gogCarouselItem
        let-room
        let-index="index"
        let-active="active"
        [gogCarouselItemTypeOf]="rooms"
      >
        <p>{{ index }}: {{ room.name }}{{ active ? ' *' : '' }}</p>
        <input />
      </ng-template>
    </gog-carousel>
  `,
})
class TemplateHost {
  readonly rooms = [{ name: 'One' }, { name: 'Two' }];
}

function setup() {
  const fixture = TestBed.createComponent(Host);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  const all = <T extends HTMLElement = HTMLElement>(selector: string) =>
    Array.from(root.querySelectorAll<T>(selector));
  const press = (selector: string, at = 0) => {
    all(selector)[at].click();
    fixture.detectChanges();
  };
  const key = (target: HTMLElement, name: string) => {
    const event = new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    fixture.detectChanges();
    return event;
  };
  return { fixture, host: fixture.componentInstance, root, all, press, key };
}

describe('GogCarouselComponent', () => {
  it('draws photos, each a named group, in a named region', () => {
    const { root, all } = setup();
    expect(root.querySelector('[role="region"]')?.getAttribute('aria-label')).toBe('Photos');
    expect(all('img').map((img) => img.getAttribute('alt'))).toEqual(PHOTOS.map((p) => p.alt));
    expect(all('.gog-carousel__slide')[1].getAttribute('aria-label')).toBe('2 of 5');
    expect(all('.gog-carousel__caption').map((el) => el.textContent)).toEqual(['The first']);
  });

  it('moves by the arrows and stops at the ends without losing the focus', () => {
    const { host, all, press } = setup();
    expect(all('.gog-carousel__arrow--previous')[0].getAttribute('aria-disabled')).toBe('true');
    press('.gog-carousel__arrow--previous');
    expect(host.index()).toBe(0);
    for (let i = 0; i < 6; i++) press('.gog-carousel__arrow--next');
    expect(host.index()).toBe(4);
    const next = all<HTMLButtonElement>('.gog-carousel__arrow--next')[0];
    expect(next.getAttribute('aria-disabled')).toBe('true');
    expect(next.disabled).toBe(false);
  });

  it('goes round with loop', () => {
    const { fixture, host, all, press } = setup();
    host.loop.set(true);
    fixture.detectChanges();
    press('.gog-carousel__arrow--previous');
    expect(host.index()).toBe(4);
    press('.gog-carousel__arrow--next');
    expect(host.index()).toBe(0);
    expect(all('[aria-disabled]')).toEqual([]);
  });

  it('has copies past both ends with loop, and each slide live once', () => {
    const { fixture, host, all } = setup();
    expect(all('.gog-carousel__slide')).toHaveLength(5);
    host.loop.set(true);
    host.perView.set(2);
    fixture.detectChanges();
    const live = () =>
      all('.gog-carousel__slide:not([inert])').map((slide) => slide.getAttribute('aria-label'));
    expect(all('.gog-carousel__slide')).toHaveLength(15);
    expect(live()).toEqual([1, 2, 3, 4, 5].map((n) => `${n} of 5`));
    expect(all('.gog-carousel__dot')).toHaveLength(5);

    // The last slide and, after it, a copy of the first.
    host.index.set(4);
    fixture.detectChanges();
    expect(live()).toEqual([2, 3, 4, 5, 1].map((n) => `${n} of 5`));
  });

  it('turns an endless row first, so that next from the last goes on forwards', () => {
    const { fixture, host, all, press } = setup();
    host.loop.set(true);
    host.index.set(4);
    fixture.detectChanges();
    const viewport = all('.gog-carousel__viewport')[0];
    // Four copies, four slides, and the fifth is in view.
    let left = 800;
    viewport.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
    all('.gog-carousel__slide').forEach((slide, i) => {
      slide.getBoundingClientRect = () => new DOMRect(i * 100 - left, 0, 100, 50);
    });
    const moves: ScrollToOptions[] = [];
    Object.defineProperty(viewport, 'scrollLeft', { get: () => left });
    viewport.scrollTo = ((options: ScrollToOptions) => {
      moves.push(options);
      left = options.left!;
    }) as typeof viewport.scrollTo;
    press('.gog-carousel__arrow--next');
    expect(moves.map((move) => move.left)).toEqual([300, 400]);
    expect(moves[0].behavior).toBe('instant');
  });

  it('marks the current dot and reads the position out', () => {
    const { host, root, all, press } = setup();
    press('.gog-carousel__dot', 2);
    expect(host.index()).toBe(2);
    expect(all('[aria-current="true"]').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Go to slide 3',
    ]);
    expect(root.querySelector('[role="status"]')?.textContent).toBe('3 of 5');
  });

  it('counts in positions, not slides, when several are in view', () => {
    const { fixture, host, root, all } = setup();
    host.perView.set(3);
    host.index.set(4);
    fixture.detectChanges();
    expect(all('.gog-carousel__dot')).toHaveLength(3);
    expect(all('.gog-carousel__dot')[2].getAttribute('aria-current')).toBe('true');

    host.indicator.set('counter');
    fixture.detectChanges();
    expect(root.querySelector('.gog-carousel__counter')?.textContent?.trim()).toBe('3 / 3');
  });

  it('shows no arrows, dots or tab stop when everything fits', () => {
    const { fixture, host, all } = setup();
    host.photos.set(PHOTOS.slice(0, 1));
    fixture.detectChanges();
    expect(all('button, [tabindex], [role="status"]')).toEqual([]);
  });

  it('takes the arrow keys, Home and End', () => {
    const { host, all, key } = setup();
    const viewport = all('.gog-carousel__viewport')[0];
    expect(viewport.getAttribute('tabindex')).toBe('0');
    expect(key(viewport, 'ArrowRight').defaultPrevented).toBe(true);
    expect(host.index()).toBe(1);
    key(viewport, 'End');
    expect(host.index()).toBe(4);
    key(viewport, 'ArrowLeft');
    expect(host.index()).toBe(3);
    key(viewport, 'Home');
    expect(host.index()).toBe(0);
    expect(key(viewport, 'a').defaultPrevented).toBe(false);
  });

  it('makes the slides buttons with clickable, one of them a tab stop, and the focus moves along', () => {
    const { fixture, host, root, all, press, key } = setup();
    document.body.append(root);
    host.clickable.set(true);
    fixture.detectChanges();
    const slides = all<HTMLButtonElement>('.gog-carousel__press');
    expect(all('.gog-carousel__viewport')[0].hasAttribute('tabindex')).toBe(false);
    expect(slides.map((slide) => slide.tabIndex)).toEqual([0, -1, -1, -1, -1]);

    press('.gog-carousel__press', 1);
    expect(host.clicked).toEqual({ item: PHOTOS[1], index: 1 });

    slides[0].focus();
    key(slides[0], 'ArrowRight');
    expect(document.activeElement).toBe(slides[1]);
    root.remove();
  });

  it('follows the reader’s own scroll when it comes to rest', async () => {
    const { host, all } = setup();
    const viewport = all('.gog-carousel__viewport')[0];
    Object.defineProperty(viewport, 'clientWidth', { value: 100 });
    Object.defineProperty(viewport, 'scrollWidth', { value: 500 });
    viewport.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
    all('.gog-carousel__slide').forEach((slide, i) => {
      slide.getBoundingClientRect = () => new DOMRect((i - 2) * 100 + 4, 0, 100, 50);
    });
    viewport.dispatchEvent(new Event('scroll'));
    viewport.dispatchEvent(new Event('scrollend'));
    await vi.waitFor(() => expect(host.index()).toBe(2));
  });

  it('follows a turn of the wheel that no scrollend comes after', () => {
    // jsdom has no `onscrollend`, and the component asks for it.
    Object.defineProperty(HTMLElement.prototype, 'onscrollend', {
      value: null,
      configurable: true,
    });
    vi.useFakeTimers();
    try {
      const { host, all } = setup();
      const viewport = all('.gog-carousel__viewport')[0];
      Object.defineProperty(viewport, 'clientWidth', { value: 100 });
      Object.defineProperty(viewport, 'scrollWidth', { value: 500 });
      viewport.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
      all('.gog-carousel__slide').forEach((slide, i) => {
        slide.getBoundingClientRect = () => new DOMRect((i - 2) * 100, 0, 100, 50);
      });
      viewport.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(1000);
      expect(host.index()).toBe(0);
      viewport.dispatchEvent(new Event('wheel'));
      viewport.dispatchEvent(new Event('scroll'));
      vi.advanceTimersByTime(1000);
      expect(host.index()).toBe(2);
    } finally {
      vi.useRealTimers();
      delete (HTMLElement.prototype as Partial<HTMLElement>).onscrollend;
    }
  });

  it('does not take a move cut short by the next one for the reader’s', () => {
    const { fixture, host, all } = setup();
    const viewport = all('.gog-carousel__viewport')[0];
    viewport.scrollTo = vi.fn();
    Object.defineProperty(viewport, 'clientWidth', { value: 100 });
    Object.defineProperty(viewport, 'scrollWidth', { value: 500 });
    viewport.getBoundingClientRect = () => new DOMRect(0, 0, 100, 50);
    all('.gog-carousel__slide').forEach((slide, i) => {
      slide.getBoundingClientRect = () => new DOMRect(i * 100, 0, 100, 50);
    });
    vi.useFakeTimers();
    try {
      host.index.set(1);
      fixture.detectChanges();
      viewport.dispatchEvent(new Event('scroll'));
      viewport.dispatchEvent(new Event('scrollend'));
      vi.advanceTimersByTime(200);
      expect(host.index()).toBe(1);
      viewport.dispatchEvent(new Event('wheel'));
      viewport.dispatchEvent(new Event('scroll'));
      viewport.dispatchEvent(new Event('scrollend'));
      vi.advanceTimersByTime(200);
      expect(host.index()).toBe(0);
    } finally {
      vi.useRealTimers();
    }
  });

  describe('autoplayInterval', () => {
    beforeEach(() => void vi.useFakeTimers());
    afterEach(() => void vi.useRealTimers());

    function moving(change: (host: Host) => void = () => undefined) {
      const all = setup();
      all.host.interval.set(1000);
      change(all.host);
      all.fixture.detectChanges();
      const wait = (ms: number) => {
        for (let passed = 0; passed < ms; passed += 100) {
          vi.advanceTimersByTime(100);
          all.fixture.detectChanges();
        }
        return all.host.index();
      };
      const region = all.root.querySelector('[role="region"]')!;
      return { ...all, wait, region };
    }

    it('moves by itself, and stops at the last slide', () => {
      const { host, root, wait, press, all } = moving((host) => host.index.set(2));
      expect(root.querySelector('[role="status"]')?.getAttribute('aria-live')).toBe('off');
      expect(wait(900)).toBe(2);
      expect(wait(200)).toBe(3);
      expect(wait(5000)).toBe(4);
      const toggle = all('.gog-carousel__toggle')[0];
      expect(toggle.getAttribute('aria-label')).toBe('Play the slides');
      expect(root.querySelector('[role="status"]')?.hasAttribute('aria-live')).toBe(false);
      press('.gog-carousel__toggle');
      expect(host.index()).toBe(0);
      expect(wait(1100)).toBe(1);
      press('.gog-carousel__toggle');
      expect(wait(3000)).toBe(1);
    });

    it('goes round with loop', () => {
      const { wait } = moving((host) => {
        host.loop.set(true);
        host.index.set(4);
      });
      expect(wait(1100)).toBe(0);
    });

    it('waits under the pointer, and behind a modal', () => {
      const { wait, region } = moving();
      region.dispatchEvent(new Event('pointerenter'));
      expect(wait(3000)).toBe(0);
      region.dispatchEvent(new Event('pointerleave'));
      const dialog = document.body.appendChild(document.createElement('dialog'));
      dialog.setAttribute('open', '');
      expect(wait(2500)).toBe(0);
      dialog.remove();
      expect(wait(700)).toBe(1);
    });

    it('is off by default, with no button', () => {
      const { wait, all } = moving((host) => host.interval.set(0));
      expect(wait(5000)).toBe(0);
      expect(all('.gog-carousel__toggle')).toEqual([]);
    });
  });

  it('draws a gogCarouselItem template, and leaves the keys in it alone', () => {
    const fixture = TestBed.createComponent(TemplateHost);
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    expect(Array.from(root.querySelectorAll('p'), (p) => p.textContent)).toEqual([
      '0: One *',
      '1: Two',
    ]);
    const event = new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true });
    root.querySelector('input')!.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('takes its words from GOG_CONFIG.labels', () => {
    TestBed.configureTestingModule({
      providers: [
        {
          provide: GOG_CONFIG,
          useValue: {
            labels: {
              previousSlide: 'Zurück',
              nextSlide: 'Weiter',
              goToSlide: (n: number) => `Zu ${n}`,
              slidePosition: (n: number, count: number) => `${n} von ${count}`,
            },
          },
        },
      ],
    });
    const { root, all } = setup();
    expect(all('button').map((el) => el.getAttribute('aria-label'))).toEqual([
      'Zurück',
      'Weiter',
      ...[1, 2, 3, 4, 5].map((n) => `Zu ${n}`),
    ]);
    expect(root.querySelector('[role="status"]')?.textContent).toBe('1 von 5');
  });
});
