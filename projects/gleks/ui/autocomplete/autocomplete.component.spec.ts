import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

import { GogAutocompleteComponent, GogAutocompleteFooterDirective } from './autocomplete.component';
import { GogMultiselectComponent } from '@guildofgleks/ui/multiselect';
import { GogSelectComponent } from '@guildofgleks/ui/select';
import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import type { GogDropdownOption } from '@guildofgleks/ui/shared/dropdown';

const OPTIONS: GogDropdownOption[] = [
  { id: 1, name: 'Angular' },
  { id: 2, name: 'Animation' },
  { id: 3, name: 'Beta', disabled: true },
  { id: 4, name: 'Gamma' },
];

type DefaultAutocomplete = GogAutocompleteComponent<GogDropdownOption, string | number | null>;

describe('GogAutocompleteComponent', () => {
  let fixture: ComponentFixture<DefaultAutocomplete>;
  let component: DefaultAutocomplete;

  function host(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }

  function field(): HTMLInputElement {
    return host().querySelector('input')!;
  }

  function options(): HTMLElement[] {
    return Array.from(host().querySelectorAll('[role="option"]'));
  }

  function type(text: string): void {
    field().value = text;
    field().dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function keydown(key: string): void {
    field().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogAutocompleteComponent],
    }).compileComponents();

    fixture = TestBed.createComponent<DefaultAutocomplete>(GogAutocompleteComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('options', OPTIONS);
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should render a combobox input, not a button trigger', () => {
    // The whole reason this is a separate control from gog-select.
    expect(field().getAttribute('role')).toBe('combobox');
    expect(field().getAttribute('aria-autocomplete')).toBe('list');
    expect(field().getAttribute('aria-expanded')).toBe('false');
  });

  it('should stay closed until minLength characters are typed', () => {
    expect(options().length).toBe(0);

    type('');
    expect(component.isOpen()).toBe(false);

    type('a');
    expect(component.isOpen()).toBe(true);
  });

  it('should honour a larger minLength', () => {
    fixture.componentRef.setInput('minLength', 3);
    fixture.detectChanges();

    type('an');
    expect(component.isOpen()).toBe(false);

    type('ang');
    expect(component.isOpen()).toBe(true);
  });

  describe('openOnFocus', () => {
    it('should open with the full list on focus by default, ignoring minLength', () => {
      fixture.componentRef.setInput('minLength', 3);
      fixture.detectChanges();

      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();

      expect(component.isOpen()).toBe(true);
      expect(options().length).toBe(OPTIONS.length);
    });

    it('should do nothing on focus when switched off', () => {
      fixture.componentRef.setInput('openOnFocus', false);
      fixture.detectChanges();

      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();

      expect(component.isOpen()).toBe(false);
    });

    it('should show every option on focus even when the field already displays a selection', () => {
      type('a');
      keydown('ArrowDown');
      keydown('Enter');
      expect(field().value).toBe('Angular');

      field().dispatchEvent(new Event('blur'));
      fixture.detectChanges();
      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();

      // Without the browsingAll bypass this would filter down to just the one option whose
      // label matches the text already sitting in the field.
      expect(options().length).toBe(OPTIONS.length);
    });

    it('should resume normal filtering as soon as the user types', () => {
      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      expect(options().length).toBe(OPTIONS.length);

      type('an');
      expect(options().map((option) => option.textContent?.trim())).toEqual([
        'Angular',
        'Animation',
      ]);
    });
  });

  it('has none of the panel search box inputs, which select and multiselect keep', () => {
    // Inherited from GogDropdownBase until 21.16.0, where they did nothing on this component;
    // they now live on GogFilterableDropdownBase, which only the two button-triggered ones extend.
    const panelFilter = ['filter', 'filterPlaceholder', 'filterPosition', 'filterEmptyMessage'];
    const inputsOf = (type: unknown) =>
      Object.keys((type as { ɵcmp: { inputs: Record<string, unknown> } }).ɵcmp.inputs);

    for (const name of panelFilter) {
      expect(inputsOf(GogAutocompleteComponent)).not.toContain(name);
      expect(inputsOf(GogSelectComponent)).toContain(name);
      expect(inputsOf(GogMultiselectComponent)).toContain(name);
    }
    expect(inputsOf(GogAutocompleteComponent)).toContain('filterMatch');
  });

  it('should filter locally, case-insensitively', () => {
    type('an');
    expect(options().map((option) => option.textContent?.trim())).toEqual(['Angular', 'Animation']);
  });

  it('should not filter locally when filterLocal is off', () => {
    // A server-backed source already returns a filtered list; filtering it again here is the
    // classic double-filtering bug.
    fixture.componentRef.setInput('filterLocal', false);
    fixture.detectChanges();

    type('nothing like it');
    expect(options().length).toBe(OPTIONS.length);
  });

  it('should show the empty message when nothing matches', () => {
    fixture.componentRef.setInput('emptyMessage', 'Empty');
    fixture.detectChanges();

    type('zzz');
    expect(options().length).toBe(0);
    expect(host().querySelector('.gog-autocomplete__empty')?.textContent?.trim()).toBe('Empty');
  });

  describe('keyboard', () => {
    it('should open on ArrowDown without highlighting anything yet', () => {
      keydown('ArrowDown');

      expect(component.isOpen()).toBe(true);
      expect(field().getAttribute('aria-activedescendant')).toBeNull();
    });

    it('should highlight with the arrows and point aria-activedescendant at it', () => {
      type('a');
      keydown('ArrowDown');

      const active = host().querySelector('.gog-autocomplete__option--active');
      expect(active).toBeTruthy();
      expect(field().getAttribute('aria-activedescendant')).toBe(active?.id);
    });

    it('should keep DOM focus in the input while navigating', () => {
      field().focus();
      type('a');
      keydown('ArrowDown');

      // A combobox must not move focus onto the option — that is what separates it from the
      // listbox pattern gog-select uses.
      expect(document.activeElement).toBe(field());
    });

    it('should wrap around the highlight', () => {
      // 'an' rather than 'a': the match is a substring, and every option here happens to
      // contain an 'a' somewhere.
      type('an');
      keydown('ArrowUp');

      const active = host().querySelector('.gog-autocomplete__option--active');
      expect(active?.textContent?.trim()).toBe('Animation');
    });

    it('should do nothing on Enter when nothing is highlighted', () => {
      type('a');
      keydown('Enter');

      expect(component.value()).toBeNull();
      expect(component.isOpen()).toBe(true);
    });

    it('should commit the highlighted option on Enter', () => {
      type('a');
      keydown('ArrowDown');
      keydown('Enter');

      expect(component.value()).toBe(1);
      expect(field().value).toBe('Angular');
      expect(component.isOpen()).toBe(false);
    });

    it('should close and restore the selected text on Escape', () => {
      type('a');
      keydown('ArrowDown');
      keydown('Enter');

      type('rewrote');
      keydown('Escape');

      expect(component.isOpen()).toBe(false);
      expect(field().value).toBe('Angular');
    });

    it('should leave Home/End to the caret while closed', () => {
      const event = new KeyboardEvent('keydown', { key: 'Home', bubbles: true, cancelable: true });
      field().dispatchEvent(event);
      fixture.detectChanges();

      expect(event.defaultPrevented).toBe(false);
    });
  });

  it('should commit on click', () => {
    type('a');
    options()[1].click();
    fixture.detectChanges();

    expect(component.value()).toBe(2);
    expect(field().value).toBe('Animation');
  });

  it('should prevent mousedown on an option so the input keeps focus', () => {
    type('a');
    const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
    options()[0].dispatchEvent(event);

    // Without this the input blurs first, forceSelection wipes the text, and the click lands
    // on a list that has already closed.
    expect(event.defaultPrevented).toBe(true);
  });

  it('should ignore a disabled option', () => {
    type('b');
    options()[0].click();
    fixture.detectChanges();

    expect(component.value()).toBeNull();
  });

  it('should keep the selection while it is being edited, so Escape can undo the edit', () => {
    type('an');
    keydown('ArrowDown');
    keydown('Enter');
    expect(component.value()).toBe(1);

    type('Angula');
    // Dropping it per keystroke would mean someone who types one character to refine their
    // search and then changes their mind has silently lost what they had picked.
    expect(component.value()).toBe(1);
  });

  it('should drop the value as soon as the text diverges when forceSelection is off', () => {
    fixture.componentRef.setInput('forceSelection', false);
    fixture.detectChanges();

    type('an');
    keydown('ArrowDown');
    keydown('Enter');
    expect(component.value()).toBe(1);

    type('Angula');
    // Here the text is the answer, so leaving the id behind would let a form submit a
    // selection the field no longer shows.
    expect(component.value()).toBeNull();
  });

  describe('forceSelection', () => {
    it('should discard unmatched free text on blur by default', () => {
      type('nonexistent');
      field().dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(field().value).toBe('');
      expect(component.value()).toBeNull();
    });

    it('should restore the selected label on blur', () => {
      type('a');
      keydown('ArrowDown');
      keydown('Enter');

      type('junk');
      field().dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(field().value).toBe('Angular');
    });

    /*
     * Escape used to restore the selected label whatever the mode, so a create-as-you-type field
     * lost the half-written word the moment its author pressed the key that closes the panel.
     * Blur had the guard from the start; the same rule simply had not been written twice.
     */
    it('should keep free text on Escape when switched off', () => {
      fixture.componentRef.setInput('forceSelection', false);
      fixture.detectChanges();

      type('my own value');
      keydown('Escape');

      expect(component.isOpen()).toBe(false);
      expect(field().value).toBe('my own value');
    });

    it('should keep free text when switched off', () => {
      fixture.componentRef.setInput('forceSelection', false);
      fixture.detectChanges();

      type('my own value');
      field().dispatchEvent(new Event('blur'));
      fixture.detectChanges();

      expect(field().value).toBe('my own value');
    });
  });

  describe('erasing the field', () => {
    /*
     * The field could not be cleared at all while it held a selection: nine backspaces on
     * "Amsterdam" left "Amsterdam". Deleting the last character takes the text under `minLength`,
     * which closes the panel — and the effect that keeps the field showing the selection used
     * `!isOpen()` to mean "the user is not mid-edit", so it fired and wrote the label straight
     * back. Reproduced in the showcase with real keystrokes before this was changed.
     */
    it('should let the text be erased while a selection is held', () => {
      type('a');
      keydown('ArrowDown');
      keydown('Enter');
      expect(field().value).toBe('Angular');

      type('Angula');
      type('');

      expect(field().value).toBe('');
      // The value survives the edit — that is what `forceSelection` means, and blur restores it.
      expect(component.value()).not.toBeNull();
    });

    /*
     * The other half: the effect still exists to sync a value the *component* did not set —
     * a form writing one in, or the options arriving after the value did. Its trigger is
     * `selectedLabel()` changing, which is what this asserts; if it had been made to depend on
     * the edit flag instead, this would keep passing while the erase test above broke again.
     */
    it('should still show a value written from outside', async () => {
      fixture.componentRef.setInput('value', 2);
      await fixture.whenStable();
      fixture.detectChanges();

      expect(field().value).toBe('Animation');
    });
  });

  /*
   * The spinner in the actions slot is `aria-hidden`, so a field fetching its suggestions looked
   * idle — and unlike a button the user pressed, this wait is not something they started, so
   * there is nothing else to infer it from. The rule is in `api-design.instructions.md`;
   * `gog-autocomplete` was one of its two known violations until 21.6.0.
   */
  it('should mark itself busy while loading', async () => {
    const element = fixture.nativeElement as HTMLElement;
    expect(element.hasAttribute('aria-busy')).toBe(false);

    fixture.componentRef.setInput('loading', true);
    await fixture.whenStable();
    expect(element.getAttribute('aria-busy')).toBe('true');

    fixture.componentRef.setInput('loading', false);
    await fixture.whenStable();
    expect(element.hasAttribute('aria-busy')).toBe(false);
  });

  describe('gogSearch', () => {
    // Only `setTimeout`/`clearTimeout` are faked, and only here. Faking the whole clock breaks
    // Angular's own scheduler — the fixture's `ApplicationRef` is then torn down before the
    // next spec runs, which surfaces as NG0406 on every test in the file rather than here.
    beforeEach(() => {
      vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    });

    afterEach(() => {
      vi.useRealTimers();
    });

    it('should debounce and emit the query once', () => {
      const seen: string[] = [];
      component.gogSearch.subscribe((query) => seen.push(query));

      type('a');
      type('an');
      type('ang');
      expect(seen).toEqual([]);

      vi.advanceTimersByTime(300);
      expect(seen).toEqual(['ang']);
    });

    it('should emit on every keystroke when the debounce is 0', () => {
      fixture.componentRef.setInput('searchDebounce', 0);
      fixture.detectChanges();

      const seen: string[] = [];
      component.gogSearch.subscribe((query) => seen.push(query));

      type('a');
      type('an');
      expect(seen).toEqual(['a', 'an']);
    });

    it('should not fire a pending search after a selection', () => {
      const seen: string[] = [];
      component.gogSearch.subscribe((query) => seen.push(query));

      type('a');
      keydown('ArrowDown');
      keydown('Enter');
      vi.advanceTimersByTime(1000);

      expect(seen).toEqual([]);
    });
  });

  /*
   * Windowing — see `docs/virtualization.md` iteration 3.
   *
   * The shared half is covered by `gog-select`'s suite. What is specific here is the combobox
   * pattern: focus never leaves the input, so the rows are pointed at with
   * `aria-activedescendant` rather than focused — which means the option **id** has to be the
   * index in the whole list, not in the rendered slice, or the highlight points at the wrong row
   * the moment the window moves off the top.
   */
  describe('virtualize', () => {
    const manyOptions = Array.from({ length: 1000 }, (_, i) => ({ id: i, name: `Option ${i}` }));

    async function openWindowed(virtualize = true): Promise<void> {
      fixture.componentRef.setInput('options', manyOptions);
      fixture.componentRef.setInput('virtualize', virtualize);
      fixture.detectChanges();
      await fixture.whenStable();

      field().dispatchEvent(new Event('focus'));
      fixture.detectChanges();
      await fixture.whenStable();
    }

    it('renders a window and announces the whole list', async () => {
      await openWindowed();

      const rendered = options();
      expect(rendered.length).toBeLessThan(20);
      expect(rendered[0].getAttribute('aria-setsize')).toBe('1000');
      expect(rendered[0].getAttribute('aria-posinset')).toBe('1');
    });

    it('is off by default', async () => {
      await openWindowed(false);

      expect(options().length).toBe(1000);
      expect(options()[0].getAttribute('aria-setsize')).toBeNull();
    });

    /*
     * `aria-activedescendant` names an id, and the id is derived from the index. Rendered-slice
     * indices would restart at zero on every scroll, so the input would point at option 0's id
     * while the highlight painted some row in the middle of the list — the two agreeing only
     * while the window happens to be at the top.
     */
    it('keeps the option id keyed to the whole list, not the window', async () => {
      await openWindowed();

      keydown('End');
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = options();
      const last = rendered.at(-1)!;
      expect(last.textContent).toContain('Option 999');
      expect(last.id).toContain('-option-999');
      expect(field().getAttribute('aria-activedescendant')).toBe(last.id);
      expect(last.classList.contains('gog-autocomplete__option--active')).toBe(true);
    });

    /*
     * Windowed, `scrollIntoView` has nothing to scroll to: the row the arrow key moved to was
     * not rendered when the key was pressed. The arithmetic knows where it would be.
     */
    it('reaches an option that has not been rendered', async () => {
      await openWindowed();

      keydown('ArrowUp');
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = options();
      expect(rendered.at(-1)?.textContent).toContain('Option 999');
      expect(rendered[0].textContent).not.toContain('Option 0');
    });
  });

  describe('gogLoadMore', () => {
    /** jsdom never lays elements out, so scroll/client metrics are stubbed as needed. */
    function mockMetrics(
      el: HTMLElement,
      metrics: Partial<{ scrollHeight: number; clientHeight: number }>,
    ): void {
      for (const [key, value] of Object.entries(metrics)) {
        Object.defineProperty(el, key, { value, configurable: true });
      }
    }

    async function settleMeasure(): Promise<void> {
      await fixture.whenStable();
      await new Promise((resolve) => requestAnimationFrame(resolve));
      await new Promise((resolve) => requestAnimationFrame(resolve));
    }

    it('should fire once the panel is scrolled to the end of the option list', async () => {
      type('a');
      const viewport = host().querySelector('.gog-autocomplete__scroll .gog-scroll__viewport')!;
      mockMetrics(viewport as HTMLElement, { scrollHeight: 400, clientHeight: 100 });
      Object.defineProperty(viewport, 'scrollTop', { value: 300, configurable: true });

      const seen: void[] = [];
      component.gogLoadMore.subscribe(() => seen.push(undefined));

      viewport.dispatchEvent(new Event('scroll'));
      await settleMeasure();

      expect(seen.length).toBe(1);
    });
  });

  it('should show a spinner while loading', () => {
    expect(host().querySelector('gog-spinner')).toBeNull();

    fixture.componentRef.setInput('loading', true);
    fixture.detectChanges();

    expect(host().querySelector('gog-spinner')).toBeTruthy();
  });

  it('names a value that is an option itself when the list does not hold it', async () => {
    fixture.componentRef.setInput('optionValue', null);
    fixture.componentRef.setInput('options', []);
    fixture.componentRef.setInput('value', { id: 9, name: 'Delta' });
    await fixture.whenStable();
    fixture.detectChanges();
    expect(field().value).toBe('Delta');

    // A search that returned something else, and then a change of mind.
    type('a');
    fixture.componentRef.setInput('options', OPTIONS);
    fixture.detectChanges();
    field().dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(field().value).toBe('Delta');
  });

  it('takes the empty message from GOG_CONFIG', () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [{ provide: GOG_CONFIG, useValue: { labels: { filterEmpty: 'Nichts' } } }],
    });
    fixture = TestBed.createComponent<DefaultAutocomplete>(GogAutocompleteComponent);
    fixture.detectChanges();
    type('zzz');
    expect(document.querySelector('.gog-autocomplete__empty')?.textContent).toBe('Nichts');
  });

  it('should emit the option object itself when optionValue is null', () => {
    fixture.componentRef.setInput('optionValue', null);
    fixture.detectChanges();

    type('a');
    options()[0].click();
    fixture.detectChanges();

    expect(component.value()).toBe(OPTIONS[0]);
  });

  it('should clear the text as well as the value', () => {
    fixture.componentRef.setInput('clearable', true);
    type('a');
    options()[0].click();
    fixture.detectChanges();

    host().querySelector<HTMLButtonElement>('.gog-autocomplete__clear')!.click();
    fixture.detectChanges();

    expect(component.value()).toBeNull();
    expect(field().value).toBe('');
  });
});

describe('GogAutocompleteComponent — GOG_CONFIG', () => {
  it('should take the debounce and minLength from the global config', async () => {
    await TestBed.configureTestingModule({
      imports: [GogAutocompleteComponent],
      providers: [
        { provide: GOG_CONFIG, useValue: { autocomplete: { searchDebounce: 50, minLength: 2 } } },
      ],
    }).compileComponents();

    const fixture = TestBed.createComponent<DefaultAutocomplete>(GogAutocompleteComponent);
    fixture.componentRef.setInput('options', OPTIONS);
    await fixture.whenStable();
    fixture.detectChanges();

    const seen: string[] = [];
    fixture.componentInstance.gogSearch.subscribe((query) => seen.push(query));

    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
    try {
      const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
      input.value = 'a';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      // minLength 2 from the config, so one character is not enough to open the panel.
      expect(fixture.componentInstance.isOpen()).toBe(false);

      vi.advanceTimersByTime(50);
      expect(seen).toEqual(['a']);
    } finally {
      vi.useRealTimers();
    }
  });

  it('should take openOnFocus from the global config', async () => {
    await TestBed.configureTestingModule({
      imports: [GogAutocompleteComponent],
      providers: [{ provide: GOG_CONFIG, useValue: { autocomplete: { openOnFocus: false } } }],
    }).compileComponents();

    const fixture = TestBed.createComponent<DefaultAutocomplete>(GogAutocompleteComponent);
    fixture.componentRef.setInput('options', OPTIONS);
    await fixture.whenStable();
    fixture.detectChanges();

    const input = (fixture.nativeElement as HTMLElement).querySelector('input')!;
    input.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(fixture.componentInstance.isOpen()).toBe(false);
  });
});

@Component({
  imports: [GogAutocompleteComponent, ReactiveFormsModule],
  template: `<gog-autocomplete [formControl]="control" [options]="options()" label="Tag" />`,
})
class ReactiveHost {
  readonly control = new FormControl<string | number | null>(2);
  readonly options = signal(OPTIONS);
}

describe('GogAutocompleteComponent — dropdown button', () => {
  let fixture: ComponentFixture<DefaultAutocomplete>;
  const query = <T extends HTMLElement>(selector: string) =>
    fixture.nativeElement.querySelector(selector) as T | null;
  const button = () => query<HTMLButtonElement>('.gog-autocomplete__dropdown-button');
  const rows = () => fixture.nativeElement.querySelectorAll('[role="option"]').length;

  async function create(inputs: Record<string, unknown>, config = {}): Promise<void> {
    TestBed.configureTestingModule({ providers: [{ provide: GOG_CONFIG, useValue: config }] });
    fixture = TestBed.createComponent<DefaultAutocomplete>(GogAutocompleteComponent);
    document.body.append(fixture.nativeElement);
    fixture.componentRef.setInput('options', OPTIONS);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }
  afterEach(() => fixture.nativeElement.remove());

  it('is there only when it is asked for, by an input or for the whole app', async () => {
    await create({});
    expect(button()).toBeNull();

    TestBed.resetTestingModule();
    fixture.nativeElement.remove();
    await create(
      {},
      { autocomplete: { showDropdownButton: true }, labels: { showOptions: 'Alle zeigen' } },
    );
    expect(button()!.getAttribute('aria-label')).toBe('Alle zeigen');
    expect(button()!.tabIndex).toBe(-1);
  });

  for (const openOnFocus of [true, false]) {
    it(`shows the whole list and hides it, with openOnFocus ${openOnFocus}`, async () => {
      await create({ showDropdownButton: true, openOnFocus, value: 4, minLength: 3 });
      button()!.click();
      await fixture.whenStable();
      expect(rows()).toBe(OPTIONS.length);
      expect(document.activeElement).toBe(query('input'));
      expect(button()!.getAttribute('aria-expanded')).toBe('true');

      button()!.click();
      await fixture.whenStable();
      expect(rows()).toBe(0);

      button()!.click();
      await fixture.whenStable();
      expect(rows()).toBe(OPTIONS.length);
    });
  }

  it('does nothing while disabled', async () => {
    await create({ showDropdownButton: true, disabled: true });
    expect(button()!.disabled).toBe(true);
  });
});

describe('GogAutocompleteComponent — dataKey', () => {
  interface Person {
    id: number | null;
    name: string;
  }

  async function selected(value: Person, options: Person[], dataKey: string): Promise<string[]> {
    const fixture =
      TestBed.createComponent<GogAutocompleteComponent<Person, Person | null>>(
        GogAutocompleteComponent,
      );
    fixture.componentRef.setInput('options', options);
    fixture.componentRef.setInput('optionValue', null);
    fixture.componentRef.setInput('dataKey', dataKey);
    fixture.componentRef.setInput('value', value);
    await fixture.whenStable();
    fixture.componentInstance.openPanel();
    await fixture.whenStable();
    const rows = fixture.nativeElement.querySelectorAll('[aria-selected="true"]');
    return Array.from(rows as NodeListOf<HTMLElement>, (row) => row.textContent!.trim());
  }

  it('finds the chosen object among new objects', async () => {
    const list = [
      { id: 1, name: 'Ada' },
      { id: 2, name: 'Alan' },
    ];
    expect(await selected({ id: 2, name: 'Alan' }, list, '')).toEqual([]);
    expect(await selected({ id: 2, name: 'Alan' }, list, 'id')).toEqual(['Alan']);
  });

  it('does not take two objects without a key for the same one', async () => {
    expect(await selected({ id: null, name: 'A' }, [{ id: null, name: 'B' }], 'id')).toEqual([]);
  });
});

@Component({
  imports: [GogAutocompleteComponent, GogAutocompleteFooterDirective],
  template: `
    <gog-autocomplete
      #field
      [options]="options"
      [appendToBody]="appendToBody()"
      [value]="1"
      (gogOpened)="log.push('opened')"
      (gogClosed)="log.push('closed')"
    >
      <ng-template gogAutocompleteFooter let-query>
        <button type="button" class="first">Add {{ query }}</button>
        <button type="button" class="off" disabled>Off</button>
        <button type="button" class="last">More</button>
      </ng-template>
    </gog-autocomplete>
    <button type="button" class="outside">Outside</button>
  `,
})
class FooterHost {
  readonly options = OPTIONS;
  readonly appendToBody = signal(false);
  readonly log: string[] = [];
}

describe('GogAutocompleteComponent — footer and panel events', () => {
  let fixture: ComponentFixture<FooterHost>;
  const find = (selector: string) => document.querySelector<HTMLElement>(selector)!;
  const input = () => find('input') as HTMLInputElement;

  function press(target: HTMLElement, key: string, shiftKey = false): KeyboardEvent {
    const event = new KeyboardEvent('keydown', { key, shiftKey, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }

  for (const appendToBody of [false, true]) {
    describe(`appendToBody ${appendToBody}`, () => {
      beforeEach(async () => {
        fixture = TestBed.createComponent(FooterHost);
        fixture.componentInstance.appendToBody.set(appendToBody);
        document.body.append(fixture.nativeElement);
        await fixture.whenStable();
        input().focus();
        await fixture.whenStable();
      });
      afterEach(() => {
        fixture.destroy();
        fixture.nativeElement.remove();
      });

      it('stands outside the listbox, and gets the text of the field', async () => {
        expect(find('[role="listbox"] .first')).toBeNull();
        expect(input().getAttribute('aria-controls')).toBe(find('[role="listbox"]').id);
        input().value = 'an';
        input().dispatchEvent(new Event('input'));
        await fixture.whenStable();
        expect(find('.first').textContent).toBe('Add an');
      });

      it('keeps the panel open for a press in it, with the caret in the field', () => {
        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        find('.first').dispatchEvent(event);
        expect(event.defaultPrevented).toBe(true);
      });

      it('is reached with Tab and left with Shift+Tab, the panel staying open', async () => {
        expect(press(input(), 'Tab').defaultPrevented).toBe(true);
        await fixture.whenStable();
        expect(document.activeElement).toBe(find('.first'));
        expect(press(find('.first'), 'Tab', true).defaultPrevented).toBe(true);
        await fixture.whenStable();
        expect(document.activeElement).toBe(input());
        expect(fixture.componentInstance.log).toEqual(['opened']);
      });

      it('leaves Tab from its last control to the browser, from where the page goes on', async () => {
        press(input(), 'Tab');
        find('.last').focus();
        expect(press(find('.last'), 'Tab').defaultPrevented).toBe(false);
        // From the field when the panel is at the end of the document, else from where it is.
        expect(document.activeElement).toBe(appendToBody ? input() : find('.last'));
        await fixture.whenStable();
        expect(find('.last') === null).toBe(appendToBody);
      });

      it('closes on Escape without opening again, and gives the text back', async () => {
        input().value = 'zz';
        input().dispatchEvent(new Event('input'));
        await fixture.whenStable();
        press(input(), 'Tab');
        press(find('.first'), 'Escape');
        await fixture.whenStable();
        expect(document.activeElement).toBe(input());
        expect(input().value).toBe('Angular');
        expect(fixture.componentInstance.log).toEqual(['opened', 'closed']);
      });

      it('closes when the focus goes from it to somewhere else', async () => {
        press(input(), 'Tab');
        find('.outside').focus();
        await fixture.whenStable();
        expect(fixture.componentInstance.log).toEqual(['opened', 'closed']);
      });
    });
  }
});

describe('GogAutocompleteComponent — Reactive Forms', () => {
  let fixture: ComponentFixture<ReactiveHost>;
  let hostComponent: ReactiveHost;

  function field(): HTMLInputElement {
    return (fixture.nativeElement as HTMLElement).querySelector('input')!;
  }

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ReactiveHost] }).compileComponents();
    fixture = TestBed.createComponent(ReactiveHost);
    hostComponent = fixture.componentInstance;
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('should show the label of the value the form wrote', () => {
    expect(field().value).toBe('Animation');
  });

  it('should follow a later control update', async () => {
    hostComponent.control.setValue(4);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(field().value).toBe('Gamma');
  });

  it('should honour the control being disabled', async () => {
    hostComponent.control.disable();
    await fixture.whenStable();
    fixture.detectChanges();

    expect(field().disabled).toBe(true);
  });

  it('empties the text when the form drops the value', async () => {
    hostComponent.control.setValue(null);
    await fixture.whenStable();
    fixture.detectChanges();

    expect(field().value).toBe('');
  });
});
