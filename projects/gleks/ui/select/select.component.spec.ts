import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { vi } from 'vitest';

import { GogSelectComponent } from './select.component';
import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import {
  GogDropdownChevronDirective,
  type GogDropdownOption,
  GogDropdownFilterEndDirective,
} from '@guildofgleks/ui/shared/dropdown';

/**
 * `GogSelectComponent` is generic over its option and value types. A template infers both from the
 * bindings, but `TestBed.createComponent` has nothing to infer from and lands on `unknown`, so
 * these specs pin the defaults explicitly.
 */
type DefaultSelect = GogSelectComponent<GogDropdownOption, string | number | null>;

function stubRect(target: Element, rect: Partial<DOMRect>): void {
  vi.spyOn(target, 'getBoundingClientRect').mockReturnValue({
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    width: 0,
    height: 0,
    x: 0,
    y: 0,
    toJSON: () => {},
    ...rect,
  } as DOMRect);
}

/** jsdom lays nothing out: puts an element's box wherever a test says it has scrolled to. */
function placeAt(element: Element, top: number): void {
  element.getBoundingClientRect = () =>
    ({ top, bottom: top + 20, left: 0, right: 100, width: 100, height: 20 }) as DOMRect;
}

/** A page scroll, then the frame the overlay re-measures in. */
async function scrollPage(): Promise<void> {
  document.dispatchEvent(new Event('scroll'));
  await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
}

describe('GogSelectComponent', () => {
  let component: DefaultSelect;
  let fixture: ComponentFixture<DefaultSelect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogSelectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GogSelectComponent) as ComponentFixture<DefaultSelect>;
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('creates', () => {
    expect(component).toBeTruthy();
  });

  describe('chevron', () => {
    // Added in 21.7.1: the chevron never turned over on open, which read as a reduced-motion bug
    // and was a missing state — `gog-multiselect` and `gog-accordion` both had it.
    it('marks the default chevron as auto-rotating', () => {
      const chevron = fixture.nativeElement.querySelector('.gog-select__chevron');

      expect(chevron.classList.contains('gog-select__chevron--auto-rotate')).toBe(true);
    });

    it('gets the open-state class the rotation hangs off', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.detectChanges();
      await fixture.whenStable();

      fixture.nativeElement.querySelector('button').click();
      fixture.detectChanges();
      await fixture.whenStable();

      // The rotation itself is `.gog-select--open .gog-select__chevron--auto-rotate` in CSS;
      // jsdom applies no stylesheet, so what is assertable here is that both halves of that
      // selector are present on the right elements.
      const chevron = fixture.nativeElement.querySelector('.gog-select__chevron--auto-rotate');
      expect(chevron.closest('.gog-select--open')).not.toBeNull();
    });
  });

  describe('fullWidth', () => {
    it('should not apply the auto-width host class by default', () => {
      expect(fixture.nativeElement.classList.contains('gog-host--auto-width')).toBe(false);
    });

    it('should apply the auto-width host class when set to false', async () => {
      fixture.componentRef.setInput('fullWidth', false);
      await fixture.whenStable();

      expect(fixture.nativeElement.classList.contains('gog-host--auto-width')).toBe(true);
    });
  });

  it('selects an option from the dropdown', async () => {
    fixture.componentRef.setInput('options', [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ]);
    fixture.detectChanges();
    await fixture.whenStable();

    const control = fixture.nativeElement.querySelector(
      '.gog-select__control',
    ) as HTMLButtonElement;
    control.click();
    fixture.detectChanges();
    await fixture.whenStable();

    const option = fixture.nativeElement.querySelector('.gog-select__option') as HTMLButtonElement;
    option.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(component.value()).toBe('a');
    expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();
  });

  it('opens upward when requested', async () => {
    fixture.componentRef.setInput('options', [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ]);
    fixture.componentRef.setInput('dropdownDirection', 'up');
    fixture.detectChanges();
    await fixture.whenStable();

    const control = fixture.nativeElement.querySelector(
      '.gog-select__control',
    ) as HTMLButtonElement;
    control.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(
      fixture.nativeElement
        .querySelector('.gog-select__dropdown')
        ?.classList.contains('gog-select__dropdown--up'),
    ).toBe(true);
  });

  it('applies the size modifier class to the host wrapper', () => {
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();

    expect(
      fixture.nativeElement.querySelector('.gog-select')?.classList.contains('gog-select--lg'),
    ).toBe(true);
  });

  describe('errorMessage', () => {
    it('shows the error as soon as errorMessage is non-empty, even with a value already selected', () => {
      fixture.componentRef.setInput('value', 'a');
      fixture.componentRef.setInput('errorMessage', 'Selection required');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.gog-select__error')?.textContent).toContain(
        'Selection required',
      );
    });

    it('hides the error only when the consumer clears errorMessage', () => {
      fixture.componentRef.setInput('errorMessage', 'Required');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-select__error')).toBeTruthy();

      fixture.componentRef.setInput('errorMessage', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-select__error')).toBeNull();
    });
  });

  // `contain: layout` creates a stacking context, which would trap the panel's z-index
  // inside the control and let following page content paint over the open dropdown.
  it('does not apply layout containment to the element wrapping the panel', () => {
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector('.gog-select') as HTMLElement;
    expect(wrapper.classList.contains('gog-contained-layout')).toBe(false);
  });

  describe('scrolling', () => {
    it('closes once its trigger has scrolled out of view', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.detectChanges();
      await fixture.whenStable();
      const control = fixture.nativeElement.querySelector('.gog-select__control') as HTMLElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(control.getAttribute('aria-expanded')).toBe('true');

      placeAt(control, 100);
      await scrollPage();
      fixture.detectChanges();
      expect(control.getAttribute('aria-expanded')).toBe('true');

      placeAt(control, window.innerHeight + 10);
      await scrollPage();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(control.getAttribute('aria-expanded')).toBe('false');
    });
  });

  describe('click outside', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('closes when a click lands outside the component', async () => {
      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeTruthy();

      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();
    });

    it('ignores clicks inside the appended panel', async () => {
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel).toBeTruthy();

      // The panel is a sibling of the component in the DOM, so "inside" has to be decided
      // against the overlay host as well as the component element.
      panel.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeTruthy();

      document.body.dispatchEvent(new MouseEvent('click', { bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
    });

    it('stops listening once closed', async () => {
      const added: string[] = [];
      const originalAdd = document.addEventListener.bind(document);
      const spy = (type: string, ...rest: unknown[]) => {
        added.push(type);
        return (originalAdd as (t: string, ...r: unknown[]) => void)(type, ...rest);
      };
      document.addEventListener = spy as typeof document.addEventListener;

      try {
        const control = fixture.nativeElement.querySelector(
          '.gog-select__control',
        ) as HTMLButtonElement;
        control.click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(added.filter((type) => type === 'click').length).toBe(1);

        control.click();
        fixture.detectChanges();
        await fixture.whenStable();

        // Reopening must not stack a second listener on top of the first.
        control.click();
        fixture.detectChanges();
        await fixture.whenStable();
        expect(added.filter((type) => type === 'click').length).toBe(2);
      } finally {
        document.addEventListener = originalAdd as typeof document.addEventListener;
      }
    });
  });

  describe('accessible name', () => {
    it('associates the visible label with the trigger via aria-labelledby', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.detectChanges();
      await fixture.whenStable();

      const label = fixture.nativeElement.querySelector('.gog-select__label') as HTMLElement;
      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;

      expect(label.id).toBeTruthy();
      expect(control.getAttribute('aria-labelledby')).toBe(label.id);
      // `for` on a <button> is ignored by browsers, so it must not be relied on.
      expect(label.hasAttribute('for')).toBe(false);
      expect(control.hasAttribute('aria-label')).toBe(false);
    });

    it('falls back to ariaLabel when there is no visible label', async () => {
      fixture.componentRef.setInput('ariaLabel', 'Pick a region');
      fixture.detectChanges();
      await fixture.whenStable();

      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      expect(control.getAttribute('aria-labelledby')).toBeNull();
      expect(control.getAttribute('aria-label')).toBe('Pick a region');
    });
  });

  describe('tab order', () => {
    it('keeps the option list to a single tab stop', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-select__option',
      ) as NodeListOf<HTMLButtonElement>;
      expect(options.length).toBe(2);
      for (const option of options) {
        expect(option.tabIndex).toBe(-1);
      }
    });

    it('closes and returns focus to the trigger when tabbing out of the list', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.detectChanges();
      await fixture.whenStable();

      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const option = fixture.nativeElement.querySelector(
        '.gog-select__option',
      ) as HTMLButtonElement;
      option.focus();
      option.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();
      expect(document.activeElement).toBe(control);
    });
  });

  describe('disabled options', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta', disabled: true },
        { id: 'c', name: 'Gamma' },
      ]);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('ignores clicks on a disabled option', async () => {
      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-select__option',
      ) as NodeListOf<HTMLButtonElement>;
      options[1].click();
      fixture.detectChanges();

      expect(component.value()).toBeNull();
    });

    it('skips the disabled option when navigating with arrow keys', async () => {
      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-select__option',
      ) as NodeListOf<HTMLButtonElement>;
      options[0].focus();
      options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await fixture.whenStable();

      expect(document.activeElement).toBe(options[2]);
    });
  });

  describe('keyboard navigation', () => {
    beforeEach(async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
        { id: 'c', name: 'Gamma' },
      ]);
      fixture.detectChanges();
      await fixture.whenStable();
    });

    it('moves focus from the trigger into the option list with ArrowDown', async () => {
      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      control.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-select__option',
      ) as NodeListOf<HTMLButtonElement>;
      expect(document.activeElement).toBe(options[0]);
    });

    it('moves focus with ArrowDown/ArrowUp/Home/End across options', async () => {
      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-select__option',
      ) as NodeListOf<HTMLButtonElement>;
      options[0].focus();
      options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(options[2]);

      options[2].dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
      await fixture.whenStable();
      expect(document.activeElement).toBe(options[0]);
    });

    it('closes the dropdown and refocuses the trigger on Escape from an option', async () => {
      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const option = fixture.nativeElement.querySelector(
        '.gog-select__option',
      ) as HTMLButtonElement;
      option.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();
      expect(document.activeElement).toBe(control);
    });

    // Prevented while open, so a gog-dialog around it leaves Escape for the next press.
    it('takes Escape from the trigger only while open', async () => {
      const trigger = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const whileOpen = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      trigger.dispatchEvent(whileOpen);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(whileOpen.defaultPrevented).toBe(true);
      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();

      const whileClosed = new KeyboardEvent('keydown', {
        key: 'Escape',
        bubbles: true,
        cancelable: true,
      });
      trigger.dispatchEvent(whileClosed);
      expect(whileClosed.defaultPrevented).toBe(false);
    });
  });

  describe('appendToBody', () => {
    afterEach(() => {
      document.querySelectorAll('.gog-overlay-host').forEach((el) => el.remove());
    });

    it('renders exactly one listbox, not an inline one alongside the appended one', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.querySelectorAll('[role="listbox"]').length).toBe(1);
      expect(fixture.nativeElement.querySelector('.gog-select__dropdown')).toBeNull();
    });

    it('renders the dropdown into document.body and removes it on close', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeNull();

      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const portalListbox = document.body.querySelector('[role="listbox"]');
      expect(portalListbox).toBeTruthy();

      control.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
    });

    it("copies the trigger's scoped data-theme onto the overlay host", async () => {
      fixture.nativeElement.setAttribute('data-theme', 'cyberpunk');
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const host = document.body.querySelector('.gog-overlay-host') as HTMLElement;
      expect(host.getAttribute('data-theme')).toBe('cyberpunk');
    });

    it('reuses the trigger-relative placement for the appended panel', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.classList.contains('gog-select__dropdown--portal')).toBe(true);
      // Coordinates are resolved in TS and written as inline styles; jsdom reports a
      // zero-sized trigger, so the assertion is only that they were applied at all.
      expect(panel.style.top).not.toBe('');
      // The trigger's width is the panel's *floor*, not its width — the panel sizes to its own
      // content so a narrow auto-width trigger cannot clip the longer options out of the list.
      expect(panel.style.minWidth).not.toBe('');
      expect(panel.style.width).toBe('');
    });

    /*
     * The panel-height estimate sums rows *and the gap between them*, and for two of the three
     * dropdowns that gap does not exist.
     *
     * `--gog-select-option-gap` is the gap *inside* a row -- between the check mark and the label
     * -- and `.gog-select__options` declares no gap between rows at all. The estimate seeded from
     * it by name, so every row added 12px of panel that is not on the page, and the panel could
     * be judged too tall to open downward when it fits.
     *
     * Asserts the sum rather than a pixel: three 20px rows with no row gap are 60px of panel,
     * whatever a token named for something else says.
     */
    it('sizes the panel from rows alone when the options list has no row gap', async () => {
      fixture.componentRef.setInput('options', [
        { id: 1, name: 'One' },
        { id: 2, name: 'Two' },
        { id: 3, name: 'Three' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('dropdownDirection', 'up');
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      host.style.setProperty('--gog-select-option-height', '20px');
      host.style.setProperty('--gog-select-options-padding', '0px');
      host.style.setProperty('--gog-select-panel-max-height', '500px');
      // Set loudly: this is the intra-row gap, and the estimate must not read it.
      host.style.setProperty('--gog-select-option-gap', '30px');

      const trigger = host.querySelector('.gog-select__control') as HTMLElement;
      stubRect(trigger, { top: 1000, bottom: 1020, left: 20, width: 200 });

      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.maxHeight).toBe('60px');
    });

    /*
     * And the measurement is the authority, the same way the row height already is: a real row
     * gap on the rendered container replaces whatever the seed said, so a theme that adds one
     * does not need the library to learn about it.
     */
    it('re-places from a measured row gap once the list has rendered', async () => {
      fixture.componentRef.setInput('options', [
        { id: 1, name: 'One' },
        { id: 2, name: 'Two' },
        { id: 3, name: 'Three' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('dropdownDirection', 'up');
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      host.style.setProperty('--gog-select-option-height', '20px');
      host.style.setProperty('--gog-select-options-padding', '0px');
      host.style.setProperty('--gog-select-panel-max-height', '500px');

      const trigger = host.querySelector('.gog-select__control') as HTMLElement;
      stubRect(trigger, { top: 1000, bottom: 1020, left: 20, width: 200 });

      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.maxHeight).toBe('60px');

      const list = document.body.querySelector('.gog-select__options') as HTMLElement;
      list.style.rowGap = '10px';
      for (const row of Array.from(document.body.querySelectorAll('.gog-select__option'))) {
        stubRect(row, { height: 20, width: 200 });
      }
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      fixture.detectChanges();
      await fixture.whenStable();

      // Three 20px rows and two 10px gaps.
      expect(panel.style.maxHeight).toBe('80px');
    });

    it('lets dropdownWidth/dropdownMaxHeight override the computed panel size', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('dropdownWidth', '320px');
      fixture.componentRef.setInput('dropdownMaxHeight', '20%');
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.width).toBe('320px');
      expect(panel.style.maxWidth).toMatch(/^calc\(100vw - /);
      expect(panel.style.maxHeight).toBe('20%');
    });

    // Regression: placement used to be measured from the whole `<gog-select>` host —
    // label and error included — rather than the trigger itself, so a label above the
    // control shrank the perceived space above it and could push the panel to overlap
    // the control when opening upward.
    it('positions the appended panel relative to the trigger, not the label around it', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      const host = fixture.nativeElement.querySelector('.gog-select') as HTMLElement;

      // The host's rect starts well above the trigger's — exactly what a `<label>` stacked
      // above the `<button>` produces in a real layout.
      stubRect(control, { top: 140, bottom: 180, left: 20, width: 200 });
      stubRect(host, { top: 100, bottom: 220, left: 20, width: 200 });

      control.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      // Down direction: top follows the trigger's bottom (180) + the panel gap (2), not
      // the host's.
      expect(panel.style.top).toBe('182px');
    });

    // A dropdown inside a dialog is stacked by the dialog setting --gog-dropdown-z on its
    // panel. An appended dropdown leaves that subtree, so the value has to be carried
    // over explicitly or the panel renders behind the dialog that opened it.
    it('carries an inherited --gog-dropdown-z onto the appended panel', async () => {
      @Component({
        imports: [GogSelectComponent],
        template: `
          <div [style.--gog-dropdown-z]="1500">
            <gog-select [options]="options" [appendToBody]="true" />
          </div>
        `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class StackingHostComponent {
        readonly options = [{ id: 'a', name: 'Alpha' }];
      }

      const hostFixture = TestBed.createComponent(StackingHostComponent);
      await hostFixture.whenStable();

      (
        hostFixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement
      ).click();
      await hostFixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.zIndex).toBe('1500');
    });

    it('keeps the panel to its own cap when there is more room below than that', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('dropdownDirection', 'down');
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      host.style.setProperty('--gog-select-panel-max-height', '180px');
      const trigger = host.querySelector('.gog-select__control') as HTMLElement;
      stubRect(trigger, { top: 10, bottom: 50, left: 20, width: 200 });
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.maxHeight).toBe('180px');
    });

    it('selecting an option from the portal updates the value and closes it', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const portalOption = document.body.querySelector(
        '[role="listbox"] .gog-select__option',
      ) as HTMLButtonElement;
      portalOption.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.value()).toBe('a');
      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
    });
  });

  /*
   * Windowing — see `docs/virtualization.md`.
   *
   * jsdom has no layout, so the numbers here come from the seed the component computes on open:
   * the fallback row height (40px) and the fallback panel cap (260px), which is the same pair
   * `estimatePanelHeight` already uses. That is deliberate rather than a workaround — the seed is
   * what governs the first frame in a real browser too, and a test that only passed once a real
   * scroller had reported would not cover it.
   */
  describe('virtualize', () => {
    const manyOptions = Array.from({ length: 1000 }, (_, i) => ({ id: i, name: `Option ${i}` }));

    async function openWith(virtualize: boolean | undefined): Promise<HTMLElement> {
      fixture.componentRef.setInput('options', manyOptions);
      if (virtualize !== undefined) fixture.componentRef.setInput('virtualize', virtualize);
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      (host.querySelector('.gog-select__control') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      return host;
    }

    function rows(host: HTMLElement): HTMLElement[] {
      return Array.from(host.querySelectorAll('.gog-select__option'));
    }

    it('is off by default, and a thousand options are a thousand rows', async () => {
      const host = await openWith(undefined);

      expect(rows(host).length).toBe(1000);
      // Nothing to correct when every row is present: the browser's own count is right and free.
      expect(rows(host)[0].getAttribute('aria-setsize')).toBeNull();
      expect(host.querySelector('.gog-select__spacer')).toBeNull();
    });

    it('renders a window rather than the list', async () => {
      const host = await openWith(true);

      // A 260px panel at 40px a row is seven visible, plus the straddle row and four of
      // overscan at each edge. The assertion that matters is the ratio, not the number.
      expect(rows(host).length).toBeLessThan(20);
      expect(rows(host).length).toBeGreaterThan(0);
      expect(rows(host)[0].textContent).toContain('Option 0');
    });

    /*
     * A listbox holding twenty `role="option"` children announces "20 items". This is the first
     * thing an implementation skips, because nothing looks wrong without it.
     */
    it('announces the whole list, not the window', async () => {
      const host = await openWith(true);
      const rendered = rows(host);

      for (const [index, row] of rendered.entries()) {
        expect(row.getAttribute('aria-setsize')).toBe('1000');
        expect(row.getAttribute('aria-posinset')).toBe(String(index + 1));
      }
    });

    it('holds the list open at its full height with a spacer', async () => {
      const host = await openWith(true);

      const spacers = Array.from(host.querySelectorAll<HTMLElement>('.gog-select__spacer'));
      // At the top of the list there is nothing above, so only the trailing spacer exists.
      expect(spacers.length).toBe(1);

      const rendered = rows(host).length;
      // 1000 rows of 40px, less the ones actually stamped.
      expect(spacers[0].style.height).toBe(`${40000 - rendered * 40}px`);
    });

    /*
     * The window's second trap: ArrowUp from the trigger means the last option, and the last
     * option is not in the DOM to be focused. The index has to move first and the DOM follow it.
     */
    it('reaches an option that has not been rendered', async () => {
      const host = await openWith(true);
      const trigger = host.querySelector('.gog-select__control') as HTMLButtonElement;

      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = rows(host);
      expect(rendered.at(-1)?.textContent).toContain('Option 999');
      expect(rendered[0].textContent).not.toContain('Option 0');
      expect(document.activeElement?.getAttribute('data-gog-option-index')).toBe('999');
    });

    /*
     * The fourth trap, and the one a reviewer does not see: the panel looks right until you type.
     *
     * **And it is narrower than the plan said.** `GogVirtualWindow` already clamps a scrollTop
     * past the end of its own list -- written for an elastic overscroll bounce -- so filtering
     * 1000 options down to *three* cannot render rows 400-420 of a three-row list: the clamp puts
     * the range back at the top for free. A spec that filtered down to one passed with the reset
     * removed, which is how that was found.
     *
     * What the clamp cannot do is the case where the filtered list is still long enough to
     * scroll. 111 matches at 40px are 4440px against a 260px viewport, so a scroll position from
     * the old list clamps to a *valid* position in the new one, and the search shows the end of
     * its results rather than the beginning. That is the assertion.
     */
    it('puts the window back at the top when the filter changes the list under it', async () => {
      fixture.componentRef.setInput('filter', true);
      const host = await openWith(true);

      const trigger = host.querySelector('.gog-select__control') as HTMLButtonElement;
      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(rows(host)[0].textContent).not.toContain('Option 0');

      // Matches 1, 10-19 and 100-199: 111 rows, well past one viewport.
      const search = host.querySelector('.gog-select__filter-input') as HTMLInputElement;
      search.value = 'Option 1';
      search.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = rows(host);
      expect(rendered.length).toBeLessThan(20);
      expect(rendered[0].textContent?.trim()).toBe('Option 1');
    });

    /*
     * Scrolling the focused row out of the window unmounts it, and an unmounted element holding
     * focus drops it on <body> — where an open panel has no keyboard at all. Focus goes back to
     * the trigger instead, which Escape and ArrowDown both work from.
     */
    it('hands focus back to the trigger when the focused row scrolls away', async () => {
      const host = await openWith(true);
      const trigger = host.querySelector('.gog-select__control') as HTMLButtonElement;

      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();
      expect(document.activeElement?.getAttribute('data-gog-option-index')).toBe('0');

      const viewport = host.querySelector('.gog-scroll__viewport') as HTMLElement;
      viewport.scrollTop = 20000;
      viewport.dispatchEvent(new Event('scroll'));
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.activeElement).toBe(trigger);
    });

    it('reads GOG_CONFIG.dropdown.virtualize when the input is unset', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogSelectComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { dropdown: { virtualize: true } } }],
      }).compileComponents();

      fixture = TestBed.createComponent(GogSelectComponent) as ComponentFixture<DefaultSelect>;
      await fixture.whenStable();

      const host = await openWith(undefined);
      expect(rows(host).length).toBeLessThan(20);
    });
  });

  describe('ControlValueAccessor / Reactive Forms integration', () => {
    @Component({
      imports: [GogSelectComponent, ReactiveFormsModule],
      template: `
        <gog-select
          [formControl]="control"
          [options]="options"
          errorMessage="Selection required"
          errorDisplay="auto"
        />
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class SelectFormHostComponent {
      readonly control = new FormControl<string | number | null>(null, Validators.required);
      readonly options = [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ];
    }

    let hostFixture: ComponentFixture<SelectFormHostComponent>;
    let host: SelectFormHostComponent;

    beforeEach(async () => {
      hostFixture = TestBed.createComponent(SelectFormHostComponent);
      host = hostFixture.componentInstance;
      await hostFixture.whenStable();
    });

    it('applies values written to the FormControl', async () => {
      host.control.setValue('b');
      await hostFixture.whenStable();

      const value = hostFixture.nativeElement.querySelector('.gog-select__value') as HTMLElement;
      expect(value.textContent?.trim()).toBe('Beta');
    });

    it('propagates a selection to the FormControl value', async () => {
      (
        hostFixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement
      ).click();
      await hostFixture.whenStable();

      (hostFixture.nativeElement.querySelector('.gog-select__option') as HTMLButtonElement).click();
      await hostFixture.whenStable();

      expect(host.control.value).toBe('a');
    });

    it('marks the FormControl as touched once the dropdown closes', async () => {
      expect(host.control.touched).toBe(false);

      const control = hostFixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      await hostFixture.whenStable();
      control.click();
      await hostFixture.whenStable();

      expect(host.control.touched).toBe(true);
    });

    it('disables the trigger when the FormControl is disabled', async () => {
      host.control.disable();
      await hostFixture.whenStable();

      const control = hostFixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      expect(control.disabled).toBe(true);
    });

    // With `errorDisplay="auto"` the error follows the control rather than the bare
    // presence of `errorMessage`, so a pristine invalid field stays quiet.
    it('withholds the error until the control has been touched', async () => {
      expect(host.control.invalid).toBe(true);
      expect(hostFixture.nativeElement.querySelector('.gog-select__error')).toBeNull();

      const control = hostFixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.click();
      await hostFixture.whenStable();
      control.click();
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-select__error')?.textContent).toContain(
        'Selection required',
      );
    });
  });

  describe('errorDisplay', () => {
    // Default is 'manual' — the same contract as every other control in the library —
    // even when a FormControl happens to be attached, so attaching reactive forms doesn't
    // silently change how `errorMessage` behaves unless a consumer opts into 'auto'.
    it('defaults to manual even with a FormControl attached, showing the error immediately', async () => {
      @Component({
        imports: [GogSelectComponent, ReactiveFormsModule],
        template: `
          <gog-select
            [formControl]="control"
            [options]="options"
            errorMessage="Selection required"
          />
        `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class DefaultErrorDisplayHostComponent {
        readonly control = new FormControl<string | number | null>(null, Validators.required);
        readonly options = [{ id: 'a', name: 'Alpha' }];
      }

      const hostFixture = TestBed.createComponent(DefaultErrorDisplayHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.componentInstance.control.touched).toBe(false);
      expect(hostFixture.nativeElement.querySelector('.gog-select__error')?.textContent).toContain(
        'Selection required',
      );
    });
  });

  describe('floatLabel', () => {
    it('defaults to none — no float-label markup, and the placeholder passes through unchanged', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.componentRef.setInput('placeholder', 'Pick a region');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-select__label--float')).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-select__value')?.textContent.trim()).toBe(
        'Pick a region',
      );
    });

    it('renders the float label and hides the placeholder once a variant is set', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.componentRef.setInput('placeholder', 'Pick a region');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      const floatLabel = fixture.nativeElement.querySelector(
        '.gog-select__label--float',
      ) as HTMLElement;
      expect(floatLabel.textContent).toBe('Region');
      expect(floatLabel.id).toBeTruthy();
      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      expect(control.getAttribute('aria-labelledby')).toBe(floatLabel.id);
      expect(fixture.nativeElement.querySelector('.gog-select__value')?.textContent.trim()).toBe(
        '',
      );
    });

    it('instance floatLabel input wins over GOG_CONFIG.floatLabel.variant', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogSelectComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'over' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogSelectComponent);
      providedFixture.componentRef.setInput('label', 'Region');
      providedFixture.componentRef.setInput('floatLabel', 'in');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-select').classList).toContain(
        'gog-select--float-in',
      );
    });

    it('falls back to GOG_CONFIG.floatLabel.variant when the instance input is unset', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogSelectComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'on' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogSelectComponent);
      providedFixture.componentRef.setInput('label', 'Region');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-select').classList).toContain(
        'gog-select--float-on',
      );
    });

    it('marks the field as floated once a value is selected, even without focus', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.componentRef.setInput('floatLabel', 'in');
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('value', 'a');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-select').classList).toContain(
        'gog-select--floated',
      );
    });

    it('marks the field as floated on focus and unfloats on blur when still empty', async () => {
      fixture.componentRef.setInput('label', 'Region');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      const control = fixture.nativeElement.querySelector(
        '.gog-select__control',
      ) as HTMLButtonElement;
      control.dispatchEvent(new Event('focus'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-select').classList).toContain(
        'gog-select--floated',
      );

      control.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-select').classList).not.toContain(
        'gog-select--floated',
      );
    });

    describe('floatLabelShowPlaceholder', () => {
      it('keeps the placeholder hidden at rest even when true, and reveals it once floated', async () => {
        fixture.componentRef.setInput('label', 'Region');
        fixture.componentRef.setInput('placeholder', 'Pick a region');
        fixture.componentRef.setInput('floatLabel', 'in');
        fixture.componentRef.setInput('floatLabelShowPlaceholder', true);
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.gog-select__value')?.textContent.trim()).toBe(
          '',
        );

        const control = fixture.nativeElement.querySelector(
          '.gog-select__control',
        ) as HTMLButtonElement;
        control.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.gog-select__value')?.textContent.trim()).toBe(
          'Pick a region',
        );
      });
    });
  });
});

// One rule for the slot on every host, the gogAccordionChevron one: the library turns only its own
// chevron, and a custom template gets `open` to draw the state itself.
describe('GogSelectComponent — gogDropdownChevron', () => {
  @Component({
    imports: [GogSelectComponent, GogDropdownChevronDirective],
    template: `
      <gog-select class="default" [options]="options" />
      <gog-select class="custom" [options]="options">
        <ng-template gogDropdownChevron let-open>
          <span class="state">{{ open ? 'open' : 'closed' }}</span>
        </ng-template>
      </gog-select>
    `,
  })
  class ChevronHost {
    readonly options = [{ id: 1, name: 'One' }];
  }

  let fixture: ComponentFixture<ChevronHost>;
  const part = (host: string, selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(
      `gog-select.${host} ${selector}`,
    ) as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ChevronHost] }).compileComponents();
    fixture = TestBed.createComponent(ChevronHost);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('hands a custom chevron the open state, and does not turn it', async () => {
    expect(part('custom', '.state').textContent?.trim()).toBe('closed');
    part('custom', '.gog-select__control').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(part('custom', '.state').textContent?.trim()).toBe('open');
    expect(
      part('custom', '.gog-select__chevron').classList.contains('gog-select__chevron--auto-rotate'),
    ).toBe(false);
  });

  it('turns its own default chevron when open', async () => {
    part('default', '.gog-select__control').click();
    fixture.detectChanges();
    await fixture.whenStable();
    const host = (fixture.nativeElement as HTMLElement).querySelector(
      'gog-select.default',
    ) as HTMLElement;
    const arrow = part('default', '.gog-select__chevron');
    const turned =
      arrow.classList.contains('gog-select__chevron--auto-rotate') &&
      !!host.querySelector('.gog-select--open');
    expect(turned).toBe(true);
    expect(arrow.querySelector('gog-icon')?.innerHTML).toContain('m6 9 6 6 6-6');
  });
});

describe('GogSelectComponent — GOG_CONFIG.theme.attribute on a portaled panel', () => {
  let fixture: ComponentFixture<DefaultSelect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogSelectComponent],
      providers: [{ provide: GOG_CONFIG, useValue: { theme: { attribute: 'data-gog-theme' } } }],
    }).compileComponents();
    fixture = TestBed.createComponent(GogSelectComponent) as ComponentFixture<DefaultSelect>;
    fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
    fixture.componentRef.setInput('appendToBody', true);
  });

  afterEach(() => {
    fixture.destroy();
    document.body.removeAttribute('data-theme');
  });

  async function open(): Promise<HTMLElement> {
    fixture.detectChanges();
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('.gog-select__control') as HTMLButtonElement).click();
    fixture.detectChanges();
    await fixture.whenStable();
    return document.body.querySelector('.gog-overlay-host') as HTMLElement;
  }

  it("ignores the app's own data-theme, which is not the library's under this setting", async () => {
    // The case the setting exists for: an app writes its own `data-theme` on `<html>` and
    // `<body>`. Reading it made every portal copy the app's value as if `<body>` were a scope.
    document.body.setAttribute('data-theme', 'app-dark');
    document.body.appendChild(fixture.nativeElement);

    const host = await open();
    expect(host.hasAttribute('data-theme')).toBe(false);
    expect(host.hasAttribute('data-gog-theme')).toBe(false);
  });

  it('carries a data-gog-theme scope across, under the same attribute', async () => {
    fixture.nativeElement.setAttribute('data-gog-theme', 'slate');

    const host = await open();
    expect(host.getAttribute('data-gog-theme')).toBe('slate');
    expect(host.hasAttribute('data-theme')).toBe(false);
  });
});

describe('GogSelectComponent — gogDropdownFilterEnd', () => {
  @Component({
    imports: [GogSelectComponent, GogDropdownFilterEndDirective],
    template: `<gog-select [options]="options()" [filter]="filter()" [filterPosition]="position()">
      <ng-template gogDropdownFilterEnd>
        <button type="button" class="turn" (click)="turn()">Turn</button>
      </ng-template>
    </gog-select>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
  })
  class Host {
    readonly filter = signal(true);
    readonly position = signal<'top' | 'bottom'>('top');
    readonly options = signal([
      { id: 1, name: 'One' },
      { id: 2, name: 'Two' },
    ]);
    readonly field = viewChild.required(GogSelectComponent);
    turn(): void {
      this.options.update((options) => [...options].reverse());
    }
  }

  const open = async () => {
    const fixture = TestBed.createComponent(Host);
    const settle = async () => {
      fixture.detectChanges();
      await fixture.whenStable();
      fixture.detectChanges();
    };
    await settle();
    fixture.componentInstance.field().openPanel();
    await settle();
    const host = fixture.nativeElement as HTMLElement;
    return { fixture, host, settle };
  };

  it('stands after the search box, at either end of the panel', async () => {
    const { fixture, host, settle } = await open();
    for (const position of ['top', 'bottom'] as const) {
      fixture.componentInstance.position.set(position);
      await settle();
      const row = host.querySelector('.gog-select__filter--' + position)!;
      expect(row.firstElementChild!.tagName).toBe('INPUT');
      expect(row.lastElementChild!.querySelector('.turn')).not.toBeNull();
    }
  });

  it('leaves the panel open on a press, with the options in their new order', async () => {
    const { host, settle } = await open();
    host.querySelector<HTMLElement>('.turn')!.click();
    await settle();
    const rows = [...host.querySelectorAll('.gog-select__option')].map((row) =>
      row.textContent!.trim(),
    );
    expect(rows).toEqual(['Two', 'One']);
  });

  it('closes the panel on Escape, and gives the focus back', async () => {
    const { host, settle } = await open();
    const button = host.querySelector<HTMLElement>('.turn')!;
    button.focus();
    button.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    await settle();
    expect(host.querySelector('.gog-select__dropdown')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('shows nothing without the search box', async () => {
    const { fixture, host, settle } = await open();
    fixture.componentInstance.filter.set(false);
    await settle();
    expect(host.querySelector('.turn')).toBeNull();
  });
});
