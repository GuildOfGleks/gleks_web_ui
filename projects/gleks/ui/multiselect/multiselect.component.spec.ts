import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { vi } from 'vitest';

import { GogMultiselectComponent } from './multiselect.component';
import { GOG_CONFIG } from '@guildofgleks/ui/shared';
import {
  GogDropdownChevronDirective,
  type GogDropdownOption,
  GogDropdownFilterEndDirective,
} from '@guildofgleks/ui/shared/dropdown';

/** See the note in select.component.spec.ts — generics have nothing to infer from here. */
type DefaultMultiselect = GogMultiselectComponent<GogDropdownOption, string | number>;

/** See the identical helper in select.component.spec.ts. */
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

describe('GogMultiselectComponent', () => {
  let component: DefaultMultiselect;
  let fixture: ComponentFixture<DefaultMultiselect>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogMultiselectComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(
      GogMultiselectComponent,
    ) as ComponentFixture<DefaultMultiselect>;
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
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

  it('should toggle selection from the native UI', () => {
    fixture.componentRef.setInput('options', [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ]);
    fixture.detectChanges();

    const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
    trigger.click();
    fixture.detectChanges();

    const option = fixture.nativeElement.querySelector('.gog-ms__option') as HTMLButtonElement;
    option.click();
    fixture.detectChanges();

    expect(component.value()).toEqual(['a']);
  });

  it('opens upward when requested', async () => {
    fixture.componentRef.setInput('options', [
      { id: 'a', name: 'Alpha' },
      { id: 'b', name: 'Beta' },
    ]);
    fixture.componentRef.setInput('dropdownDirection', 'up');
    fixture.detectChanges();
    await fixture.whenStable();

    const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
    trigger.click();
    fixture.detectChanges();
    await fixture.whenStable();

    expect(
      fixture.nativeElement
        .querySelector('.gog-ms__dropdown')
        ?.classList.contains('gog-ms__dropdown--up'),
    ).toBe(true);
  });

  it('applies the size modifier class to the host wrapper', () => {
    fixture.componentRef.setInput('size', 'lg');
    fixture.detectChanges();

    expect(
      fixture.nativeElement
        .querySelector('.gog-ms-wrapper')
        ?.classList.contains('gog-ms-wrapper--lg'),
    ).toBe(true);
  });

  describe('disabled', () => {
    it('marks the wrapper disabled, so the label dims with the field', () => {
      const wrapper = () => fixture.nativeElement.querySelector('.gog-ms-wrapper') as HTMLElement;
      fixture.detectChanges();
      expect(wrapper().classList.contains('gog-ms-wrapper--disabled')).toBe(false);

      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();
      expect(wrapper().classList.contains('gog-ms-wrapper--disabled')).toBe(true);
    });

    it('removes the trigger from the tab order when disabled', () => {
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('tabindex')).toBe('-1');
    });

    it('keeps the trigger in the tab order when enabled', () => {
      fixture.detectChanges();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('tabindex')).toBe('0');
    });

    it('does not open when disabled', () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.gog-ms__dropdown')).toBeNull();
    });
  });

  describe('errorMessage', () => {
    it('shows the error as soon as errorMessage is non-empty, even with a value already selected', () => {
      fixture.componentRef.setInput('value', ['a']);
      fixture.componentRef.setInput('errorMessage', 'Selection required');
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.gog-ms__error')?.textContent).toContain(
        'Selection required',
      );
    });

    it('hides the error only when the consumer clears errorMessage', () => {
      fixture.componentRef.setInput('errorMessage', 'Required');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-ms__error')).toBeTruthy();

      fixture.componentRef.setInput('errorMessage', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-ms__error')).toBeNull();
    });

    it('marks the trigger invalid and gives the rendered error an id', () => {
      fixture.componentRef.setInput('errorMessage', 'Required');
      fixture.detectChanges();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      const error = fixture.nativeElement.querySelector('.gog-ms__error') as HTMLElement;

      expect(trigger.getAttribute('aria-invalid')).toBe('true');
      expect(error.id).toBeTruthy();
    });

    it('reports the trigger valid when no error is rendered', () => {
      fixture.detectChanges();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('aria-invalid')).toBe('false');
    });

    it('gives two instances different error ids', () => {
      const second = TestBed.createComponent(GogMultiselectComponent);
      fixture.componentRef.setInput('errorMessage', 'Required');
      second.componentRef.setInput('errorMessage', 'Required');
      fixture.detectChanges();
      second.detectChanges();

      const first = fixture.nativeElement.querySelector('.gog-ms__error') as HTMLElement;
      const other = second.nativeElement.querySelector('.gog-ms__error') as HTMLElement;
      expect(first.id).not.toBe(other.id);
    });
  });

  // `contain: layout` creates a stacking context, which would trap the panel's z-index
  // inside the control and let following page content paint over the open dropdown.
  it('does not apply layout containment to the element wrapping the panel', () => {
    fixture.detectChanges();

    const wrapper = fixture.nativeElement.querySelector('.gog-ms-wrapper') as HTMLElement;
    expect(wrapper.classList.contains('gog-contained-layout')).toBe(false);
  });

  describe('accessible name', () => {
    it('associates the visible label with the combobox trigger', () => {
      fixture.componentRef.setInput('label', 'Tags');
      fixture.detectChanges();

      const label = fixture.nativeElement.querySelector('.gog-ms__label') as HTMLElement;
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;

      expect(label.id).toBeTruthy();
      expect(trigger.getAttribute('aria-labelledby')).toBe(label.id);
      // Setting `label` suppresses aria-label, so without the association above the
      // combobox would be left with no accessible name at all.
      expect(trigger.hasAttribute('aria-label')).toBe(false);
    });

    it('falls back to ariaLabel when there is no visible label', () => {
      fixture.componentRef.setInput('ariaLabel', 'Pick tags');
      fixture.detectChanges();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('aria-labelledby')).toBeNull();
      expect(trigger.getAttribute('aria-label')).toBe('Pick tags');
    });

    it('gives each instance its own ids so several can coexist on a page', async () => {
      const second = TestBed.createComponent(GogMultiselectComponent);
      second.componentRef.setInput('label', 'Other');
      fixture.componentRef.setInput('label', 'First');
      fixture.detectChanges();
      second.detectChanges();
      await second.whenStable();

      const firstLabel = fixture.nativeElement.querySelector('.gog-ms__label') as HTMLElement;
      const secondLabel = second.nativeElement.querySelector('.gog-ms__label') as HTMLElement;
      expect(firstLabel.id).not.toBe(secondLabel.id);
    });
  });

  describe('tab order', () => {
    it('keeps the option list to a single tab stop', () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.detectChanges();

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-ms__option',
      ) as NodeListOf<HTMLButtonElement>;
      expect(options.length).toBe(2);
      for (const option of options) {
        expect(option.tabIndex).toBe(-1);
      }
    });
  });

  describe('disabled options', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta', disabled: true },
        { id: 'c', name: 'Gamma' },
      ]);
      fixture.detectChanges();
    });

    it('ignores clicks on a disabled option', () => {
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-ms__option',
      ) as NodeListOf<HTMLButtonElement>;
      options[1].click();
      fixture.detectChanges();

      expect(component.value()).toEqual([]);
    });

    it('skips the disabled option when navigating with arrow keys', async () => {
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-ms__option',
      ) as NodeListOf<HTMLButtonElement>;
      options[0].focus();
      options[0].dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await fixture.whenStable();

      expect(document.activeElement).toBe(options[2]);
    });

    it('excludes disabled options from "select all"', () => {
      fixture.componentRef.setInput('showControls', true);
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      const buttons = fixture.nativeElement.querySelectorAll('.gog-ms__controls gog-button button');
      (buttons[0] as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(component.value()).toEqual(['a', 'c']);
    });
  });

  describe('select-all / clear', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('showControls', true);
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
    });

    it('selects every option via the "select all" control', () => {
      const buttons = fixture.nativeElement.querySelectorAll('.gog-ms__controls gog-button button');
      (buttons[0] as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(component.value()).toEqual(['a', 'b']);
    });

    it('clears the selection via the "clear" control', () => {
      const buttons = fixture.nativeElement.querySelectorAll('.gog-ms__controls gog-button button');
      (buttons[0] as HTMLButtonElement).click();
      fixture.detectChanges();
      (buttons[1] as HTMLButtonElement).click();
      fixture.detectChanges();

      expect(component.value()).toEqual([]);
    });
  });

  describe('controlsPosition', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('showControls', true);
    });

    it('renders the controls row before the options by default', () => {
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      const panel = fixture.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
      const controls = panel.querySelector('.gog-ms__controls') as HTMLElement;
      expect(controls.classList.contains('gog-ms__controls--bottom')).toBe(false);
      // DOCUMENT_POSITION_FOLLOWING on `.gog-ms__options` means controls comes first.
      const options = panel.querySelector('.gog-ms__options') as HTMLElement;
      expect(
        controls.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('renders the controls row after the options when set to bottom', () => {
      fixture.componentRef.setInput('controlsPosition', 'bottom');
      fixture.detectChanges();
      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();

      const panel = fixture.nativeElement.querySelector('[role="listbox"]') as HTMLElement;
      const controls = panel.querySelector('.gog-ms__controls') as HTMLElement;
      const options = panel.querySelector('.gog-ms__options') as HTMLElement;
      expect(controls.classList.contains('gog-ms__controls--bottom')).toBe(true);
      expect(
        controls.compareDocumentPosition(options) & Node.DOCUMENT_POSITION_PRECEDING,
      ).toBeTruthy();
    });
  });

  describe('keyboard navigation', () => {
    beforeEach(() => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
        { id: 'c', name: 'Gamma' },
      ]);
      fixture.detectChanges();
    });

    it('moves focus from the trigger into the option list with ArrowDown', async () => {
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      trigger.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-ms__option',
      ) as NodeListOf<HTMLButtonElement>;
      expect(document.activeElement).toBe(options[0]);
    });

    it('moves focus with ArrowDown/ArrowUp/Home/End across options', async () => {
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const options = fixture.nativeElement.querySelectorAll(
        '.gog-ms__option',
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
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const option = fixture.nativeElement.querySelector('.gog-ms__option') as HTMLButtonElement;
      option.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-ms__dropdown')).toBeNull();
      expect(document.activeElement).toBe(trigger);
    });

    // Prevented while open, so a gog-dialog around it leaves Escape for the next press.
    it('takes Escape from the trigger only while open', async () => {
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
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
      expect(fixture.nativeElement.querySelector('.gog-ms__dropdown')).toBeNull();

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

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.querySelectorAll('[role="listbox"]').length).toBe(1);
      expect(fixture.nativeElement.querySelector('.gog-ms__dropdown')).toBeNull();
    });

    it('applies the portal size modifier so the panel keeps its sizing outside the wrapper', async () => {
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('size', 'lg');
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.classList.contains('gog-ms__dropdown--portal')).toBe(true);
      expect(panel.classList.contains('gog-ms__dropdown--lg')).toBe(true);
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

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeTruthy();

      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(document.body.querySelector('[role="listbox"]')).toBeNull();
    });

    it('toggling an option from the portal updates the value', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const portalOption = document.body.querySelector(
        '[role="listbox"] .gog-ms__option',
      ) as HTMLButtonElement;
      portalOption.click();
      fixture.detectChanges();
      await fixture.whenStable();

      expect(component.value()).toEqual(['a']);
    });

    it('keeps the appended panel in step with the selection without re-attaching it', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.detectChanges();
      await fixture.whenStable();

      (fixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      (panel.querySelector('.gog-ms__option') as HTMLButtonElement).click();
      fixture.detectChanges();
      await fixture.whenStable();

      // Same panel element, updated in place: the overlay renders the component's own
      // template, so selection state propagates without any manual field syncing.
      expect(document.body.querySelector('[role="listbox"]')).toBe(panel);
      const options = panel.querySelectorAll('.gog-ms__option');
      expect(options[0].getAttribute('aria-selected')).toBe('true');
      expect(options[1].getAttribute('aria-selected')).toBe('false');
    });

    // Regression: the four panel-metrics tokens (optionGapToken, optionsPaddingToken,
    // panelMaxHeightToken, optionHeightToken) used to be overridden with the deprecated
    // --gog-ms-* names, which theme.css never declared as a real property — so
    // getComputedStyle always read '', and the panel's estimated height silently used the
    // hardcoded JS defaults (0, 0, 260, 40) regardless of what the real --gog-multiselect-*
    // tokens resolved to. Forcing 'up' with a huge availableSpace
    // makes resolveDropdownPlacement's `actualHeight` equal the raw estimate exactly, so the
    // rendered max-height is a direct readout of which token name was actually read:
    // rows = 2 options * 50px + 1 gap * 10px = 110; + 2 * 5px padding = 120. Reading the old
    // names instead would silently produce 80 (2 * 40 + 2 * 0) from the JS-side fallbacks.
    it('reads its own --gog-multiselect-* tokens for the panel-height estimate, not --gog-ms-*', async () => {
      fixture.componentRef.setInput('options', [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ]);
      fixture.componentRef.setInput('appendToBody', true);
      fixture.componentRef.setInput('dropdownDirection', 'up');
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      host.style.setProperty('--gog-multiselect-option-height', '50px');
      host.style.setProperty('--gog-multiselect-option-gap', '10px');
      host.style.setProperty('--gog-multiselect-options-padding', '5px');
      host.style.setProperty('--gog-multiselect-panel-max-height', '500px');

      const trigger = host.querySelector('.gog-ms') as HTMLElement;
      stubRect(trigger, { top: 1000, bottom: 1020, left: 20, width: 200 });

      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      expect(panel.style.maxHeight).toBe('120px');
    });

    /*
     * The row-height token is a seed, not a claim.
     *
     * `--gog-*-option-height` calls itself an estimate, and measured against a rendered row it is
     * wrong in all eleven shipped themes -- low in ten, by up to 8.38px a row. It is not
     * decorative: `estimatePanelHeight` multiplies it by the option count and the panel opens up
     * or down on the result, so a low estimate can place a panel below when it does not fit.
     *
     * The fix reads one real row a frame after the panel renders and re-places if the token
     * disagreed. This asserts the mechanism rather than a pixel: with the token deliberately far
     * from the rendered height, the panel's own cap has to follow the measurement.
     */
    it('re-places from a measured row when the height token disagrees', async () => {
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
      host.style.setProperty('--gog-multiselect-option-height', '20px');
      host.style.setProperty('--gog-multiselect-option-gap', '0px');
      host.style.setProperty('--gog-multiselect-options-padding', '0px');
      host.style.setProperty('--gog-multiselect-panel-max-height', '500px');

      const trigger = host.querySelector('.gog-ms') as HTMLElement;
      stubRect(trigger, { top: 1000, bottom: 1020, left: 20, width: 200 });

      trigger.click();
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = document.body.querySelector('[role="listbox"]') as HTMLElement;
      // Three rows at the token's 20px.
      expect(panel.style.maxHeight).toBe('60px');

      // A real row measures 44px. One frame later the placement has to agree with the row.
      for (const row of Array.from(document.body.querySelectorAll('.gog-ms__option'))) {
        stubRect(row, { height: 44, width: 200 });
      }
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      fixture.detectChanges();
      await fixture.whenStable();

      expect(panel.style.maxHeight).toBe('132px');
    });
  });

  /*
   * Windowing — see `docs/virtualization.md` iteration 3.
   *
   * Everything `gog-select`'s own suite covers is shared with this one through `GogDropdownBase`
   * and is not repeated here. What is specific is that this is the **only one of the three lists
   * that declares a row gap**, so it is the only one where a spacer, being a flex child, takes
   * that gap either side of itself.
   */
  describe('virtualize', () => {
    const manyOptions = Array.from({ length: 1000 }, (_, i) => ({ id: i, name: `Option ${i}` }));

    async function open(virtualize?: boolean): Promise<HTMLElement> {
      fixture.componentRef.setInput('options', manyOptions);
      if (virtualize !== undefined) fixture.componentRef.setInput('virtualize', virtualize);
      fixture.detectChanges();
      await fixture.whenStable();

      const host = fixture.nativeElement as HTMLElement;
      (host.querySelector('.gog-ms') as HTMLElement).click();
      fixture.detectChanges();
      await fixture.whenStable();
      return host;
    }

    const rows = (host: HTMLElement) =>
      Array.from(host.querySelectorAll<HTMLElement>('.gog-ms__option'));

    it('is off by default', async () => {
      const host = await open();

      expect(rows(host).length).toBe(1000);
      expect(host.querySelector('.gog-ms__spacer')).toBeNull();
    });

    it('renders a window and announces the whole list', async () => {
      const host = await open(true);
      const rendered = rows(host);

      expect(rendered.length).toBeLessThan(20);
      expect(rendered[0].getAttribute('aria-setsize')).toBe('1000');
      expect(rendered[0].getAttribute('aria-posinset')).toBe('1');
    });

    /*
     * The gap is why this component has its own case.
     *
     * With a 10px row gap, a spacer standing in for N rows must be N pitches *less one gap*: the
     * padding already accounts for every gap between the rows it replaces, and the flex column
     * then adds one more on the spacer's own side. Uncorrected the panel is two gaps too tall and
     * every row sits one gap below where its index says — a constant error, not an accumulating
     * one, which is exactly why it would survive a reading. At the shipped 4px it is not visible;
     * it is simply 4px wrong everywhere.
     */
    it('takes the row gap out of the spacer it puts either side of', async () => {
      const host = await open(true);

      const list = host.querySelector('.gog-ms__options') as HTMLElement;
      list.style.rowGap = '10px';
      for (const row of rows(host)) stubRect(row, { height: 30, width: 200 });
      await new Promise((resolve) => requestAnimationFrame(() => resolve(null)));
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = rows(host).length;
      const spacer = host.querySelector('.gog-ms__spacer') as HTMLElement;
      // A pitch of 40 (30 + 10) over 1000 rows, less the ones stamped, less one gap.
      expect(spacer.style.height).toBe(`${40000 - rendered * 40 - 10}px`);
    });
  });

  describe('ControlValueAccessor / Reactive Forms integration', () => {
    @Component({
      imports: [GogMultiselectComponent, ReactiveFormsModule],
      template: `
        <gog-multiselect
          [formControl]="control"
          [options]="options"
          errorMessage="Pick at least one"
          errorDisplay="auto"
        />
      `,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class MultiselectFormHostComponent {
      readonly control = new FormControl<(string | number)[]>([], {
        nonNullable: true,
        validators: Validators.required,
      });
      readonly options = [
        { id: 'a', name: 'Alpha' },
        { id: 'b', name: 'Beta' },
      ];
    }

    let hostFixture: ComponentFixture<MultiselectFormHostComponent>;
    let host: MultiselectFormHostComponent;

    beforeEach(async () => {
      hostFixture = TestBed.createComponent(MultiselectFormHostComponent);
      host = hostFixture.componentInstance;
      await hostFixture.whenStable();
    });

    it('applies values written to the FormControl', async () => {
      host.control.setValue(['b']);
      await hostFixture.whenStable();

      const value = hostFixture.nativeElement.querySelector('.gog-ms__value') as HTMLElement;
      expect(value.textContent?.trim()).toBe('Beta');
    });

    it('propagates toggles to the FormControl value', async () => {
      (hostFixture.nativeElement.querySelector('.gog-ms') as HTMLElement).click();
      await hostFixture.whenStable();

      (hostFixture.nativeElement.querySelector('.gog-ms__option') as HTMLButtonElement).click();
      await hostFixture.whenStable();

      expect(host.control.value).toEqual(['a']);
    });

    it('disables the trigger when the FormControl is disabled', async () => {
      host.control.disable();
      await hostFixture.whenStable();

      const trigger = hostFixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('tabindex')).toBe('-1');
      expect(trigger.getAttribute('aria-disabled')).toBe('true');
    });

    it('withholds the error until the control has been touched', async () => {
      expect(host.control.invalid).toBe(true);
      expect(hostFixture.nativeElement.querySelector('.gog-ms__error')).toBeNull();

      const trigger = hostFixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.click();
      await hostFixture.whenStable();
      trigger.click();
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-ms__error')?.textContent).toContain(
        'Pick at least one',
      );
    });
  });

  describe('errorDisplay', () => {
    // Default is 'manual', matching every other control in the library, even when a
    // FormControl happens to be attached.
    it('defaults to manual even with a FormControl attached, showing the error immediately', async () => {
      @Component({
        imports: [GogMultiselectComponent, ReactiveFormsModule],
        template: `
          <gog-multiselect
            [formControl]="control"
            [options]="options"
            errorMessage="Pick at least one"
          />
        `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class DefaultErrorDisplayHostComponent {
        readonly control = new FormControl<(string | number)[]>([], {
          nonNullable: true,
          validators: Validators.required,
        });
        readonly options = [{ id: 'a', name: 'Alpha' }];
      }

      const hostFixture = TestBed.createComponent(DefaultErrorDisplayHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.componentInstance.control.touched).toBe(false);
      expect(hostFixture.nativeElement.querySelector('.gog-ms__error')?.textContent).toContain(
        'Pick at least one',
      );
    });
  });

  describe('floatLabel', () => {
    it('defaults to none — no float-label markup, and the placeholder passes through unchanged', async () => {
      fixture.componentRef.setInput('label', 'Tags');
      fixture.componentRef.setInput('placeholder', 'Pick tags');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-ms__label--float')).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-ms__value')?.textContent.trim()).toBe(
        'Pick tags',
      );
    });

    it('renders the float label and hides the placeholder once a variant is set', async () => {
      fixture.componentRef.setInput('label', 'Tags');
      fixture.componentRef.setInput('placeholder', 'Pick tags');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      const floatLabel = fixture.nativeElement.querySelector(
        '.gog-ms__label--float',
      ) as HTMLElement;
      expect(floatLabel.textContent).toBe('Tags');
      expect(floatLabel.id).toBeTruthy();
      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      expect(trigger.getAttribute('aria-labelledby')).toBe(floatLabel.id);
      expect(fixture.nativeElement.querySelector('.gog-ms__value')?.textContent.trim()).toBe('');
    });

    it('instance floatLabel input wins over GOG_CONFIG.floatLabel.variant', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogMultiselectComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'over' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogMultiselectComponent);
      providedFixture.componentRef.setInput('label', 'Tags');
      providedFixture.componentRef.setInput('floatLabel', 'in');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-ms-wrapper').classList).toContain(
        'gog-ms-wrapper--float-in',
      );
    });

    it('falls back to GOG_CONFIG.floatLabel.variant when the instance input is unset', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogMultiselectComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'on' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogMultiselectComponent);
      providedFixture.componentRef.setInput('label', 'Tags');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-ms-wrapper').classList).toContain(
        'gog-ms-wrapper--float-on',
      );
    });

    it('marks the field as floated once a selection is made, even without focus', async () => {
      fixture.componentRef.setInput('label', 'Tags');
      fixture.componentRef.setInput('floatLabel', 'in');
      fixture.componentRef.setInput('options', [{ id: 'a', name: 'Alpha' }]);
      fixture.componentRef.setInput('value', ['a']);
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-ms-wrapper').classList).toContain(
        'gog-ms-wrapper--floated',
      );
    });

    it('marks the field as floated on focus and unfloats on blur when still empty', async () => {
      fixture.componentRef.setInput('label', 'Tags');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
      trigger.dispatchEvent(new Event('focus'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-ms-wrapper').classList).toContain(
        'gog-ms-wrapper--floated',
      );

      trigger.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-ms-wrapper').classList).not.toContain(
        'gog-ms-wrapper--floated',
      );
    });

    describe('floatLabelShowPlaceholder', () => {
      it('keeps the placeholder hidden at rest even when true, and reveals it once floated', async () => {
        fixture.componentRef.setInput('label', 'Tags');
        fixture.componentRef.setInput('placeholder', 'Pick tags');
        fixture.componentRef.setInput('floatLabel', 'in');
        fixture.componentRef.setInput('floatLabelShowPlaceholder', true);
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.gog-ms__value')?.textContent.trim()).toBe('');

        const trigger = fixture.nativeElement.querySelector('.gog-ms') as HTMLElement;
        trigger.dispatchEvent(new Event('focus'));
        await fixture.whenStable();

        expect(fixture.nativeElement.querySelector('.gog-ms__value')?.textContent.trim()).toBe(
          'Pick tags',
        );
      });
    });
  });
});

// One rule for the slot on every host, the gogAccordionChevron one: the library turns only its own
// chevron, and a custom template gets `open` to draw the state itself.
describe('GogMultiselectComponent — gogDropdownChevron', () => {
  @Component({
    imports: [GogMultiselectComponent, GogDropdownChevronDirective],
    template: `
      <gog-multiselect class="default" [options]="options" />
      <gog-multiselect class="custom" [options]="options">
        <ng-template gogDropdownChevron let-open>
          <span class="state">{{ open ? 'open' : 'closed' }}</span>
        </ng-template>
      </gog-multiselect>
    `,
  })
  class ChevronHost {
    readonly options = [{ id: 1, name: 'One' }];
  }

  let fixture: ComponentFixture<ChevronHost>;
  const part = (host: string, selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(
      `gog-multiselect.${host} ${selector}`,
    ) as HTMLElement;

  beforeEach(async () => {
    await TestBed.configureTestingModule({ imports: [ChevronHost] }).compileComponents();
    fixture = TestBed.createComponent(ChevronHost);
    fixture.detectChanges();
    await fixture.whenStable();
  });

  it('hands a custom chevron the open state, and does not turn it', async () => {
    expect(part('custom', '.state').textContent?.trim()).toBe('closed');
    part('custom', '.gog-ms').click();
    fixture.detectChanges();
    await fixture.whenStable();
    expect(part('custom', '.state').textContent?.trim()).toBe('open');
    expect(part('custom', '.gog-ms__arrow').classList.contains('gog-ms__arrow--up')).toBe(false);
  });

  it('turns its own default chevron when open', async () => {
    part('default', '.gog-ms').click();
    fixture.detectChanges();
    await fixture.whenStable();
    const arrow = part('default', '.gog-ms__arrow');
    expect(arrow.classList.contains('gog-ms__arrow--up')).toBe(true);
    expect(arrow.querySelector('gog-icon')?.innerHTML).toContain('m6 9 6 6 6-6');
  });
});

describe('GogMultiselectComponent — gogDropdownFilterEnd', () => {
  @Component({
    imports: [GogMultiselectComponent, GogDropdownFilterEndDirective],
    template: `<gog-multiselect
      [options]="options()"
      [filter]="filter()"
      [filterPosition]="position()"
    >
      <ng-template gogDropdownFilterEnd>
        <button type="button" class="turn" (click)="turn()">Turn</button>
      </ng-template>
    </gog-multiselect>`,
    changeDetection: ChangeDetectionStrategy.OnPush,
  })
  class Host {
    readonly filter = signal(true);
    readonly position = signal<'top' | 'bottom'>('top');
    readonly options = signal([
      { id: 1, name: 'One' },
      { id: 2, name: 'Two' },
    ]);
    readonly field = viewChild.required(GogMultiselectComponent);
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
      const row = host.querySelector('.gog-ms__filter--' + position)!;
      expect(row.firstElementChild!.tagName).toBe('INPUT');
      expect(row.lastElementChild!.querySelector('.turn')).not.toBeNull();
    }
  });

  it('leaves the panel open on a press, with the options in their new order', async () => {
    const { host, settle } = await open();
    host.querySelector<HTMLElement>('.turn')!.click();
    await settle();
    const rows = [...host.querySelectorAll('.gog-ms__option')].map((row) =>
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
    expect(host.querySelector('.gog-ms__dropdown')).toBeNull();
    expect(document.activeElement).not.toBe(document.body);
  });

  it('shows nothing without the search box', async () => {
    const { fixture, host, settle } = await open();
    fixture.componentInstance.filter.set(false);
    await settle();
    expect(host.querySelector('.turn')).toBeNull();
  });
});
