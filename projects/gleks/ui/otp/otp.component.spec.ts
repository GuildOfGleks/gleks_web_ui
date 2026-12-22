import { Component } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';

import { GogOtpComponent } from './otp.component';

@Component({
  imports: [GogOtpComponent, ReactiveFormsModule],
  template: `<gog-otp
    label="Code"
    errorMessage="Enter the code"
    errorDisplay="auto"
    [formControl]="control"
  />`,
})
class FormHost {
  readonly control = new FormControl('012', Validators.required);
}

describe('GogOtpComponent', () => {
  let fixture: ComponentFixture<GogOtpComponent>;
  let otp: GogOtpComponent;
  let completed: string[];

  const input = () => fixture.nativeElement.querySelector('input') as HTMLInputElement;
  const cells = () =>
    Array.from(fixture.nativeElement.querySelectorAll('.gog-otp__cell') as NodeListOf<HTMLElement>);
  const drawn = () =>
    cells()
      .map((cell) => cell.textContent!.trim() || '_')
      .join('');
  const active = () =>
    cells().flatMap((cell, i) => (cell.classList.contains('gog-otp__cell--active') ? [i] : []));

  async function create(inputs: Record<string, unknown> = {}) {
    fixture?.nativeElement.remove();
    fixture = TestBed.createComponent(GogOtpComponent);
    otp = fixture.componentInstance;
    completed = [];
    otp.gogComplete.subscribe((code) => completed.push(code));
    document.body.append(fixture.nativeElement);
    for (const [name, value] of Object.entries(inputs)) fixture.componentRef.setInput(name, value);
    await fixture.whenStable();
  }
  afterEach(() => fixture?.nativeElement.remove());

  async function insert(text: string) {
    const element = input();
    element.setRangeText(text, element.selectionStart!, element.selectionEnd!, 'end');
    element.dispatchEvent(new Event('input', { bubbles: true }));
    await fixture.whenStable();
  }
  async function press(key: string) {
    input().dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    await fixture.whenStable();
  }

  it('draws a cell to a character and marks the next one', async () => {
    await create();
    expect(drawn()).toBe('______');
    expect(active()).toEqual([]);
    input().focus();
    await fixture.whenStable();
    expect(active()).toEqual([0]);
    await insert('0');
    await insert('1');
    expect(drawn()).toBe('01____');
    expect(active()).toEqual([2]);
    expect(otp.value()).toBe('01');
    input().blur();
    await fixture.whenStable();
    expect(active()).toEqual([]);
  });

  it('is complete once the reader fills it, and not for a value set from code', async () => {
    await create({ length: '4' });
    input().focus();
    for (const digit of '0123') await insert(digit);
    expect(completed).toEqual(['0123']);
    expect(active()).toEqual([3]);
    await insert('9');
    expect(otp.value()).toBe('0123');
    fixture.componentRef.setInput('value', '4567');
    await fixture.whenStable();
    expect(drawn()).toBe('4567');
    expect(completed).toEqual(['0123']);
  });

  it('takes a pasted code whole, without what is not part of it', async () => {
    await create();
    input().focus();
    await insert('G-123 456.');
    expect(otp.value()).toBe('123456');
    expect(input().value).toBe('123456');
    expect(completed).toEqual(['123456']);
    await create({ type: 'alphanumeric', length: 5 });
    input().focus();
    await insert('a1-B2 c3');
    expect(otp.value()).toBe('a1B2c');
  });

  it('refuses a letter without losing its place', async () => {
    await create({ value: '12' });
    input().focus();
    input().setSelectionRange(1, 1);
    await insert('x');
    expect(input().value).toBe('12');
    expect(input().selectionStart).toBe(1);
  });

  it('moves by cells, replacing what it stands on', async () => {
    await create({ value: '123456' });
    input().focus();
    await press('Home');
    expect(active()).toEqual([0]);
    await press('ArrowRight');
    expect(active()).toEqual([1]);
    await insert('9');
    expect(otp.value()).toBe('193456');
    expect(active()).toEqual([2]);
    await press('End');
    expect(active()).toEqual([5]);
    await press('ArrowLeft');
    expect(active()).toEqual([4]);
  });

  it('puts the press on the cell under the pointer', async () => {
    await create({ value: '1234' });
    cells().forEach((cell, i) => {
      cell.getBoundingClientRect = () => ({ left: i * 10, right: i * 10 + 8 }) as DOMRect;
    });
    const seen: number[][] = [];
    input().addEventListener('focus', () => {
      fixture.detectChanges();
      seen.push(active());
    });
    const click = async (clientX: number) => {
      const press = new MouseEvent('mousedown', { clientX, detail: 1, cancelable: true });
      input().dispatchEvent(press);
      expect(press.defaultPrevented).toBe(true);
      await fixture.whenStable();
    };
    await click(14);
    expect(active()).toEqual([1]);
    // At once, with no other cell marked before it.
    expect(seen).toEqual([[1]]);
    await click(55);
    expect(active()).toEqual([4]);
  });

  it('asks a phone for digits and for the code from the SMS', async () => {
    await create({ ariaLabel: 'Code' });
    expect(input().getAttribute('inputmode')).toBe('numeric');
    expect(input().getAttribute('autocomplete')).toBe('one-time-code');
    expect(input().getAttribute('aria-label')).toBe('Code');
  });

  it('draws square cells when asked', async () => {
    await create();
    const host = fixture.nativeElement as HTMLElement;
    expect(host.classList).not.toContain('gog-otp--square');
    fixture.componentRef.setInput('cellShape', 'square');
    await fixture.whenStable();
    expect(host.classList).toContain('gog-otp--square');
  });

  it('separates groups and hides a PIN', async () => {
    await create({ groupSize: 3, masked: true, value: '123' });
    expect(fixture.nativeElement.querySelectorAll('.gog-otp__separator').length).toBe(1);
    expect(drawn()).toBe('•••___');
    expect(input().type).toBe('password');
  });

  it('is a form control that is invalid until it is full', async () => {
    const host = TestBed.createComponent(FormHost);
    const { control } = host.componentInstance;
    await host.whenStable();
    expect(control.errors).toEqual({ gogOtp: { actual: 3, required: 6 } });
    expect(host.nativeElement.querySelector('.gog-otp__error')).toBeNull();
    host.nativeElement.querySelector('input').dispatchEvent(new FocusEvent('blur'));
    host.changeDetectorRef.markForCheck();
    await host.whenStable();
    expect(host.nativeElement.querySelector('.gog-otp__error').textContent).toBe('Enter the code');
    control.setValue('012345');
    expect(control.valid).toBe(true);
    control.setValue('');
    expect(control.errors).toEqual({ required: true });
    control.disable();
    await host.whenStable();
    expect(host.nativeElement.querySelector('input').disabled).toBe(true);
  });
});
