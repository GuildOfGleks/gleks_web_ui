import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { GogInputAddonStartDirective } from '@guildofgleks/ui/inputfield';
import { provideGogConfig } from '@guildofgleks/ui/shared';

import { GogNumberfieldComponent } from './numberfield.component';

@Component({
  imports: [GogNumberfieldComponent, ReactiveFormsModule, GogInputAddonStartDirective],
  template: `<gog-numberfield
    label="Amount"
    errorMessage="Required"
    errorDisplay="auto"
    [formControl]="control"
    ><b gogInputAddonStart class="unit">€</b></gog-numberfield
  >`,
})
class FormHost {
  readonly control = new FormControl<number | null>(1234.5, Validators.required);
}

describe('GogNumberfieldComponent', () => {
  let fixture: ComponentFixture<GogNumberfieldComponent>;
  let field: GogNumberfieldComponent;

  const input = (from: ComponentFixture<unknown> = fixture) =>
    from.nativeElement.querySelector('input') as HTMLInputElement;
  const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));

  async function create(inputs: Record<string, unknown> = {}) {
    fixture = TestBed.createComponent(GogNumberfieldComponent);
    field = fixture.componentInstance;
    document.body.append(fixture.nativeElement);
    fixture.componentRef.setInput('locale', 'en-US');
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }
  afterEach(() => fixture?.nativeElement.remove());

  it('takes the direction from the number only while it is edited', async () => {
    await create({ value: -5 });
    const plain = () => input().classList.contains('gog-input__field--plain-number');
    expect(plain()).toBe(false);
    await focus();
    expect(plain()).toBe(true);
    await blur();
    expect(plain()).toBe(false);
  });

  async function focus() {
    input().focus();
    await frame();
    await fixture.whenStable();
  }
  async function blur() {
    input().blur();
    await fixture.whenStable();
  }
  /** As a browser types: it asks first, and inserts unless it was refused. */
  async function type(text: string) {
    for (const data of text) await insert(data);
  }
  async function insert(data: string, inputType = 'insertText') {
    const element = input();
    const event = new InputEvent('beforeinput', {
      data,
      inputType,
      bubbles: true,
      cancelable: true,
    });
    if (element.dispatchEvent(event)) {
      element.setRangeText(data, element.selectionStart!, element.selectionEnd!, 'end');
      element.dispatchEvent(new Event('input', { bubbles: true }));
    }
    await fixture.whenStable();
  }
  async function press(key: string) {
    const event = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    input().dispatchEvent(event);
    await fixture.whenStable();
    return event;
  }

  it('is formatted to look at and plain to edit, with the caret at the same digit', async () => {
    await create({ value: 1234.5, currency: 'USD' });
    expect(input().value).toBe('$1,234.50');
    input().focus();
    input().setSelectionRange(4, 4);
    await frame();
    await fixture.whenStable();
    expect(input().value).toBe('1234.5');
    expect(input().selectionStart).toBe(2);
    await blur();
    expect(input().value).toBe('$1,234.50');
  });

  it('keeps a selection of everything, which is how Tab arrives', async () => {
    await create({ value: 1234.5, suffix: ' kg' });
    input().focus();
    input().select();
    await frame();
    expect([input().selectionStart, input().selectionEnd]).toEqual([0, 6]);
  });

  it('takes a comma and a point for the separator, and no other signs', async () => {
    await create({ fractionDigits: { max: 2 } });
    await focus();
    await type('1a2,3.4 56');
    expect(input().value).toBe('12.34');
    expect(field.value()).toBe(12.34);
  });

  it('takes a minus only in front, and only where the bounds allow one', async () => {
    await create();
    await focus();
    await type('-5-');
    expect(field.value()).toBe(-5);
    expect(input().value).toBe('-5');
    await create({ min: 0 });
    await focus();
    await type('-5');
    expect(field.value()).toBe(5);
  });

  it('takes a pasted sum as a number, and refuses a pasted word', async () => {
    await create();
    await focus();
    await insert('$1,234.50', 'insertFromPaste');
    expect(input().value).toBe('1234.5');
    expect(field.value()).toBe(1234.5);
    input().select();
    await insert('hello', 'insertFromPaste');
    expect(field.value()).toBe(1234.5);
  });

  it('types over a formatted value before it has been swapped', async () => {
    await create({ value: 1234 });
    input().focus();
    input().select();
    await type('7');
    expect(input().value).toBe('7');
    expect(field.value()).toBe(7);
  });

  it('applies the bounds on leaving and on Enter, not on the way', async () => {
    await create({ min: '10', max: '99' });
    await focus();
    await type('5');
    expect(field.value()).toBe(5);
    await press('Enter');
    expect(field.value()).toBe(10);
    expect(input().value).toBe('10');
    await type('00');
    await blur();
    expect(field.value()).toBe(99);
  });

  it('does not round or clamp a value that was only looked at', async () => {
    await create({ value: 1.239, fractionDigits: 2, max: 1 });
    expect(input().value).toBe('1.24');
    await focus();
    await blur();
    expect(field.value()).toBe(1.239);
  });

  it('steps by keys', async () => {
    await create({ value: 0.1, step: 0.1, min: 0, max: 5 });
    await focus();
    expect((await press('ArrowUp')).defaultPrevented).toBe(true);
    await press('ArrowUp');
    expect(field.value()).toBe(0.3);
    expect(input().value).toBe('0.3');
    await press('PageUp');
    expect(field.value()).toBe(1.3);
    await press('End');
    expect(field.value()).toBe(5);
    await press('Home');
    await press('ArrowDown');
    expect(field.value()).toBe(0);
    await create({ value: 5 });
    await focus();
    expect((await press('Home')).defaultPrevented).toBe(false);
  });

  it('steps by its buttons, which stop at the bounds', async () => {
    await create({ value: 98, max: 99, showButtons: true, suffix: ' pcs' });
    const [up, down] = fixture.nativeElement.querySelectorAll('.gog-input__spin-btn');
    up.click();
    await fixture.whenStable();
    expect(input().value).toBe('99 pcs');
    expect(up.disabled).toBe(true);
    expect(down.disabled).toBe(false);
    fixture.componentRef.setInput('readonly', true);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('.gog-input__spin-btn')).toBeNull();
  });

  it('says its number to a screen reader', async () => {
    await create({ value: 5, min: 1, max: 9, suffix: ' kg', ariaLabel: 'Weight' });
    const attributes = [
      'role',
      'aria-valuenow',
      'aria-valuetext',
      'aria-valuemin',
      'aria-valuemax',
    ];
    expect(attributes.map((name) => input().getAttribute(name))).toEqual([
      'spinbutton',
      '5',
      '5 kg',
      '1',
      '9',
    ]);
    expect(input().getAttribute('aria-label')).toBe('Weight');
    fixture.componentRef.setInput('value', null);
    await fixture.whenStable();
    expect(input().hasAttribute('aria-valuenow')).toBe(false);
  });

  it('asks a phone for the keyboard it needs', async () => {
    const mode = () => input().getAttribute('inputmode');
    await create();
    expect(mode()).toBe('decimal');
    await create({ fractionDigits: 0 });
    expect(mode()).toBe('numeric');
    await create({ min: -5 });
    expect(mode()).toBe('text');
  });

  it('clears, and shows a value set while it is edited', async () => {
    await create({ value: 1234, clearable: true });
    fixture.nativeElement.querySelector('.gog-input__clear').click();
    await fixture.whenStable();
    expect(field.value()).toBeNull();
    expect(input().value).toBe('');
    await focus();
    await type('5');
    fixture.componentRef.setInput('value', 2000);
    await fixture.whenStable();
    expect(input().value).toBe('2000');
    await blur();
    expect(input().value).toBe('2,000');
  });

  it('settles text that came in without being asked about, as autofill does', async () => {
    await create({ min: 0 });
    input().value = '1,234.5';
    input().dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
    expect(field.value()).toBe(1234.5);
    expect(input().value).toBe('1,234.5');
  });

  it('is a form control, with its error and an addon', async () => {
    TestBed.configureTestingModule({
      providers: [provideGogConfig({ number: { locale: 'de-DE' } })],
    });
    const host = TestBed.createComponent(FormHost);
    const { control } = host.componentInstance;
    await host.whenStable();
    expect(input(host).value).toBe('1.234,5');
    expect(host.nativeElement.querySelector('.gog-input__addon .unit')).not.toBeNull();

    input(host).value = '';
    input(host).dispatchEvent(new Event('input', { bubbles: true }));
    await host.whenStable();
    expect(control.value).toBeNull();
    expect(host.nativeElement.querySelector('.gog-input__error')).toBeNull();
    input(host).dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    host.changeDetectorRef.markForCheck();
    await host.whenStable();
    expect(control.touched).toBe(true);
    expect(host.nativeElement.querySelector('.gog-input__error').textContent).toBe('Required');

    control.setValue('12.5' as unknown as number);
    control.disable();
    await host.whenStable();
    expect(input(host).value).toBe('12,5');
    expect(input(host).disabled).toBe(true);
  });
});
