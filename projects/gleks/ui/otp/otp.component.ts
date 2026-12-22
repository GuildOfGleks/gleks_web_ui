import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  type DoCheck,
  type ElementRef,
  inject,
  input,
  model,
  numberAttribute,
  output,
  signal,
  viewChild,
} from '@angular/core';
import {
  type AbstractControl,
  type ControlValueAccessor,
  NgControl,
  type ValidationErrors,
} from '@angular/forms';

import {
  GOG_CONFIG,
  type GogErrorDisplay,
  GogErrorState,
  type GogSize,
  nextGogControlId,
  resolveConfigured,
} from '@guildofgleks/ui/shared';

/** What a code is made of: digits, or Latin letters too. */
export type GogOtpType = 'numeric' | 'alphanumeric';

/** The shape of a cell: taller than it is wide, or as wide as it is tall. */
export type GogOtpCellShape = 'rectangle' | 'square';

const REJECTED: Record<GogOtpType, RegExp> = {
  numeric: /\D/g,
  alphanumeric: /[^\da-z]/gi,
};

/**
 * A one-time code, a cell to a character: what comes in an SMS or stands in an authenticator.
 *
 * ```html
 * <gog-otp label="Code from the SMS" [(value)]="code" (gogComplete)="verify($event)" />
 * ```
 *
 * One real input under drawn cells, rather than an input to a cell: the phone's own suggestion from
 * the SMS, a paste and a screen reader all meet an ordinary text field. The value is a string, as
 * `012345` is not the number 12345.
 */
@Component({
  selector: 'gog-otp',
  templateUrl: './otp.component.html',
  styleUrl: './otp.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': "'gog-otp--' + resolvedSize()",
    '[class.gog-otp--square]': "cellShape() === 'square'",
    '[class.gog-otp--disabled]': 'isDisabled()',
  },
})
export class GogOtpComponent implements ControlValueAccessor, DoCheck {
  readonly value = model('');
  /** How many characters the code has. */
  readonly length = input(6, { transform: numberAttribute });
  readonly type = input<GogOtpType>('numeric');
  /** Puts a dash after every so many cells: `3` draws `123 – 456`. `0`, none. */
  readonly groupSize = input(0, { transform: numberAttribute });
  readonly cellShape = input<GogOtpCellShape>('rectangle');
  /** Dots in place of the characters, for a PIN. */
  readonly masked = input(false, { transform: booleanAttribute });
  /** The native attribute. `one-time-code` is what makes a phone offer the code from an SMS. */
  readonly autocomplete = input('one-time-code');

  readonly label = input('');
  /** Names the field where there is no visible `label`; ignored beside one. */
  readonly ariaLabel = input('');
  readonly name = input('');
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  readonly errorMessage = input('');
  /** Unset, falls back to `GOG_CONFIG.control.errorDisplay`, then to `'manual'`. */
  readonly errorDisplay = input<GogErrorDisplay | undefined>(undefined);

  /** The code, once the reader has filled the last cell. Not for a value set from code. */
  readonly gogComplete = output<string>();

  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly config = inject(GOG_CONFIG);
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.config.control?.size, 'md'),
  );
  private readonly errorState = new GogErrorState(
    this.errorMessage,
    computed(() =>
      resolveConfigured(this.errorDisplay(), this.config.control?.errorDisplay, 'manual'),
    ),
    this.ngControl,
  );
  protected readonly hasError = this.errorState.hasError;
  protected readonly visibleError = this.errorState.visibleError;

  private readonly autoId = nextGogControlId('gog-otp');
  protected readonly resolvedInputId = computed(() => this.inputId() || this.autoId);
  protected readonly errorId = computed(() =>
    this.visibleError() ? `${this.resolvedInputId()}-error` : null,
  );

  private readonly inputRef = viewChild.required<ElementRef<HTMLInputElement>>('field');
  private readonly rowRef = viewChild.required<ElementRef<HTMLElement>>('row');

  protected readonly code = computed(() => this.clean(this.value()));
  /** The input's selection while it has the focus. */
  private readonly selection = signal<readonly [number, number] | null>(null);

  protected readonly cells = computed(() => {
    const code = this.code();
    const length = this.length();
    const group = this.groupSize();
    const [start, end] = this.selection() ?? [-1, -1];
    return Array.from({ length }, (_, index) => ({
      char: index < code.length ? (this.masked() ? '•' : code[index]) : '',
      // The caret stands in the cell it would fill, and after a full code in the last one.
      active: start === end ? index === Math.min(start, length - 1) : index >= start && index < end,
      separated: group > 0 && index > 0 && index % group === 0,
    }));
  });

  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};
  private validated: AbstractControl | null = null;
  private readonly validator = ({ value }: AbstractControl): ValidationErrors | null => {
    const actual = this.clean(value).length;
    const required = this.length();
    return actual === 0 || actual === required ? null : { gogOtp: { actual, required } };
  };

  constructor() {
    if (this.ngControl) this.ngControl.valueAccessor = this;
  }

  ngDoCheck(): void {
    this.errorState.check();
    // Here, as a `formControl` on this element has no control yet when the component is created.
    const control = this.ngControl?.control ?? null;
    if (!control || control === this.validated) return;
    this.validated?.removeValidators(this.validator);
    control.addValidators(this.validator);
    this.validated = control;
    queueMicrotask(() => control.updateValueAndValidity());
  }

  writeValue(value: string | null): void {
    this.value.set(this.clean(value));
  }

  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  private clean(value: unknown): string {
    return String(value ?? '')
      .replace(REJECTED[this.type()], '')
      .slice(0, this.length());
  }

  protected onInput(): void {
    const input = this.inputRef().nativeElement;
    const typed = input.value;
    const next = this.clean(typed);
    if (next !== typed) {
      const caret = this.clean(typed.slice(0, input.selectionStart ?? typed.length)).length;
      input.value = next;
      input.setSelectionRange(caret, caret);
    }
    const caret = input.selectionStart ?? next.length;
    // In a full code the next key replaces the next character: there is no room to insert one.
    if (next.length === this.length() && caret < next.length) this.select(caret);
    else this.readSelection();

    if (next === this.value()) return;
    this.value.set(next);
    this.onChange(next);
    if (next.length === this.length()) this.gogComplete.emit(next);
  }

  protected onKeydown(event: KeyboardEvent): void {
    if (event.shiftKey || event.ctrlKey || event.altKey || event.metaKey) return;
    const { selectionStart, selectionEnd, value } = this.inputRef().nativeElement;
    const start = selectionStart ?? 0;
    // From everything selected, as Tab leaves it, an arrow goes to that end.
    const whole = (selectionEnd ?? 0) - start > 1;
    const last = value.length;
    const target: Record<string, number> = {
      ArrowLeft: whole ? 0 : start - 1,
      ArrowRight: whole ? last : start + 1,
      Home: 0,
      End: last,
    };
    if (!(event.key in target)) return;
    event.preventDefault();
    this.select(target[event.key]);
  }

  /**
   * The text under the cells is not laid out as they are, so a press is read off the cells. In place
   * of the browser's own answer, which would mark the cell it took the caret to until the release.
   */
  protected onMousedown(event: MouseEvent): void {
    // A double click selects the whole code, as it does in any field.
    if (event.button !== 0 || event.detail > 1) return;
    event.preventDefault();
    const cells = Array.from(
      this.rowRef().nativeElement.querySelectorAll<HTMLElement>('.gog-otp__cell'),
    );
    const index = cells.findIndex((cell) => event.clientX <= cell.getBoundingClientRect().right);
    this.select(index === -1 ? cells.length : index);
    this.inputRef().nativeElement.focus({ preventScroll: true });
  }

  /** Takes the character at `index`, so that a key replaces it, or stands after the last one. */
  private select(index: number): void {
    const input = this.inputRef().nativeElement;
    const { length } = input.value;
    const most = length === this.length() ? length - 1 : length;
    const start = Math.max(0, Math.min(index, most));
    input.setSelectionRange(start, Math.min(start + 1, length));
    this.readSelection();
  }

  protected onFocus(): void {
    this.readSelection();
    // Again once the browser has selected what it does on Tab.
    requestAnimationFrame(() => this.readSelection());
  }

  protected onBlur(): void {
    this.selection.set(null);
    this.onTouched();
  }

  protected readSelection(): void {
    const input = this.inputRef().nativeElement;
    if (input.ownerDocument.activeElement !== input) return;
    this.selection.set([input.selectionStart ?? 0, input.selectionEnd ?? 0]);
  }
}
