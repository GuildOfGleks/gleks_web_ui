import { Component, signal, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import {
  GogAutocompleteComponent,
  GogButtonToggleGroupComponent,
  GogMultiselectComponent,
  GogPicklistComponent,
  GogRadioGroupComponent,
  GogSelectComponent,
} from '@guildofgleks/ui';

@Component({
  imports: [GogSelectComponent],
  template: `<gog-select ariaLabel="City" [options]="cities" [filter]="true" [(value)]="city" />`,
})
class SelectHost {
  readonly cities = ['Kyiv', 'Lviv'];
  readonly city = signal<string | null>('Lviv');
}

@Component({
  imports: [GogSelectComponent],
  template: `<gog-select
    ariaLabel="Size"
    [options]="sizes"
    [optionLabel]="label"
    [(value)]="size"
  />`,
})
class NumberHost {
  readonly sizes = [0, 25];
  readonly size = signal<number | null>(0);
  readonly label = (size: number) => `${size} rows`;
}

@Component({
  imports: [GogMultiselectComponent],
  template: `<gog-multiselect ariaLabel="Cities" [options]="cities" [(value)]="chosen" />`,
})
class MultiselectHost {
  readonly cities = ['Kyiv', 'Lviv'];
  readonly chosen = signal<string[]>(['Lviv']);
}

@Component({
  imports: [GogAutocompleteComponent],
  template: `<gog-autocomplete
    ariaLabel="City"
    [options]="found()"
    [optionValue]="null"
    [filterLocal]="false"
    [(value)]="city"
  />`,
})
class AutocompleteHost {
  readonly found = signal<string[]>([]);
  readonly city = signal<string | null>('Lviv');
}

@Component({
  selector: 'gog-test-plain-picklist',
  imports: [GogPicklistComponent],
  template: `<gog-picklist ariaLabel="Cities" [options]="cities" [(value)]="chosen" />`,
})
class PicklistHost {
  readonly cities = ['Kyiv', 'Lviv'];
  readonly chosen = signal<string[]>(['Lviv']);
}

@Component({
  imports: [GogButtonToggleGroupComponent],
  template: `<gog-button-toggle-group ariaLabel="View" [options]="views" [(value)]="view" />`,
})
class ToggleHost {
  readonly views = ['Day', 'Week'];
  readonly view = signal<string | null>('Day');
}

@Component({
  imports: [GogRadioGroupComponent],
  template: `<gog-radio-group ariaLabel="Rows" [options]="sizes" [(value)]="size" />`,
})
class RadioHost {
  readonly sizes = [10, 25];
  readonly size = signal<string | number | null>(10);
}

describe('options that are plain strings or numbers', () => {
  async function mount<T>(type: Type<T>) {
    const fixture = TestBed.createComponent(type);
    document.body.appendChild(fixture.nativeElement);
    await fixture.whenStable();
    const host = fixture.nativeElement as HTMLElement;
    const texts = (selector: string) =>
      [...document.querySelectorAll(selector)].map((el) => el.textContent?.trim());
    const click = async (el: Element | null | undefined) => {
      (el as HTMLElement).click();
      await fixture.whenStable();
    };
    return { fixture, page: fixture.componentInstance, host, texts, click };
  }

  it('gog-select shows them and gives the string back', async () => {
    const { page, host, texts, click } = await mount(SelectHost);
    expect(host.querySelector('.gog-select__value')?.textContent?.trim()).toBe('Lviv');
    await click(host.querySelector('.gog-select__control'));
    expect(texts('.gog-select__option-label')).toEqual(['Kyiv', 'Lviv']);
    await click(document.querySelector('.gog-select__option'));
    expect(page.city()).toBe('Kyiv');
  });

  it('a function still names them, and 0 is an option like any other', async () => {
    const { host } = await mount(NumberHost);
    expect(host.querySelector('.gog-select__value')?.textContent?.trim()).toBe('0 rows');
  });

  it('gog-multiselect', async () => {
    const { page, host, click } = await mount(MultiselectHost);
    expect(host.textContent).toContain('Lviv');
    await click(host.querySelector('[role="combobox"]'));
    await click(document.querySelector('.gog-ms__option'));
    expect([...page.chosen()].sort()).toEqual(['Kyiv', 'Lviv']);
  });

  it('gog-autocomplete names a value its list does not hold yet', async () => {
    const { host } = await mount(AutocompleteHost);
    expect(host.querySelector('input')?.value).toBe('Lviv');
  });

  it('gog-picklist', async () => {
    const { texts } = await mount(PicklistHost);
    expect(texts('[role="option"]')).toEqual(['Kyiv', 'Lviv']);
  });

  it('gog-button-toggle-group', async () => {
    const { page, host, click } = await mount(ToggleHost);
    const buttons = host.querySelectorAll('button');
    expect([...buttons].map((b) => b.textContent?.trim())).toEqual(['Day', 'Week']);
    await click(buttons[1]);
    expect(page.view()).toBe('Week');
  });

  it('gog-radio-group, with a number for its value', async () => {
    const { page, host, click } = await mount(RadioHost);
    const radios = host.querySelectorAll('input');
    expect(radios[0].checked).toBe(true);
    await click(radios[1]);
    expect(page.size()).toBe(25);
    expect(host.textContent).toContain('25');
  });
});
