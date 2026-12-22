import { Component, type ElementRef, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { gogLabelSummary } from './label-summary';

@Component({ template: `<div #field>{{ summary().text }}</div>` })
class Host {
  readonly labels = signal<string[]>([]);
  private readonly field = viewChild<ElementRef<HTMLElement>>('field');
  readonly summary = gogLabelSummary(this.labels, this.field);
}

describe('gogLabelSummary', () => {
  let observing = 0;

  beforeEach(() => {
    observing = 0;
    vi.stubGlobal(
      'ResizeObserver',
      class {
        observe() {
          observing += 1;
        }
        disconnect() {
          observing -= 1;
        }
      },
    );
  });

  afterEach(() => vi.unstubAllGlobals());

  it('observes the field only while there is something to fit', async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(observing).toBe(0);

    fixture.componentInstance.labels.set(['Kyiv']);
    await fixture.whenStable();
    expect(observing).toBe(1);

    fixture.componentInstance.labels.set(['Kyiv', 'Lviv']);
    await fixture.whenStable();
    expect(observing).toBe(1);
    expect(fixture.nativeElement.textContent).toBe('Kyiv, Lviv');

    fixture.componentInstance.labels.set([]);
    await fixture.whenStable();
    expect(observing).toBe(0);

    fixture.componentInstance.labels.set(['Odesa']);
    await fixture.whenStable();
    fixture.destroy();
    expect(observing).toBe(0);
  });
});
