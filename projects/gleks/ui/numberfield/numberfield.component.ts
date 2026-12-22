import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  type DoCheck,
  effect,
  ElementRef,
  inject,
  input,
  LOCALE_ID,
  model,
  numberAttribute,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import { type ControlValueAccessor, NgControl } from '@angular/forms';

import {
  GogInputAddonEndDirective,
  GogInputAddonStartDirective,
  GogInputfieldComponent,
} from '@guildofgleks/ui/inputfield';
import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GOG_NUMBER_HOST,
  type GogErrorDisplay,
  GogErrorState,
  type GogFloatLabelVariant,
  type GogIconName,
  type GogNumberHost,
  type GogSize,
  resolveConfigured,
} from '@guildofgleks/ui/shared';

import { addDecimals, numberText } from './number-format';

/** Exact digits after the separator, or the fewest to show and the most to take. */
export type GogFractionDigits = number | { min?: number; max?: number };

const PAGE = 10;

/**
 * A field for a number: a sum, a weight, a quantity.
 *
 * ```html
 * <gog-numberfield label="Amount" formControlName="amount" currency="EUR" />
 * <gog-numberfield label="Quantity" [(value)]="quantity" min="1" max="99" showButtons />
 * ```
 *
 * The value is always `number | null`. Formatted while it is only looked at, plain while it is
 * edited, so nothing moves under the caret. A phone number, a card or a code is not a number: those
 * are a `gog-inputfield` with a `mask`.
 */
@Component({
  selector: 'gog-numberfield',
  imports: [GogInputfieldComponent, GogInputAddonStartDirective, GogInputAddonEndDirective],
  templateUrl: './numberfield.component.html',
  styleUrl: './numberfield.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  viewProviders: [
    { provide: GOG_NUMBER_HOST, useFactory: () => inject(GogNumberfieldComponent).numberHost },
  ],
  host: {
    '[class.gog-host--auto-width]': '!fullWidth()',
    '(focusin)': 'onFocusIn($event)',
    '(focusout)': 'onFocusOut($event)',
    '(beforeinput)': 'onBeforeInput($event)',
    '(change)': 'onNativeChange($event)',
    '(keydown)': 'onKeydown($event)',
  },
})
export class GogNumberfieldComponent implements ControlValueAccessor, DoCheck {
  readonly value = model<number | null>(null);

  /** A BCP 47 tag. Unset, `GOG_CONFIG.number.locale`, then Angular's `LOCALE_ID`. */
  readonly locale = input<string | undefined>(undefined);
  /** An ISO 4217 code, `'EUR'`. Shown as the locale writes it, with that currency's digits. */
  readonly currency = input<string | undefined>(undefined);
  /**
   * Digits after the separator. Unset, a currency has its own and a plain number shows all it has.
   * A digit past the most allowed cannot be typed; a value set from code is rounded on screen only.
   */
  readonly fractionDigits = input<GogFractionDigits | undefined>(undefined);
  /** Thousands apart: `1 234`. */
  readonly grouping = input(true, { transform: booleanAttribute });
  /** Text around the number, spaces included. Hidden while the field is edited. */
  readonly prefix = input('');
  readonly suffix = input('');

  /** Applied on leaving the field: on the way to `50`, `5` is under a `min` of `10`. */
  readonly min = input(null, { transform: optionalNumber });
  readonly max = input(null, { transform: optionalNumber });
  /** What an arrow key or a button adds. Page Up and Page Down add ten. */
  readonly step = input(1, { transform: numberAttribute });
  readonly showButtons = input(false, { transform: booleanAttribute });
  readonly incrementLabel = input<string | undefined>(undefined);
  readonly decrementLabel = input<string | undefined>(undefined);

  readonly label = input('');
  readonly ariaLabel = input('');
  readonly placeholder = input('');
  readonly name = input('');
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  readonly size = input<GogSize | undefined>(undefined);
  readonly fullWidth = input(true, { transform: booleanAttribute });
  readonly iconStart = input<GogIconName | ''>('');
  readonly iconEnd = input<GogIconName | ''>('');
  readonly clearable = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  readonly clearAriaLabel = input<string | undefined>(undefined);
  readonly floatLabel = input<GogFloatLabelVariant | undefined>(undefined);
  readonly floatLabelShowPlaceholder = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  readonly errorMessage = input('');
  readonly errorDisplay = input<GogErrorDisplay | undefined>(undefined);

  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly config = inject(GOG_CONFIG);
  private readonly appLocale = inject(LOCALE_ID);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  protected readonly addonStart = contentChild(GogInputAddonStartDirective);
  protected readonly addonEnd = contentChild(GogInputAddonEndDirective);
  private readonly field = viewChild.required(GogInputfieldComponent, { read: ElementRef });

  private readonly number = computed(() =>
    numberText({
      locale: this.locale() ?? this.config.number?.locale ?? this.appLocale,
      currency: this.currency(),
      fractionDigits: this.fractionDigits(),
      grouping: this.grouping(),
      prefix: this.prefix(),
      suffix: this.suffix(),
    }),
  );
  private readonly formatted = computed(() => {
    const value = this.value();
    return value === null || value === undefined ? '' : this.number().format(value);
  });

  /** The text being edited, or `null` while the field shows its value formatted. */
  private readonly draft = signal<string | null>(null);
  protected readonly text = computed(() => this.draft() ?? this.formatted());
  private focused = false;
  /** Whether `draft` was typed into: a value that is only looked at is not rounded or clamped. */
  private edited = false;

  /** Phones have no minus on the decimal keyboard, so one that is asked for by `min` gets the full. */
  protected readonly inputMode = computed(() => {
    const min = this.min();
    if (min !== null && min < 0) return 'text';
    return this.number().maxFraction === 0 ? 'numeric' : 'decimal';
  });

  /** @internal Read by the text field this one is drawn with. */
  readonly numberHost: GogNumberHost = {
    errorState: new GogErrorState(
      this.errorMessage,
      computed(() =>
        resolveConfigured(this.errorDisplay(), this.config.control?.errorDisplay, 'manual'),
      ),
      this.ngControl,
    ),
    showButtons: this.showButtons,
    value: this.value,
    valueText: this.formatted,
    min: this.min,
    max: this.max,
    editing: computed(() => this.draft() !== null),
    stepBy: (count) => this.stepBy(count),
  };

  private onChange: (value: number | null) => void = () => {};
  private onTouched: () => void = () => {};

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;

    // A value set from outside while the field is edited replaces what was typed; the field's own
    // is what was typed.
    effect(() => {
      const value = this.value();
      const number = this.number();
      untracked(() => {
        const draft = this.draft();
        if (draft === null || number.parse(draft) === value) return;
        this.draft.set(value === null ? '' : number.plain(value));
        this.edited = false;
      });
    });
  }

  ngDoCheck(): void {
    this.numberHost.errorState.check();
  }

  writeValue(value: number | string | null): void {
    const number = value === null || value === undefined || value === '' ? NaN : Number(value);
    this.value.set(Number.isNaN(number) ? null : number);
  }

  registerOnChange(fn: (value: number | null) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private get input(): HTMLInputElement {
    return this.field().nativeElement.querySelector('input.gog-input__field');
  }

  protected onText(text: string): void {
    this.edited = true;
    this.draft.set(text);
    this.setValue(this.number().parse(text));
    // The clear button and the browser's autofill change a field that nobody is editing.
    if (!this.focused) this.commit();
  }

  protected onFocusIn(event: FocusEvent): void {
    if (event.target !== this.input || this.readonly()) return;
    this.focused = true;
    // After the browser has put the caret where the pointer is, or selected it all on Tab.
    requestAnimationFrame(() => this.beginEdit());
  }

  protected onFocusOut(event: FocusEvent): void {
    if (event.target !== this.input) return;
    this.focused = false;
    this.commit();
    this.onTouched();
  }

  protected onNativeChange(event: Event): void {
    if (event.target === this.input) this.commit();
  }

  /** Swaps the formatted text for the plain one, with the caret at the same digit. */
  private beginEdit(): void {
    if (!this.focused || this.draft() !== null) return;
    const value = this.value();
    const plain = value === null ? '' : this.number().plain(value);
    const { input } = this;
    const { value: shown, selectionStart, selectionEnd } = input;
    this.edited = false;
    this.draft.set(plain);
    if (shown === plain) return;
    const place = (position: number | null) => {
      if (position === null || position >= shown.length) return plain.length;
      const before = shown.slice(this.prefix().length, position).replace(/[^\p{Nd}]/gu, '').length;
      let index = plain.startsWith('-') && position > 0 ? 1 : 0;
      for (let passed = 0; passed < before && index < plain.length; index++) {
        if (/\d/.test(plain[index])) passed++;
      }
      return index;
    };
    input.value = plain;
    input.setSelectionRange(place(selectionStart), place(selectionEnd));
  }

  /** Ends an edit, or on Enter only settles it: rounds to the digits shown, then to the bounds. */
  private commit(): void {
    const draft = this.draft();
    if (draft === null) return;
    if (this.edited) {
      const typed = this.number().parse(draft);
      this.setValue(typed === null ? null : this.clamp(this.number().round(typed)));
      this.edited = false;
    }
    const value = this.value();
    this.draft.set(!this.focused ? null : value === null ? '' : this.number().plain(value));
  }

  /**
   * Keeps out what cannot be part of the number, and puts what is pasted into the plain form. Not
   * while text is composed, as on an Android keyboard: that is read as it is and settled on leaving.
   */
  protected onBeforeInput(nativeEvent: Event): void {
    const event = nativeEvent as InputEvent;
    if (event.target !== this.input || event.isComposing || !event.cancelable) return;
    const data = event.data ?? event.dataTransfer?.getData('text/plain');
    if (!event.inputType.startsWith('insert') || !data) return;

    const waiting = this.draft() === null;
    this.beginEdit();
    const { input } = this;
    const { decimal } = this.number();
    const start = input.selectionStart ?? input.value.length;
    const end = input.selectionEnd ?? start;

    let text: string | null;
    if (data.length === 1 && /[.,\u2212-]/.test(data)) {
      text = /[.,]/.test(data) ? decimal : '-';
    } else {
      const number = this.number().parse(data);
      // Digits go in as they are: `05` typed over a selection is not yet `5`.
      text = /^\d+$/.test(data) ? data : number === null ? null : this.number().plain(number);
    }
    if (text === null || !this.fits(input.value.slice(0, start) + text + input.value.slice(end))) {
      event.preventDefault();
      return;
    }
    // The browser's own insertion where it will do, as that one can be undone.
    if (text === data && !waiting) return;
    event.preventDefault();
    input.setRangeText(text, start, end, 'end');
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }

  private fits(text: string): boolean {
    const { decimal, maxFraction } = this.number();
    const min = this.min();
    if (text.startsWith('-')) {
      if (min !== null && min >= 0) return false;
      text = text.slice(1);
    }
    const [whole, fraction, ...more] = text.split(decimal);
    if (more.length > 0 || !/^\d*$/.test(whole)) return false;
    if (fraction === undefined) return true;
    return maxFraction > 0 && fraction.length <= maxFraction && /^\d*$/.test(fraction);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.target !== this.input || event.isComposing) return;
    if (event.ctrlKey || event.altKey || event.metaKey || event.shiftKey) return;
    // Before the browser submits the form.
    if (event.key === 'Enter') this.commit();
    if (this.isDisabled() || this.readonly()) return;

    const steps: Record<string, number> = {
      ArrowUp: 1,
      ArrowDown: -1,
      PageUp: PAGE,
      PageDown: -PAGE,
    };
    const bound = event.key === 'Home' ? this.min() : event.key === 'End' ? this.max() : null;
    if (event.key in steps) this.stepBy(steps[event.key]);
    else if (bound !== null) this.replace(bound);
    else return;
    event.preventDefault();
  }

  private stepBy(count: number): void {
    this.replace(this.clamp(addDecimals(this.value() ?? 0, count * this.step())));
  }

  private replace(value: number): void {
    this.setValue(value);
    this.edited = false;
    if (this.focused) this.draft.set(this.number().plain(value));
  }

  private clamp(value: number): number {
    const raised = Math.max(value, this.min() ?? -Infinity);
    return Math.min(raised, this.max() ?? Infinity);
  }

  private setValue(value: number | null): void {
    if (value === this.value()) return;
    this.value.set(value);
    this.onChange(value);
  }
}

function optionalNumber(value: unknown): number | null {
  const number = value === null || value === undefined || value === '' ? NaN : Number(value);
  return Number.isNaN(number) ? null : number;
}
