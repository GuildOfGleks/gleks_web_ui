import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogColumn } from './column';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table [value]="rows" virtualize maxHeight="20rem">
      <gog-column field="name" />
    </gog-table>
  `,
})
class Host {
  readonly rows = Array.from({ length: 1000 }, (_, i) => ({ name: `row ${i}` }));
}

describe('gog-table — the first window of rows', () => {
  afterEach(() => vi.unstubAllGlobals());

  // The server does not know the window, and hydration needs the rows it sent.
  it('is the same in a window of any height', () => {
    const counts = [300, 2000].map((height) => {
      vi.stubGlobal('innerHeight', height);
      const fixture = TestBed.createComponent(Host);
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).querySelectorAll('.gog-table__row').length;
    });
    expect(counts[0]).toBeGreaterThan(0);
    expect(counts[0]).toBeLessThan(100);
    expect(counts[1]).toBe(counts[0]);
  });
});
