import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { GogPicklistComponent, GogPicklistOptionDirective } from './picklist.component';

const USERS = [
  { id: 1, name: 'Ann' },
  { id: 2, name: 'Ben' },
  { id: 3, name: 'Cid' },
  { id: 4, name: 'Dan', disabled: true },
  { id: 5, name: 'Eve' },
];

@Component({
  imports: [GogPicklistComponent, GogPicklistOptionDirective, ReactiveFormsModule],
  template: `<gog-picklist
    label="Team"
    errorMessage="Choose someone"
    errorDisplay="auto"
    [options]="users"
    [optionValue]="null"
    [formControl]="control"
  >
    <ng-template gogPicklistOption [gogPicklistOptionTypeOf]="users" let-user let-marked="marked"
      >{{ user.id }}:{{ user.name }}{{ marked ? '!' : '' }}</ng-template
    >
  </gog-picklist>`,
})
class FormHost {
  readonly users = USERS;
  readonly control = new FormControl<typeof USERS>([], {
    nonNullable: true,
    validators: Validators.required,
  });
}

describe('GogPicklistComponent', () => {
  let fixture: ComponentFixture<GogPicklistComponent<(typeof USERS)[number], number>>;
  let picklist: GogPicklistComponent<(typeof USERS)[number], number>;

  const root = () => fixture.nativeElement as HTMLElement;
  const list = (side: 0 | 1) => root().querySelectorAll<HTMLElement>('[role=listbox]')[side];
  const options = (side: 0 | 1) =>
    Array.from(list(side).querySelectorAll<HTMLElement>('[role=option]'));
  const names = (side: 0 | 1) => options(side).map((option) => option.textContent!.trim());
  const marked = (side: 0 | 1) =>
    options(side)
      .filter((option) => option.getAttribute('aria-selected') === 'true')
      .map((option) => option.textContent!.trim());
  const active = (side: 0 | 1) =>
    root()
      .querySelector(`#${list(side).getAttribute('aria-activedescendant')}`)
      ?.textContent!.trim();
  const button = (name: string) =>
    root().querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  const status = () => root().querySelector('[role=status]')!.textContent;

  async function create(inputs: Record<string, unknown> = {}) {
    fixture = TestBed.createComponent(GogPicklistComponent<(typeof USERS)[number], number>);
    picklist = fixture.componentInstance;
    document.body.append(root());
    for (const [name, value] of Object.entries({ options: USERS, ...inputs }))
      fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }
  afterEach(() => fixture?.nativeElement.remove());

  it('knows a copy of an option by dataKey, and keeps the copy', async () => {
    const copies = [
      { id: 3, name: 'Cid', note: 'mine' },
      { id: 1, name: 'Ann', note: 'mine' },
    ];
    await create({ optionValue: null, dataKey: 'id', reorder: true, value: copies });
    expect(names(0)).toEqual(['Ben', 'Dan', 'Eve']);
    expect(names(1)).toEqual(['Cid', 'Ann']);

    options(1)[1].click();
    await fixture.whenStable();
    button('Move up').click();
    await fixture.whenStable();
    expect(picklist.value()).toEqual([copies[1], copies[0]]);

    options(1)[0].dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    await fixture.whenStable();
    expect(names(1)).toEqual(['Cid']);
  });

  async function click(side: 0 | 1, name: string, init: MouseEventInit = {}, type = 'click') {
    options(side)
      .find((option) => option.textContent!.trim() === name)!
      .dispatchEvent(new MouseEvent(type, { bubbles: true, ...init }));
    await fixture.whenStable();
  }
  async function press(side: 0 | 1, key: string, init: KeyboardEventInit = {}) {
    list(side).dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true, ...init }),
    );
    await fixture.whenStable();
  }
  async function pressButton(name: string) {
    button(name).focus();
    button(name).click();
    await fixture.whenStable();
  }

  it('draws what is chosen in the order of the value, and the rest in the order of the options', async () => {
    await create({ value: [5, 1] });
    expect(names(0)).toEqual(['Ben', 'Cid', 'Dan']);
    expect(names(1)).toEqual(['Eve', 'Ann']);
  });

  it('marks one row, then more with Ctrl and Shift, and moves them', async () => {
    await create();
    expect(button('Add marked').disabled).toBe(true);
    await click(0, 'Ben');
    await click(0, 'Ann');
    expect(marked(0)).toEqual(['Ann']);
    await click(0, 'Cid', { ctrlKey: true });
    expect(marked(0)).toEqual(['Ann', 'Cid']);
    await click(0, 'Ann');
    await click(0, 'Eve', { shiftKey: true });
    expect(marked(0)).toEqual(['Ann', 'Ben', 'Cid', 'Eve']);
    await click(0, 'Ben', { shiftKey: true });
    expect(marked(0)).toEqual(['Ann', 'Ben']);
    await pressButton('Add marked');
    expect(picklist.value()).toEqual([1, 2]);
    expect(marked(1)).toEqual(['Ann', 'Ben']);
    expect(status()).toBe('2 moved to: Selected');
    await pressButton('Remove marked');
    expect(picklist.value()).toEqual([]);
    expect(names(0)).toEqual(['Ann', 'Ben', 'Cid', 'Dan', 'Eve']);
  });

  it('adds to what is marked on a tap', async () => {
    await create();
    const down = new MouseEvent('pointerdown', { bubbles: true });
    Object.assign(down, { pointerType: 'touch' });
    list(0).dispatchEvent(down);
    await click(0, 'Ann');
    await click(0, 'Cid');
    expect(marked(0)).toEqual(['Ann', 'Cid']);
    await click(0, 'Ann');
    expect(marked(0)).toEqual(['Cid']);
  });

  it('leaves a disabled option where it is', async () => {
    await create();
    await click(0, 'Dan');
    await click(0, 'Dan', {}, 'dblclick');
    expect(marked(0)).toEqual([]);
    await pressButton('Add all');
    expect(picklist.value()).toEqual([1, 2, 3, 5]);
    await create({ value: [4, 1] });
    await pressButton('Remove all');
    expect(picklist.value()).toEqual([4]);
  });

  it('moves one row on a double click', async () => {
    await create({ value: [2] });
    await click(0, 'Cid', {}, 'dblclick');
    expect(picklist.value()).toEqual([2, 3]);
    await click(1, 'Ben', {}, 'dblclick');
    expect(picklist.value()).toEqual([3]);
  });

  it('is worked from the keyboard, keeping the focus in the list', async () => {
    await create();
    list(0).focus();
    await fixture.whenStable();
    expect(active(0)).toBe('Ann');
    await press(0, 'ArrowDown');
    await press(0, 'ArrowDown', { shiftKey: true });
    expect(marked(0)).toEqual(['Ben', 'Cid']);
    await press(0, 'ArrowDown', { ctrlKey: true });
    expect(active(0)).toBe('Eve');
    expect(marked(0)).toEqual(['Ben', 'Cid']);
    await press(0, ' ');
    expect(marked(0)).toEqual(['Ben', 'Cid', 'Eve']);
    await press(0, ' ');
    await press(0, 'Enter');
    expect(picklist.value()).toEqual([2, 3]);
    expect(document.activeElement).toBe(list(0));
    expect(active(0)).toBe('Eve');
    await press(0, 'Enter');
    expect(picklist.value()).toEqual([2, 3, 5]);
    expect(status()).toBe('Eve moved to: Selected');
    await press(1, '\u0444', { ctrlKey: true, code: 'KeyA' });
    expect(marked(1)).toEqual(['Ben', 'Cid', 'Eve']);
  });

  it('gives the focus to the list when its button has no more to do', async () => {
    await create();
    await click(0, 'Ann');
    await pressButton('Add marked');
    expect(document.activeElement).toBe(list(0));
    expect(active(0)).toBe('Ben');
  });

  it('searches each list, and moves only what is found', async () => {
    await create({ filter: true, value: [5] });
    await click(0, 'Ann');
    const search = root().querySelector<HTMLInputElement>('input')!;
    expect(search.getAttribute('aria-label')).toBe('Search: Available');
    search.value = 'b';
    search.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(names(0)).toEqual(['Ben']);
    expect(names(1)).toEqual(['Eve']);
    expect(button('Add marked').disabled).toBe(true);
    await pressButton('Add all');
    expect(picklist.value()).toEqual([5, 2]);
    expect(root().querySelector('.gog-picklist__empty')!.textContent).toBe('No matches');
  });

  it('puts the right list in order, and keeps a value it has no option for', async () => {
    await create({ reorder: true, value: [1, 99, 2, 3, 5] });
    expect(button('Move up').disabled).toBe(true);
    await click(1, 'Cid');
    await click(1, 'Eve', { ctrlKey: true });
    expect(button('Move down').disabled).toBe(true);
    await pressButton('Move up');
    expect(names(1)).toEqual(['Ann', 'Cid', 'Eve', 'Ben']);
    expect(picklist.value()).toEqual([1, 99, 3, 5, 2]);
    expect(status()).toBe('Cid, 2 of 4');
    // At once again: a button's debounce would have dropped it.
    await pressButton('Move up');
    expect(names(1)).toEqual(['Cid', 'Eve', 'Ann', 'Ben']);
    await press(1, 'ArrowDown', { altKey: true });
    expect(names(1)).toEqual(['Ann', 'Cid', 'Eve', 'Ben']);
    await press(1, 'ArrowUp', { altKey: true });
    expect(names(1)).toEqual(['Cid', 'Eve', 'Ann', 'Ben']);
  });

  it('takes its words from GOG_CONFIG', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideGogConfig({
          labels: {
            picklistTarget: 'Chosen',
            picklistAddAll: 'Everyone',
            picklistMoved: (items, to) => `${items.join('+')} > ${to}`,
          },
        }),
      ],
    });
    await create();
    await pressButton('Everyone');
    expect(status()).toBe('Ann+Ben+Cid+Eve > Chosen');
  });

  it('is a form control, of whole objects too, with a template for the row', async () => {
    const host = TestBed.createComponent(FormHost);
    const { control } = host.componentInstance;
    await host.whenStable();
    const element = host.nativeElement as HTMLElement;
    const first = element.querySelector<HTMLElement>('[role=option]')!;
    expect(first.textContent!.trim()).toBe('1:Ann');
    expect(element.querySelector('.gog-picklist__error')).toBeNull();
    element
      .querySelector('[role=listbox]')!
      .dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    host.changeDetectorRef.markForCheck();
    await host.whenStable();
    expect(element.querySelector('.gog-picklist__error')!.textContent).toBe('Choose someone');
    first.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }));
    expect(control.value).toEqual([USERS[0]]);
    expect(control.value[0]).toBe(USERS[0]);
    expect(control.valid).toBe(true);
    control.disable();
    await host.whenStable();
    expect(element.querySelector('[role=listbox]')!.getAttribute('tabindex')).toBe('-1');
    expect(element.querySelectorAll('button:not(:disabled)').length).toBe(0);
  });
});
