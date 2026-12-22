import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { GogDropdownValueDirective } from '@guildofgleks/ui/dropdown';

import { GogSelectComponent } from './select.component';

@Component({
  imports: [GogSelectComponent, GogDropdownValueDirective],
  template: `
    <gog-select [options]="units" placeholder="Pick one" [filter]="filter()" [(value)]="unit">
      <ng-template gogDropdownValue [gogDropdownValueTypeOf]="units" let-unit let-label="label">
        <code>{{ unit.code }}</code> {{ label }}
      </ng-template>
    </gog-select>
  `,
})
class Host {
  readonly units = [
    { id: 1, code: 'A1', name: 'Boiler room' },
    { id: 2, code: 'B2', name: 'Turbine hall' },
  ];
  readonly filter = signal(false);
  readonly unit = signal<string | number | null>(null);
}

describe('GogSelectComponent, what it shows and what code can ask of it', () => {
  async function mount() {
    const fixture = TestBed.createComponent(Host);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const select = fixture.debugElement.query(By.directive(GogSelectComponent))
      .componentInstance as GogSelectComponent;
    return { fixture, host, select };
  }

  it('draws the chosen option with gogDropdownValue, and the placeholder without it', async () => {
    const { fixture, host } = await mount();
    const value = host.querySelector('.gog-select__value')!;
    expect(value.textContent?.trim()).toBe('Pick one');
    expect(value.querySelector('code')).toBeNull();

    fixture.componentInstance.unit.set(2);
    await fixture.whenStable();
    expect(value.querySelector('code')?.textContent).toBe('B2');
    expect(value.textContent?.replace(/\s+/g, ' ').trim()).toBe('B2 Turbine hall');
    host.remove();
  });

  it('takes focus and opens and closes its panel from code', async () => {
    const { fixture, host, select } = await mount();
    const trigger = host.querySelector<HTMLElement>('.gog-select__control')!;
    select.focus();
    expect(document.activeElement).toBe(trigger);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    select.openPanel();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    select.closePanel();
    await fixture.whenStable();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    host.remove();
  });

  it('counts what a search leaves, and takes the search back', async () => {
    const { fixture, host, select } = await mount();
    fixture.componentInstance.filter.set(true);
    await fixture.whenStable();
    select.openPanel();
    await fixture.whenStable();
    const box = host.querySelector<HTMLInputElement>('.gog-select__filter-input')!;
    box.value = 'turb';
    box.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(select.visibleOptions().length).toBe(1);
    select.resetFilter();
    await fixture.whenStable();
    expect(select.visibleOptions().length).toBe(2);
    expect(box.value).toBe('');
    host.remove();
  });
});
