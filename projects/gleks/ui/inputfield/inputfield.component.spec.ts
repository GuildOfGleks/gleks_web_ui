import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import {
  GogInputAddonEndDirective,
  GogInputAddonStartDirective,
  GogInputfieldComponent,
} from './inputfield.component';
import { GOG_CONFIG } from '@guildofgleks/ui/shared';

describe('GogInputfieldComponent', () => {
  let component: GogInputfieldComponent;
  let fixture: ComponentFixture<GogInputfieldComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogInputfieldComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GogInputfieldComponent);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  describe('ariaLabel', () => {
    const name = () =>
      (fixture.nativeElement as HTMLElement).querySelector('input')!.getAttribute('aria-label');

    it('names the native field when there is no visible label', async () => {
      expect(name()).toBeNull();
      fixture.componentRef.setInput('ariaLabel', 'Search orders');
      await fixture.whenStable();
      expect(name()).toBe('Search orders');
    });

    it('gives way to a visible label, so the two cannot disagree', async () => {
      fixture.componentRef.setInput('ariaLabel', 'Search orders');
      fixture.componentRef.setInput('label', 'Orders');
      await fixture.whenStable();
      expect(name()).toBeNull();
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

  it('should update value from the native input', () => {
    fixture.detectChanges();

    const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
    input.value = 'hello';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(component.value()).toBe('hello');
  });

  describe('errorMessage', () => {
    it('shows the error as soon as errorMessage is non-empty, even with a value present', () => {
      fixture.componentRef.setInput('value', 'not-an-email');
      fixture.componentRef.setInput('errorMessage', 'Email is invalid');
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      const error = fixture.nativeElement.querySelector('.gog-input__error') as HTMLElement;
      expect(input.classList.contains('gog-input__field--error')).toBe(true);
      expect(input.getAttribute('aria-invalid')).toBe('true');
      expect(error?.textContent).toContain('Email is invalid');
    });

    it('hides the error only when the consumer clears errorMessage', () => {
      fixture.componentRef.setInput('errorMessage', 'Required');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-input__error')).toBeTruthy();

      fixture.componentRef.setInput('errorMessage', '');
      fixture.detectChanges();
      expect(fixture.nativeElement.querySelector('.gog-input__error')).toBeNull();
    });
  });

  // Since 21.5.0 `iconStart`/`iconEnd` are decorative only — an interactive leading or
  // trailing control is a projected `gogInputAddonStart`/`gogInputAddonEnd` button, which
  // carries its own handler and label. The only action button the component still renders
  // for itself is the password toggle (covered under 'password').
  describe('icon slots', () => {
    it('renders a non-interactive span for a leading icon name', () => {
      fixture.componentRef.setInput('iconStart', 'check');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.gog-input__icon--start.gog-input__icon--action'),
      ).toBeNull();
      const icon = fixture.nativeElement.querySelector('.gog-input__icon--start');
      expect(icon).toBeTruthy();
      expect(icon.getAttribute('aria-hidden')).toBe('true');
    });

    it('renders a non-interactive span for a trailing icon name', () => {
      fixture.componentRef.setInput('iconEnd', 'check');
      fixture.detectChanges();

      expect(
        fixture.nativeElement.querySelector('.gog-input__icon--end.gog-input__icon--action'),
      ).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-input__icon--end')).toBeTruthy();
    });
  });

  describe('password field end slot', () => {
    const toggle = () =>
      fixture.nativeElement.querySelector('[data-gog-part="password-toggle"]') as HTMLButtonElement;

    it('renders iconEnd beside the reveal toggle instead of dropping it', async () => {
      fixture.componentRef.setInput('type', 'password');
      fixture.componentRef.setInput('iconEnd', 'star');
      await fixture.whenStable();

      const companion = fixture.nativeElement.querySelector('.gog-input__icon--beside-toggle');
      expect(companion?.querySelector('svg')?.classList).toContain('lucide-star');
      expect(companion?.getAttribute('aria-hidden')).toBe('true');
      expect(toggle().getAttribute('aria-label')).toBe('Show password');
      expect(
        fixture.nativeElement
          .querySelector('.gog-input-wrapper')
          .classList.contains('gog-input-wrapper--toggle-pair'),
      ).toBe(true);
    });

    it('keeps the lone toggle unpaired when there is nothing beside it', async () => {
      fixture.componentRef.setInput('type', 'password');
      await fixture.whenStable();

      expect(toggle()).toBeTruthy();
      expect(fixture.nativeElement.querySelector('.gog-input__icon--beside-toggle')).toBeNull();
      expect(
        fixture.nativeElement
          .querySelector('.gog-input-wrapper')
          .classList.contains('gog-input-wrapper--toggle-pair'),
      ).toBe(false);
    });

    it('does not mark iconEnd as beside a toggle on a text field', async () => {
      fixture.componentRef.setInput('iconEnd', 'star');
      await fixture.whenStable();

      expect(toggle()).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-input__icon--beside-toggle')).toBeNull();
    });

    it('swaps the toggle icon and label when pressed', async () => {
      fixture.componentRef.setInput('type', 'password');
      await fixture.whenStable();

      toggle().click();
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('input').type).toBe('text');
      expect(toggle().getAttribute('aria-label')).toBe('Hide password');
      expect(toggle().querySelector('svg')?.classList).toContain('lucide-eye-off-icon');
    });
  });

  describe('number field end slot', () => {
    const wrapperHas = (cls: string) =>
      fixture.nativeElement.querySelector('.gog-input-wrapper').classList.contains(cls);
    const companion = () => fixture.nativeElement.querySelector('.gog-input__icon--beside-spin');

    beforeEach(() => {
      fixture.componentRef.setInput('type', 'number');
      fixture.componentRef.setInput('iconEnd', 'star');
    });

    it('renders iconEnd beside the stepper instead of dropping it', async () => {
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input__spin')).toBeTruthy();
      expect(companion()?.querySelector('svg')?.classList).toContain('lucide-star');
      expect(wrapperHas('gog-input-wrapper--spin-pair')).toBe(true);
    });

    it('lets the clear button take the place of iconEnd while there is a value', async () => {
      fixture.componentRef.setInput('clearable', true);
      fixture.componentRef.setInput('value', '5');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input__clear')).toBeTruthy();
      expect(companion()).toBeNull();
      expect(wrapperHas('gog-input-wrapper--spin-clear')).toBe(true);
      expect(wrapperHas('gog-input-wrapper--spin-pair')).toBe(false);
    });

    it('puts iconEnd back in the plain end slot when the stepper is off', async () => {
      fixture.componentRef.setInput('showSpinButtons', false);
      await fixture.whenStable();

      expect(companion()).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-input__icon--end')).toBeTruthy();
      expect(wrapperHas('gog-input-wrapper--spin-pair')).toBe(false);
    });
  });

  describe('data-gog-part hooks', () => {
    const part = (name: string) =>
      fixture.nativeElement.querySelector(`[data-gog-part="${name}"]`) as HTMLButtonElement | null;

    it('marks the stepper buttons', async () => {
      fixture.componentRef.setInput('type', 'number');
      await fixture.whenStable();

      expect(part('increment')?.classList).toContain('gog-input__spin-btn--up');
      expect(part('decrement')?.classList).toContain('gog-input__spin-btn--down');
    });

    it('marks the clear button', async () => {
      fixture.componentRef.setInput('clearable', true);
      fixture.componentRef.setInput('value', 'text');
      await fixture.whenStable();

      expect(part('clear')?.getAttribute('aria-label')).toBe('Clear');
    });
  });

  describe('autocomplete default', () => {
    it('defaults to current-password for password fields', () => {
      fixture.componentRef.setInput('type', 'password');
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.autocomplete).toBe('current-password');
    });

    it('defaults to off for non-password fields', () => {
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.autocomplete).toBe('off');
    });

    it('respects an explicit autocomplete value', () => {
      fixture.componentRef.setInput('type', 'password');
      fixture.componentRef.setInput('autocomplete', 'new-password');
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.autocomplete).toBe('new-password');
    });
  });

  describe('disabled via ControlValueAccessor', () => {
    it('disables the native input when setDisabledState(true) is called', () => {
      fixture.detectChanges();
      component.setDisabledState(true);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });

    it('re-enables the input when setDisabledState(false) is called', () => {
      fixture.detectChanges();
      component.setDisabledState(true);
      fixture.detectChanges();
      component.setDisabledState(false);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.disabled).toBe(false);
    });

    it('stays disabled when the disabled input is true regardless of CVA state', () => {
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();
      component.setDisabledState(false);
      fixture.detectChanges();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.disabled).toBe(true);
    });

    // The whole field dims, label and icons included, so the state sits on the wrapper.
    it('marks the wrapper disabled, from the input and from the form control alike', () => {
      const wrapper = () =>
        fixture.nativeElement.querySelector('.gog-input-wrapper') as HTMLElement;
      fixture.detectChanges();
      expect(wrapper().classList.contains('gog-input-wrapper--disabled')).toBe(false);

      component.setDisabledState(true);
      fixture.detectChanges();
      expect(wrapper().classList.contains('gog-input-wrapper--disabled')).toBe(true);

      component.setDisabledState(false);
      fixture.componentRef.setInput('disabled', true);
      fixture.detectChanges();
      expect(wrapper().classList.contains('gog-input-wrapper--disabled')).toBe(true);
    });
  });

  describe('ControlValueAccessor / Reactive Forms integration', () => {
    @Component({
      imports: [GogInputfieldComponent, ReactiveFormsModule],
      template: `<gog-inputfield [formControl]="control" errorMessage="Required" />`,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class InputfieldFormHostComponent {
      readonly control = new FormControl('', {
        nonNullable: true,
        validators: Validators.required,
      });
    }

    it('propagates typing to the FormControl value', async () => {
      const hostFixture = TestBed.createComponent(InputfieldFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = 'hello';
      input.dispatchEvent(new Event('input'));
      await hostFixture.whenStable();

      expect(host.control.value).toBe('hello');
    });

    it('marks the FormControl as touched on blur', async () => {
      const hostFixture = TestBed.createComponent(InputfieldFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      expect(host.control.touched).toBe(false);

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.dispatchEvent(new Event('blur'));
      await hostFixture.whenStable();

      expect(host.control.touched).toBe(true);
    });

    it('defaults to manual, showing the error immediately despite an untouched FormControl', async () => {
      const hostFixture = TestBed.createComponent(InputfieldFormHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.componentInstance.control.touched).toBe(false);
      expect(hostFixture.nativeElement.querySelector('.gog-input__error')?.textContent).toContain(
        'Required',
      );
    });

    it('withholds the error until touched when errorDisplay is auto', async () => {
      @Component({
        imports: [GogInputfieldComponent, ReactiveFormsModule],
        template: `<gog-inputfield
          [formControl]="control"
          errorMessage="Required"
          errorDisplay="auto"
        />`,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class AutoErrorDisplayHostComponent {
        readonly control = new FormControl('', {
          nonNullable: true,
          validators: Validators.required,
        });
      }

      const hostFixture = TestBed.createComponent(AutoErrorDisplayHostComponent);
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-input__error')).toBeNull();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.dispatchEvent(new Event('blur'));
      await hostFixture.whenStable();

      expect(hostFixture.nativeElement.querySelector('.gog-input__error')?.textContent).toContain(
        'Required',
      );
    });
  });

  describe('type="number"', () => {
    @Component({
      imports: [GogInputfieldComponent, ReactiveFormsModule],
      template: `<gog-inputfield
        type="number"
        [min]="1"
        [max]="10"
        [step]="1"
        [formControl]="control"
      />`,
      changeDetection: ChangeDetectionStrategy.OnPush,
    })
    class NumberInputfieldFormHostComponent {
      readonly control = new FormControl<number | null>(5, { nonNullable: false });
    }

    it('renders a native number input with min/max/step attributes', async () => {
      const hostFixture = TestBed.createComponent(NumberInputfieldFormHostComponent);
      await hostFixture.whenStable();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('number');
      expect(input.min).toBe('1');
      expect(input.max).toBe('10');
      expect(input.step).toBe('1');
      expect(input.value).toBe('5');
    });

    it('propagates typing to the FormControl as a number, not a string', async () => {
      const hostFixture = TestBed.createComponent(NumberInputfieldFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '7';
      input.dispatchEvent(new Event('input'));
      await hostFixture.whenStable();

      expect(host.control.value).toBe(7);
      expect(typeof host.control.value).toBe('number');
    });

    it('propagates an empty field as null', async () => {
      const hostFixture = TestBed.createComponent(NumberInputfieldFormHostComponent);
      const host = hostFixture.componentInstance;
      await hostFixture.whenStable();

      const input = hostFixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.value = '';
      input.dispatchEvent(new Event('input'));
      await hostFixture.whenStable();

      expect(host.control.value).toBeNull();
    });

    describe('spin buttons', () => {
      function spinButtons(root: HTMLElement): { up: HTMLButtonElement; down: HTMLButtonElement } {
        return {
          up: root.querySelector('.gog-input__spin-btn--up')!,
          down: root.querySelector('.gog-input__spin-btn--down')!,
        };
      }

      it('should render by default and step the FormControl by `step`', async () => {
        const hostFixture = TestBed.createComponent(NumberInputfieldFormHostComponent);
        const host = hostFixture.componentInstance;
        await hostFixture.whenStable();

        const { up, down } = spinButtons(hostFixture.nativeElement);
        expect(up).toBeTruthy();
        expect(down).toBeTruthy();

        up.click();
        expect(host.control.value).toBe(6);

        down.click();
        down.click();
        expect(host.control.value).toBe(4);
      });

      it('should clamp to min/max and disable the button at the boundary', async () => {
        const hostFixture = TestBed.createComponent(NumberInputfieldFormHostComponent);
        const host = hostFixture.componentInstance;
        host.control.setValue(10);
        await hostFixture.whenStable();
        hostFixture.detectChanges();

        const { up, down } = spinButtons(hostFixture.nativeElement);
        expect(up.disabled).toBe(true);

        up.click();
        expect(host.control.value).toBe(10);

        host.control.setValue(1);
        await hostFixture.whenStable();
        hostFixture.detectChanges();
        expect(down.disabled).toBe(true);

        down.click();
        expect(host.control.value).toBe(1);
      });

      it('should step from 0 when the field starts empty and has no min', async () => {
        fixture.componentRef.setInput('type', 'number');
        fixture.detectChanges();

        const { up } = spinButtons(fixture.nativeElement);
        up.click();
        fixture.detectChanges();

        expect(fixture.nativeElement.querySelector('input').value).toBe('1');
      });

      it('should keep focus on the field instead of moving it to the button', () => {
        fixture.componentRef.setInput('type', 'number');
        fixture.detectChanges();

        const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        input.focus();

        const { up } = spinButtons(fixture.nativeElement);
        const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
        up.dispatchEvent(event);

        expect(event.defaultPrevented).toBe(true);
      });

      it('should hide the native spin glyphs on the input regardless of showSpinButtons', () => {
        fixture.componentRef.setInput('type', 'number');
        fixture.componentRef.setInput('showSpinButtons', false);
        fixture.detectChanges();

        const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(input.classList.contains('gog-input__field--spin-hidden')).toBe(true);
      });

      it('should render neither button when switched off', () => {
        fixture.componentRef.setInput('type', 'number');
        fixture.componentRef.setInput('showSpinButtons', false);
        fixture.detectChanges();

        const { up, down } = spinButtons(fixture.nativeElement);
        expect(up).toBeNull();
        expect(down).toBeNull();
      });

      it('should fall back to GOG_CONFIG.inputfield.showSpinButtons when unset', async () => {
        TestBed.resetTestingModule();
        await TestBed.configureTestingModule({
          imports: [GogInputfieldComponent],
          providers: [
            { provide: GOG_CONFIG, useValue: { inputfield: { showSpinButtons: false } } },
          ],
        }).compileComponents();

        const configFixture = TestBed.createComponent(GogInputfieldComponent);
        configFixture.componentRef.setInput('type', 'number');
        await configFixture.whenStable();
        configFixture.detectChanges();

        const { up, down } = spinButtons(configFixture.nativeElement);
        expect(up).toBeNull();
        expect(down).toBeNull();
      });
    });
  });

  describe('type="date"', () => {
    it('renders a native date input', async () => {
      fixture.componentRef.setInput('type', 'date');
      fixture.componentRef.setInput('value', '2026-07-04');
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.type).toBe('date');
      expect(input.value).toBe('2026-07-04');
    });
  });

  describe('floatLabel', () => {
    it('defaults to none — no float-label markup, and placeholder passes through unchanged', async () => {
      fixture.componentRef.setInput('label', 'Email');
      fixture.componentRef.setInput('placeholder', 'you@example.com');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input__label--float')).toBeNull();
      expect(fixture.nativeElement.querySelector('.gog-input__label')?.textContent).toBe('Email');
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.placeholder).toBe('you@example.com');
    });

    it('renders the float label and hides the placeholder once a variant is set', async () => {
      fixture.componentRef.setInput('label', 'Email');
      fixture.componentRef.setInput('placeholder', 'you@example.com');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input__label--float')?.textContent).toBe(
        'Email',
      );
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.placeholder).toBe('');
      expect(fixture.nativeElement.querySelector('.gog-input-wrapper').classList).not.toContain(
        'gog-input-wrapper--floated',
      );
    });

    it('instance floatLabel input wins over GOG_CONFIG.floatLabel.variant', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogInputfieldComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'over' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogInputfieldComponent);
      providedFixture.componentRef.setInput('label', 'Email');
      providedFixture.componentRef.setInput('floatLabel', 'in');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-input-wrapper').classList).toContain(
        'gog-input-wrapper--float-in',
      );
    });

    it('falls back to GOG_CONFIG.floatLabel.variant when the instance input is unset', async () => {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogInputfieldComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { floatLabel: { variant: 'on' } } }],
      }).compileComponents();

      const providedFixture = TestBed.createComponent(GogInputfieldComponent);
      providedFixture.componentRef.setInput('label', 'Email');
      await providedFixture.whenStable();

      expect(providedFixture.nativeElement.querySelector('.gog-input-wrapper').classList).toContain(
        'gog-input-wrapper--float-on',
      );
    });

    it('marks the field as floated once it has a value, even without focus', async () => {
      fixture.componentRef.setInput('label', 'Email');
      fixture.componentRef.setInput('floatLabel', 'in');
      fixture.componentRef.setInput('value', 'a@b.com');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input-wrapper').classList).toContain(
        'gog-input-wrapper--floated',
      );
    });

    it('marks the field as floated on focus and unfloats on blur when still empty', async () => {
      fixture.componentRef.setInput('label', 'Email');
      fixture.componentRef.setInput('floatLabel', 'in');
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      input.dispatchEvent(new Event('focus'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input-wrapper').classList).toContain(
        'gog-input-wrapper--floated',
      );

      input.dispatchEvent(new Event('blur'));
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input-wrapper').classList).not.toContain(
        'gog-input-wrapper--floated',
      );
    });

    describe('floatLabelShowPlaceholder', () => {
      it('keeps the placeholder hidden at rest even when true, and reveals it once floated', async () => {
        fixture.componentRef.setInput('label', 'Email');
        fixture.componentRef.setInput('placeholder', 'you@example.com');
        fixture.componentRef.setInput('floatLabel', 'in');
        fixture.componentRef.setInput('floatLabelShowPlaceholder', true);
        await fixture.whenStable();

        const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
        expect(input.placeholder).toBe('');

        input.dispatchEvent(new Event('focus'));
        await fixture.whenStable();
        expect(input.placeholder).toBe('you@example.com');
      });
    });
  });

  describe('generated id', () => {
    it('labels the field with a generated id when inputId is not supplied', async () => {
      fixture.componentRef.setInput('label', 'Email');
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      const label = fixture.nativeElement.querySelector('label') as HTMLLabelElement;

      expect(input.id).toMatch(/^gog-input-\d+$/);
      expect(label.getAttribute('for')).toBe(input.id);
    });

    it('lets an explicit inputId win', async () => {
      fixture.componentRef.setInput('label', 'Email');
      fixture.componentRef.setInput('inputId', 'my-email');
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.id).toBe('my-email');
      expect(fixture.nativeElement.querySelector('label')?.getAttribute('for')).toBe('my-email');
    });

    it('gives two instances different ids', async () => {
      const second = TestBed.createComponent(GogInputfieldComponent);
      await second.whenStable();
      fixture.detectChanges();
      second.detectChanges();

      const first = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      const other = second.nativeElement.querySelector('input') as HTMLInputElement;
      expect(first.id).not.toBe(other.id);
    });

    it('points aria-describedby at the rendered error, with no inputId set', async () => {
      fixture.componentRef.setInput('errorMessage', 'Required');
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      const error = fixture.nativeElement.querySelector('.gog-input__error') as HTMLElement;

      expect(error.id).toBe(input.id + '-error');
      expect(input.getAttribute('aria-describedby')).toBe(error.id);
    });

    it('drops aria-describedby when no error is rendered', async () => {
      await fixture.whenStable();
      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.getAttribute('aria-describedby')).toBeNull();
    });
  });

  describe('native attributes', () => {
    it('forwards readonly, maxlength, minlength, pattern, inputmode and spellcheck', async () => {
      fixture.componentRef.setInput('readonly', true);
      fixture.componentRef.setInput('maxlength', 10);
      fixture.componentRef.setInput('minlength', 2);
      fixture.componentRef.setInput('pattern', '[0-9]+');
      fixture.componentRef.setInput('inputMode', 'numeric');
      fixture.componentRef.setInput('spellcheck', false);
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.readOnly).toBe(true);
      expect(input.getAttribute('maxlength')).toBe('10');
      expect(input.getAttribute('minlength')).toBe('2');
      expect(input.getAttribute('pattern')).toBe('[0-9]+');
      expect(input.getAttribute('inputmode')).toBe('numeric');
      expect(input.getAttribute('spellcheck')).toBe('false');
    });

    it('leaves every optional attribute off by default', async () => {
      await fixture.whenStable();

      const input = fixture.nativeElement.querySelector('input') as HTMLInputElement;
      expect(input.readOnly).toBe(false);
      expect(input.getAttribute('maxlength')).toBeNull();
      expect(input.getAttribute('minlength')).toBeNull();
      expect(input.getAttribute('pattern')).toBeNull();
      expect(input.getAttribute('inputmode')).toBeNull();
      expect(input.getAttribute('spellcheck')).toBeNull();
    });

    it('accepts the widened type list', async () => {
      fixture.componentRef.setInput('type', 'tel');
      await fixture.whenStable();

      expect((fixture.nativeElement.querySelector('input') as HTMLInputElement).type).toBe('tel');
    });

    it('hides the clear button while readonly', async () => {
      fixture.componentRef.setInput('clearable', true);
      fixture.componentRef.setInput('value', 'text');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input__clear')).toBeTruthy();

      fixture.componentRef.setInput('readonly', true);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input__clear')).toBeNull();
    });

    it('hides the number spin buttons while readonly', async () => {
      fixture.componentRef.setInput('type', 'number');
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input__spin')).toBeTruthy();

      fixture.componentRef.setInput('readonly', true);
      await fixture.whenStable();
      expect(fixture.nativeElement.querySelector('.gog-input__spin')).toBeNull();
    });
  });

  describe('clear button and forms', () => {
    it('writes null to a number control, matching what emptying the field by hand writes', async () => {
      const control = new FormControl<number | null>(5);

      // `showSpinButtons` off because the spin buttons and the clear button share the field's
      // end slot, and the spin buttons win that branch — a number field only ever offers a
      // clear button with them switched off.
      @Component({
        imports: [GogInputfieldComponent, ReactiveFormsModule],
        template: `<gog-inputfield
          type="number"
          [clearable]="true"
          [showSpinButtons]="false"
          [formControl]="control"
        />`,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class NumberHost {
        readonly control = control;
      }

      const host = TestBed.createComponent(NumberHost);
      await host.whenStable();
      host.detectChanges();

      const clear = host.nativeElement.querySelector('.gog-input__clear') as HTMLButtonElement;
      clear.click();
      await host.whenStable();

      expect(control.value).toBeNull();
    });

    it('writes an empty string to a text control', async () => {
      const control = new FormControl<string | null>('hello');

      @Component({
        imports: [GogInputfieldComponent, ReactiveFormsModule],
        template: '<gog-inputfield [clearable]="true" [formControl]="control" />',
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class TextHost {
        readonly control = control;
      }

      const host = TestBed.createComponent(TextHost);
      await host.whenStable();
      host.detectChanges();

      (host.nativeElement.querySelector('.gog-input__clear') as HTMLButtonElement).click();
      await host.whenStable();

      expect(control.value).toBe('');
    });
  });

  describe('labels', () => {
    async function configuredFixture(labels: Record<string, string>) {
      TestBed.resetTestingModule();
      await TestBed.configureTestingModule({
        imports: [GogInputfieldComponent],
        providers: [{ provide: GOG_CONFIG, useValue: { labels } }],
      }).compileComponents();

      const configured = TestBed.createComponent(GogInputfieldComponent);
      configured.componentRef.setInput('clearable', true);
      configured.componentRef.setInput('value', 'text');
      return configured;
    }

    it('takes the clear button name from GOG_CONFIG.labels', async () => {
      const configured = await configuredFixture({ clear: 'Wipe' });
      await configured.whenStable();

      expect(
        configured.nativeElement.querySelector('.gog-input__clear')?.getAttribute('aria-label'),
      ).toBe('Wipe');
    });

    it('lets the instance input win over the configured label', async () => {
      const configured = await configuredFixture({ clear: 'Wipe' });
      configured.componentRef.setInput('clearAriaLabel', 'Erase');
      await configured.whenStable();

      expect(
        configured.nativeElement.querySelector('.gog-input__clear')?.getAttribute('aria-label'),
      ).toBe('Erase');
    });
  });

  describe('clear button on a number field', () => {
    /** Both affordances live in the field's end slot; before 21.3.2 the stepper won outright. */
    it('shows the stepper and the clear button together once there is a value', async () => {
      fixture.componentRef.setInput('type', 'number');
      fixture.componentRef.setInput('clearable', true);
      await fixture.whenStable();

      // Nothing to clear yet — the stepper is alone in the slot.
      expect(fixture.nativeElement.querySelector('.gog-input__spin')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('.gog-input__clear')).toBeNull();
      expect(
        fixture.nativeElement
          .querySelector('.gog-input-wrapper')
          .classList.contains('gog-input-wrapper--spin-clear'),
      ).toBe(false);

      fixture.componentRef.setInput('value', '42');
      await fixture.whenStable();

      expect(fixture.nativeElement.querySelector('.gog-input__spin')).toBeTruthy();
      expect(fixture.nativeElement.querySelector('.gog-input__clear')).toBeTruthy();
      expect(
        fixture.nativeElement
          .querySelector('.gog-input-wrapper')
          .classList.contains('gog-input-wrapper--spin-clear'),
      ).toBe(true);
    });

    it('clears to null and drops back to the stepper alone', async () => {
      const control = new FormControl<number | null>(7);

      @Component({
        imports: [GogInputfieldComponent, ReactiveFormsModule],
        template: '<gog-inputfield type="number" [clearable]="true" [formControl]="control" />',
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class SpinClearHost {
        readonly control = control;
      }

      const host = TestBed.createComponent(SpinClearHost);
      await host.whenStable();
      host.detectChanges();

      const clear = host.nativeElement.querySelector('.gog-input__clear') as HTMLButtonElement;
      expect(clear).toBeTruthy();
      clear.click();
      await host.whenStable();
      host.detectChanges();

      expect(control.value).toBeNull();
      expect(host.nativeElement.querySelector('.gog-input__clear')).toBeNull();
      expect(host.nativeElement.querySelector('.gog-input__spin')).toBeTruthy();
    });

    it('still lets the clear button displace a projected end addon on a text field', async () => {
      @Component({
        imports: [GogInputfieldComponent, GogInputAddonEndDirective],
        template: `<gog-inputfield [clearable]="true" [value]="value()">
          <span gogInputAddonEnd>kg</span>
        </gog-inputfield>`,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class AddonHost {
        readonly value = signal('');
      }

      const host = TestBed.createComponent(AddonHost);
      await host.whenStable();
      host.detectChanges();
      expect(host.nativeElement.querySelector('.gog-input__addon')).toBeTruthy();

      host.componentInstance.value.set('x');
      await host.whenStable();
      host.detectChanges();

      expect(host.nativeElement.querySelector('.gog-input__clear')).toBeTruthy();
      expect(host.nativeElement.querySelector('.gog-input__addon')).toBeNull();
    });
  });

  // The text gutter reserves an icon's width; a wider addon (`https://`) has to widen it or the
  // two overprint. jsdom has no ResizeObserver, so a stub reports a fixed width.
  describe('addon width', () => {
    const original = globalThis.ResizeObserver;

    beforeEach(() => {
      globalThis.ResizeObserver = class {
        constructor(private readonly callback: ResizeObserverCallback) {}
        observe(): void {
          this.callback(
            [
              {
                borderBoxSize: [{ inlineSize: 57, blockSize: 20 }],
              } as unknown as ResizeObserverEntry,
            ],
            this as unknown as ResizeObserver,
          );
        }
        // Nothing to release: the stub holds no observation.
        disconnect(): void {
          return;
        }
        unobserve(): void {
          return;
        }
      } as unknown as typeof ResizeObserver;
    });

    afterEach(() => {
      globalThis.ResizeObserver = original;
    });

    it('hands each addon slot its measured width, and 0 once the slot is gone', async () => {
      @Component({
        imports: [GogInputfieldComponent, GogInputAddonStartDirective, GogInputAddonEndDirective],
        template: `<gog-inputfield [clearable]="true" [value]="value()">
          <span gogInputAddonStart>https://</span>
          <span gogInputAddonEnd>.example</span>
        </gog-inputfield>`,
        changeDetection: ChangeDetectionStrategy.OnPush,
      })
      class WideAddonHost {
        readonly value = signal('');
      }

      const host = TestBed.createComponent(WideAddonHost);
      await host.whenStable();
      host.detectChanges();
      const container = () =>
        host.nativeElement.querySelector('.gog-input__field-container') as HTMLElement;
      expect(container().style.getPropertyValue('--input-addon-start-width')).toBe('57px');
      expect(container().style.getPropertyValue('--input-addon-end-width')).toBe('57px');

      // The clear button takes the end slot while there is text; its gutter is an icon's again.
      host.componentInstance.value.set('x');
      await host.whenStable();
      host.detectChanges();
      expect(container().style.getPropertyValue('--input-addon-end-width')).toBe('0px');
      expect(container().style.getPropertyValue('--input-addon-start-width')).toBe('57px');
    });
  });

  describe('mask', () => {
    const PHONE = '+38 (000) 000-00-00';

    @Component({
      imports: [GogInputfieldComponent, ReactiveFormsModule],
      template: `<gog-inputfield
        [mask]="mask()"
        [maskValue]="kind()"
        [inputMode]="mode()"
        [clearable]="true"
        [formControl]="control"
      />`,
    })
    class MaskHost {
      readonly mask = signal<string | null>(PHONE);
      readonly kind = signal<'raw' | 'formatted'>('raw');
      readonly mode = signal<'text' | null>(null);
      readonly control = new FormControl<string | null>('', Validators.required);
    }

    let host: ComponentFixture<MaskHost>;
    let field: HTMLInputElement;

    function type(text: string, caret = text.length): void {
      field.value = text;
      field.setSelectionRange(caret, caret);
      field.dispatchEvent(new Event('input', { bubbles: true }));
      host.detectChanges();
    }

    beforeEach(async () => {
      host = TestBed.createComponent(MaskHost);
      host.detectChanges();
      await host.whenStable();
      field = host.nativeElement.querySelector('input');
      field.focus();
    });

    it('formats what is typed and hands the form the raw value', () => {
      type('050123');
      expect(field.value).toBe('+38 (050) 123');
      expect(host.componentInstance.control.value).toBe('050123');
    });

    it('formats a raw value written in', () => {
      host.componentInstance.control.setValue('0671234567');
      host.detectChanges();
      expect(field.value).toBe('+38 (067) 123-45-67');
    });

    it('hands over the formatted text with maskValue "formatted"', () => {
      host.componentInstance.kind.set('formatted');
      host.detectChanges();
      type('0501');
      expect(host.componentInstance.control.value).toBe('+38 (050) 1');
    });

    it('steps Backspace over a literal', () => {
      type('+38 (050) 12');
      field.setSelectionRange(10, 10);
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Backspace', cancelable: true }));
      host.detectChanges();
      expect(field.value).toBe('+38 (051) 2');
      expect(host.componentInstance.control.value).toBe('0512');
    });

    it('puts an incomplete value in error on the form control', async () => {
      type('050');
      await host.whenStable();
      expect(host.componentInstance.control.errors).toEqual({
        gogMask: { actual: 3, required: 10 },
      });
      type('0501234567');
      expect(host.componentInstance.control.errors).toBeNull();
    });

    it('re-judges the value when the pattern changes, and lets it go when the mask is removed', async () => {
      type('0501234567');
      host.componentInstance.mask.set('000-000-00000');
      host.detectChanges();
      await host.whenStable();
      expect(field.value).toBe('050-123-4567');
      expect(host.componentInstance.control.errors).toEqual({
        gogMask: { actual: 10, required: 11 },
      });
      host.componentInstance.mask.set(null);
      host.detectChanges();
      await host.whenStable();
      expect(host.componentInstance.control.errors).toBeNull();
    });

    it('asks for the numeric keyboard for a digits-only mask, unless inputMode is set', () => {
      expect(field.getAttribute('inputmode')).toBe('numeric');
      host.componentInstance.mode.set('text');
      host.detectChanges();
      expect(field.getAttribute('inputmode')).toBe('text');
    });

    it('clears to empty', () => {
      type('050');
      (host.nativeElement.querySelector('.gog-input__clear') as HTMLButtonElement).click();
      host.detectChanges();
      expect(field.value).toBe('');
      expect(host.componentInstance.control.value).toBe('');
      type('1');
      expect(field.value).toBe('+38 (1');
    });

    it('conforms a value bound without a form', async () => {
      const plain = TestBed.createComponent(GogInputfieldComponent);
      plain.componentRef.setInput('mask', '00/00');
      plain.componentRef.setInput('value', '1225');
      await plain.whenStable();
      expect((plain.nativeElement.querySelector('input') as HTMLInputElement).value).toBe('12/25');
      expect(plain.componentInstance.value()).toBe('12/25');
    });

    it('does nothing on a number field, and says why in dev mode', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const number = TestBed.createComponent(GogInputfieldComponent);
      number.componentRef.setInput('type', 'number');
      number.componentRef.setInput('mask', '000');
      await number.whenStable();
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('type="number"'));
      warn.mockRestore();
    });
  });
});
