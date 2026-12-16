import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GogScrollComponent } from './scroll.component';

type GogScrollAxis = ReturnType<GogScrollComponent['axis']>;

@Component({
  imports: [GogScrollComponent],
  template: `
    <gog-scroll [axis]="axis()">
      <div id="first"></div>
      @if (second()) {
        <div id="second"></div>
      }
    </gog-scroll>
  `,
})
class Host {
  readonly axis = signal<GogScrollAxis>('horizontal');
  readonly second = signal(false);
}

/** Growing sideways does not resize the content's own box, so the children have to be watched. */
describe('gog-scroll — content that grows sideways', () => {
  const observed = new Set<Element>();
  const ids = () =>
    [...observed]
      .map((el) => el.id)
      .filter(Boolean)
      .sort();

  beforeEach(() => {
    observed.clear();
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe = (el: Element) => observed.add(el);
        unobserve = (el: Element) => observed.delete(el);
        disconnect = () => observed.clear();
      },
    );
  });
  afterEach(() => vi.unstubAllGlobals());

  const create = async (axis: GogScrollAxis) => {
    const fixture = TestBed.createComponent(Host);
    fixture.componentInstance.axis.set(axis);
    await fixture.whenStable();
    return fixture;
  };

  it('watches the projected elements, and those that come and go', async () => {
    const fixture = await create('horizontal');
    expect(ids()).toEqual(['first']);

    fixture.componentInstance.second.set(true);
    await fixture.whenStable();
    await Promise.resolve();
    expect(ids()).toEqual(['first', 'second']);

    fixture.componentInstance.second.set(false);
    await fixture.whenStable();
    await Promise.resolve();
    expect(ids()).toEqual(['first']);
  });

  it('does not when only height can scroll, until the axis changes', async () => {
    const fixture = await create('vertical');
    expect(ids()).toEqual([]);

    fixture.componentInstance.axis.set('both');
    await fixture.whenStable();
    expect(ids()).toEqual(['first']);
  });
});
