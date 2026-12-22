import { ChangeDetectionStrategy, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { GogSliderComponent } from './slider.component';

describe('GogSliderComponent', () => {
  let component: GogSliderComponent;
  let fixture: ComponentFixture<GogSliderComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogSliderComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GogSliderComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('valueFormat', () => {
    const euros = (value: number) => `€${value}`;
    const root = () => fixture.nativeElement as HTMLElement;

    it('writes the readout, the min/max labels and aria-valuetext through the format', async () => {
      fixture.componentRef.setInput('min', 0);
      fixture.componentRef.setInput('max', 500);
      fixture.componentRef.setInput('value', 40);
      fixture.componentRef.setInput('valueFormat', euros);
      fixture.detectChanges();
      await fixture.whenStable();
      expect(root().querySelector('.gog-slider__value')?.textContent?.trim()).toBe('€40');
      const labels = Array.from(root().querySelectorAll('.gog-slider__range-labels span'));
      expect(labels.map((el) => el.textContent?.trim())).toEqual(['€0', '€500']);
      const input = root().querySelector('input[type="range"]')!;
      expect(input.getAttribute('aria-valuetext')).toBe('€40');
      expect(input.getAttribute('aria-valuenow')).toBe('40');
      // The reserve is measured on the formatted endpoints: "€500" is four characters.
      expect(fixture.nativeElement.style.getPropertyValue('--value-chars')).toBe('4');
    });

    it('formats both ends of a range, and leaves aria-valuetext off without a format', async () => {
      fixture.componentRef.setInput('max', 500);
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('rangeValue', { start: 40, end: 120 });
      fixture.detectChanges();
      await fixture.whenStable();
      expect(root().querySelector('input[type="range"]')!.hasAttribute('aria-valuetext')).toBe(
        false,
      );
      fixture.componentRef.setInput('valueFormat', euros);
      fixture.detectChanges();
      expect(root().querySelector('.gog-slider__value')?.textContent?.trim()).toBe('€40 – €120');
      const inputs = Array.from(root().querySelectorAll('input[type="range"]'));
      expect(inputs.map((el) => el.getAttribute('aria-valuetext'))).toEqual(['€40', '€120']);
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

  it('should update value from the range input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '42';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.value()).toBe(42);
  });

  it('should support fractional steps', () => {
    fixture.componentRef.setInput('min', 0);
    fixture.componentRef.setInput('max', 1);
    fixture.componentRef.setInput('step', 0.25);
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = '0.75';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.value()).toBe(0.75);
  });

  it('should hide the thumb when requested', () => {
    fixture.componentRef.setInput('showThumb', false);
    fixture.detectChanges();

    expect(fixture.nativeElement.querySelector('.gog-slider__thumb')).toBeNull();
    expect(
      fixture.nativeElement
        .querySelector('.gog-slider')
        ?.classList.contains('gog-slider--thumb-hidden'),
    ).toBe(true);
  });

  describe('orientation', () => {
    it('defaults to horizontal, applying neither the vertical class nor aria-orientation', () => {
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(fixture.nativeElement.querySelector('.gog-slider--vertical')).toBeNull();
      expect(input.hasAttribute('aria-orientation')).toBe(false);
    });

    it('applies the vertical class and aria-orientation when set to vertical', () => {
      fixture.componentRef.setInput('orientation', 'vertical');
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(fixture.nativeElement.querySelector('.gog-slider--vertical')).toBeTruthy();
      expect(input.getAttribute('aria-orientation')).toBe('vertical');
    });

    it('still updates value from the range input when vertical', () => {
      fixture.componentRef.setInput('orientation', 'vertical');
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '33';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.value()).toBe(33);
    });
  });

  describe('clamping', () => {
    it('clamps writeValue (CVA) to the min/max range', () => {
      fixture.componentRef.setInput('min', 0);
      fixture.componentRef.setInput('max', 10);
      fixture.detectChanges();

      component.writeValue(999);
      fixture.detectChanges();
      expect(component.value()).toBe(10);

      component.writeValue(-999);
      fixture.detectChanges();
      expect(component.value()).toBe(0);
    });

    it('falls back to min when writeValue receives null/undefined', () => {
      fixture.componentRef.setInput('min', 5);
      fixture.componentRef.setInput('max', 10);
      fixture.detectChanges();

      component.writeValue(null as unknown as number);
      fixture.detectChanges();
      expect(component.value()).toBe(5);
    });

    it('clamps values typed directly into the native range input', () => {
      fixture.componentRef.setInput('min', 0);
      fixture.componentRef.setInput('max', 10);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '25';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.value()).toBe(10);
    });
  });

  describe('disabled', () => {
    it('disables the native range input via the disabled input', () => {
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });

    it('disables the native range input via CVA setDisabledState', () => {
      fixture.detectChanges();
      component.setDisabledState(true);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });
  });

  describe('errorMessage', () => {
    it('shows the error exactly as long as the consumer sets errorMessage, independent of the value', () => {
      fixture.componentRef.setInput('errorMessage', 'Out of range');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-slider__error')?.textContent).toContain(
        'Out of range',
      );

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '50';
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-slider__error')).toBeTruthy();

      fixture.componentRef.setInput('errorMessage', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-slider__error')).toBeNull();
    });
  });

  describe('range', () => {
    it('renders two thumbs and two native inputs instead of one', () => {
      fixture.componentRef.setInput('range', true);
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelectorAll('.gog-slider__thumb').length).toBe(2);
      expect(fixture.nativeElement.querySelectorAll('input[type="range"]').length).toBe(2);
    });

    it('defaults rangeValue to { start: 0, end: 100 }', () => {
      fixture.componentRef.setInput('range', true);
      fixture.detectChanges();

      expect(component.rangeValue()).toEqual({ start: 0, end: 100 });
    });

    it('updates start from the start input, leaving end untouched', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('min', 0);
      fixture.componentRef.setInput('max', 100);
      fixture.componentRef.setInput('rangeValue', { start: 10, end: 60 });
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      startInput.value = '30';
      startInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rangeValue()).toEqual({ start: 30, end: 60 });
    });

    it('updates end from the end input, leaving start untouched', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('rangeValue', { start: 10, end: 60 });
      fixture.detectChanges();

      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;
      endInput.value = '80';
      endInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rangeValue()).toEqual({ start: 10, end: 80 });
    });

    it("never lets the start thumb's value exceed the end thumb's", () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('rangeValue', { start: 10, end: 60 });
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      startInput.value = '90';
      startInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rangeValue().start).toBe(60);
    });

    it("never lets the end thumb's value drop below the start thumb's", () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('rangeValue', { start: 10, end: 60 });
      fixture.detectChanges();

      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;
      endInput.value = '5';
      endInput.dispatchEvent(new Event('input'));
      fixture.detectChanges();

      expect(component.rangeValue().end).toBe(10);
    });

    it('swaps a start > end value written externally (e.g. via writeValue)', () => {
      fixture.componentRef.setInput('range', true);
      fixture.detectChanges();

      component.writeValue({ start: 80, end: 20 });
      fixture.detectChanges();

      expect(component.rangeValue()).toEqual({ start: 20, end: 80 });
    });

    it('shows "start – end" as the displayed value', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('rangeValue', { start: 10, end: 60 });
      fixture.detectChanges();

      expect(fixture.nativeElement.querySelector('.gog-slider__value')?.textContent).toContain(
        '10 – 60',
      );
    });

    it('defaults start/end thumb aria-labels to Minimum/Maximum', () => {
      fixture.componentRef.setInput('range', true);
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;

      expect(startInput.getAttribute('aria-label')).toBe('Minimum');
      expect(endInput.getAttribute('aria-label')).toBe('Maximum');
    });

    it('prefixes the thumb names with ariaLabel when there is no label', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('ariaLabel', 'Price');
      fixture.detectChanges();

      const name = (selector: string) =>
        fixture.nativeElement.querySelector(selector).getAttribute('aria-label');
      expect(name('.gog-slider__input--start')).toBe('Price Minimum');
      expect(name('.gog-slider__input--end')).toBe('Price Maximum');

      // A visible label still wins over ariaLabel, as it does in single mode.
      fixture.componentRef.setInput('label', 'Budget');
      fixture.detectChanges();
      expect(name('.gog-slider__input--start')).toBe('Budget Minimum');
    });

    it('puts the start input on top only while the end thumb cannot move', () => {
      const startOnTop = () =>
        fixture.nativeElement
          .querySelector('.gog-slider')
          .classList.contains('gog-slider--start-on-top');
      fixture.componentRef.setInput('range', true);

      fixture.componentRef.setInput('rangeValue', { start: 20, end: 80 });
      fixture.detectChanges();
      expect(startOnTop()).toBe(false);

      // Met at max: the end thumb can go neither up nor below the start one.
      fixture.componentRef.setInput('rangeValue', { start: 100, end: 100 });
      fixture.detectChanges();
      expect(startOnTop()).toBe(true);

      // Met anywhere else: the end thumb can still go up, so it keeps the pointer.
      fixture.componentRef.setInput('rangeValue', { start: 50, end: 50 });
      fixture.detectChanges();
      expect(startOnTop()).toBe(false);

      fixture.componentRef.setInput('endDisabled', true);
      fixture.detectChanges();
      expect(startOnTop()).toBe(true);
    });
  });

  describe('range: one-sided disable', () => {
    it('startDisabled disables only the start input, leaving end interactive', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('startDisabled', true);
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;

      expect(startInput.disabled).toBe(true);
      expect(endInput.disabled).toBe(false);
    });

    it('endDisabled disables only the end input, leaving start interactive', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('endDisabled', true);
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;

      expect(startInput.disabled).toBe(false);
      expect(endInput.disabled).toBe(true);
    });

    it('marks only the disabled thumb with gog-slider__thumb--disabled', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('startDisabled', true);
      fixture.detectChanges();

      const thumbs = fixture.nativeElement.querySelectorAll('.gog-slider__thumb');
      expect(thumbs[0].classList.contains('gog-slider__thumb--disabled')).toBe(true);
      expect(thumbs[1].classList.contains('gog-slider__thumb--disabled')).toBe(false);
    });

    it('does not apply the whole-control disabled class when only one side is disabled', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('startDisabled', true);
      fixture.detectChanges();

      expect(
        fixture.nativeElement
          .querySelector('.gog-slider')
          ?.classList.contains('gog-slider--disabled'),
      ).toBe(false);
    });

    it('applies the whole-control disabled class once both sides are disabled', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('startDisabled', true);
      fixture.componentRef.setInput('endDisabled', true);
      fixture.detectChanges();

      expect(
        fixture.nativeElement
          .querySelector('.gog-slider')
          ?.classList.contains('gog-slider--disabled'),
      ).toBe(true);
    });

    it('disabled still disables both thumbs together, same as before startDisabled/endDisabled existed', () => {
      fixture.componentRef.setInput('range', true);
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();

      const startInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--start',
      ) as HTMLInputElement;
      const endInput = fixture.nativeElement.querySelector(
        '.gog-slider__input--end',
      ) as HTMLInputElement;

      expect(startInput.disabled).toBe(true);
      expect(endInput.disabled).toBe(true);
      expect(
        fixture.nativeElement
          .querySelector('.gog-slider')
          ?.classList.contains('gog-slider--disabled'),
      ).toBe(true);
    });
  });

  describe('ControlValueAccessor / Reactive Forms integration', () => {
    @Component({
      imports: [GogSliderComponent, ReactiveFormsModule],
      template: `<gog-slider
        [formControl]="control"
        [min]="0"
        [max]="10"
        errorMessage="Out of range"
      />`,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class SliderFormHostComponent {
      readonly control = new FormControl(0, { nonNullable: true, validators: Validators.min(1) });
    }

    it('propagates input changes to the FormControl value', async () => {
      const hostFixture = TestBed.createComponent(SliderFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '5';
      input.dispatchEvent(new Event('input'));
      await hostFixture.whenStable();

      expect(host.control.value).toBe(5);
    });

    it('carries a { start, end } pair both ways in range mode', async () => {
      // The range JSDoc and AGENTS.md once said a form control was ignored in range mode. It
      // never was: writeValue fills rangeValue, and either thumb reports the pair back.
      @Component({
        imports: [GogSliderComponent, ReactiveFormsModule],
        template: `<gog-slider [formControl]="control" [range]="true" [min]="0" [max]="100" />`,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class RangeFormHostComponent {
        readonly control = new FormControl({ start: 20, end: 80 }, { nonNullable: true });
      }

      const hostFixture = TestBed.createComponent(RangeFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      const [start, end] = Array.from(
        hostFixture.nativeElement.querySelectorAll('input[type="range"]'),
      ) as HTMLInputElement[];
      expect([start.value, end.value]).toEqual(['20', '80']);

      host.control.setValue({ start: 30, end: 70 });
      await hostFixture.whenStable();
      expect([start.value, end.value]).toEqual(['30', '70']);

      end.value = '90';
      end.dispatchEvent(new Event('input'));
      await hostFixture.whenStable();
      expect(host.control.value).toEqual({ start: 30, end: 90 });
    });

    it('defaults to manual, showing the error immediately despite an untouched FormControl', async () => {
      const hostFixture = TestBed.createComponent(SliderFormHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.componentInstance.control.touched).toBe(false);
      expect(hostFixture.nativeElement.querySelector('.gog-slider__error')?.textContent).toContain(
        'Out of range',
      );
    });

    it('withholds the error until touched when errorDisplay is auto', async () => {
      @Component({
        imports: [GogSliderComponent, ReactiveFormsModule],
        template: `
          <gog-slider
            [formControl]="control"
            [min]="0"
            [max]="10"
            errorMessage="Out of range"
            errorDisplay="auto"
          />
        `,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class AutoErrorDisplayHostComponent {
        readonly control = new FormControl(0, { nonNullable: true, validators: Validators.min(1) });
      }

      const hostFixture = TestBed.createComponent(AutoErrorDisplayHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-slider__error')).toBeNull();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.dispatchEvent(new Event('blur'));
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-slider__error')?.textContent).toContain(
        'Out of range',
      );
    });
  });
});
