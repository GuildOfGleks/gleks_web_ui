import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  contentChild,
  computed,
  DoCheck,
  effect,
  inject,
  input,
  isDevMode,
  model,
  type Signal,
  signal,
  viewChild,
  type WritableSignal,
  booleanAttribute,
  untracked,
} from '@angular/core';
import { type AbstractControl, ControlValueAccessor, NgControl } from '@angular/forms';

import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GOG_NUMBER_HOST,
  GogClearableState,
  type GogErrorDisplay,
  GogErrorState,
  GogFloatLabelState,
  GogFloatLabelVariant,
  GogInputMode,
  GogInputType,
  GogSize,
  nextGogControlId,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import { GogIconComponent, type GogIconName } from '@guildofgleks/ui/icon';
import {
  type GogMask,
  type GogMaskTokens,
  type GogMaskValue,
  GogMaskController,
  compileMask,
  gogMaskValidator,
} from '@guildofgleks/ui/mask';

/** Built-in defaults, used when neither the instance input nor `GOG_CONFIG` supplies one. */
const DEFAULT_SIZE: GogSize = 'md';
const DEFAULT_ERROR_DISPLAY: GogErrorDisplay = 'manual';
const DEFAULT_SHOW_SPIN_BUTTONS = true;
const DEFAULT_LABELS = {
  clear: 'Clear',
  increment: 'Increment',
  decrement: 'Decrement',
  showPassword: 'Show password',
  hidePassword: 'Hide password',
} as const;
/** Native `stepUp()`/`stepDown()` default when `step` is left unset. */
const DEFAULT_STEP = 1;

/** Rounds to `step`'s own decimal precision, so e.g. repeated `0.1` steps don't drift to
 * `0.30000000000000004`. */
function roundToStep(value: number, step: number): number {
  const decimals = (String(step).split('.')[1] ?? '').length;
  return decimals === 0 ? Math.round(value) : Number(value.toFixed(decimals));
}

/**
 * Arbitrary markup in the field's leading slot — an icon, a button, a prefix label:
 *
 * ```html
 * <gog-inputfield label="Amount">
 *   <span gogInputAddonStart>€</span>
 * </gog-inputfield>
 *
 * <gog-inputfield label="Search">
 *   <button gogInputAddonStart type="button" aria-label="Search" (click)="run()">
 *     <gog-icon name="check" />
 *   </button>
 * </gog-inputfield>
 * ```
 *
 * The projected element is a normal DOM element: it carries its own `aria-label`, its own
 * click handler, and its own disabled state, so the component needs no input per capability —
 * which is why the `iconStartTemplate` / `iconStartFn` / `iconStartLabel` trio this replaced
 * could go in 21.5.0. `iconStart` — a bare icon name — stays, since that really is the common
 * case.
 */
@Directive({ selector: '[gogInputAddonStart]' })
export class GogInputAddonStartDirective {}

/**
 * Arbitrary markup in the field's trailing slot — see `GogInputAddonStartDirective`.
 *
 * On `type="password"` the addon renders beside the built-in show/hide toggle, and on
 * `type="number"` beside the stepper; both keep the field's outer edge, so a built-in control can
 * never be replaced by a decorative one.
 */
@Directive({ selector: '[gogInputAddonEnd]' })
export class GogInputAddonEndDirective {}

@Component({
  selector: 'gog-inputfield',
  imports: [GogIconComponent],
  templateUrl: './inputfield.component.html',
  styleUrl: './inputfield.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Drives the :host(.gog-host--auto-width) rule in the stylesheet — without this
    // binding the `fullWidth` input has no visible effect. Inverted from gog-button's
    // full-width class: this field is full width by default, so the class only appears
    // once a consumer opts *out* of that.
    '[class.gog-host--auto-width]': '!fullWidth()',
  },
})
export class GogInputfieldComponent implements ControlValueAccessor, DoCheck {
  readonly label = input('');
  /**
   * Names the field for assistive tech where there is no room for a visible `label`: a search box,
   * a table's column filter. Ignored when `label` is set. A `placeholder` is not a substitute, as
   * it goes away once there is text.
   */
  readonly ariaLabel = input('');
  readonly placeholder = input('');
  /** See `GogInputType` for why this is a subset of the native `type` list. */
  readonly type = input<GogInputType>('text');
  /** Defaults to 'current-password' for password fields, 'off' otherwise */
  readonly autocomplete = input('');
  /**
   * Native `readonly`: the value is still selectable, focusable and submitted with the form, but
   * cannot be edited. Distinct from `disabled`, which also takes the field out of the tab order,
   * greys it out and drops it from form submission.
   *
   * Suppresses the clear button and the number field's spin buttons for as long as it is on —
   * both promise an edit the field would refuse.
   */
  readonly readonly = input(false, { transform: booleanAttribute });
  /** Native `maxlength`. Unset (`null`), no limit is applied. */
  readonly maxlength = input<number | null>(null);
  /** Native `minlength`. Unset (`null`), no minimum is applied. */
  readonly minlength = input<number | null>(null);
  /** Native `pattern`, as a regular-expression source string. Unset (`''`), nothing is applied. */
  readonly pattern = input('');
  /**
   * Native `inputmode` — see `GogInputMode`. Unset, the browser infers a keyboard from `type`.
   */
  readonly inputMode = input<GogInputMode | null>(null);
  /**
   * Native `spellcheck`. Unset (`null`), the browser's own default applies; set `false` on
   * fields holding names, codes or identifiers, where the red underline is noise.
   */
  readonly spellcheck = input<boolean | null>(null);
  /** Only applied when `type="number"`. */
  readonly min = input<number | null>(null);
  /** Only applied when `type="number"`. */
  readonly max = input<number | null>(null);
  /** Only applied when `type="number"`. */
  readonly step = input<number | null>(null);
  /**
   * Whether a `type="number"` field shows the library's own increment/decrement buttons in
   * place of the browser's native (and inconsistently-styled across platforms) spin glyphs.
   * The native glyphs are always hidden on a number field regardless of this — off just means
   * no stepper UI at all, not a fallback to the native one. Arrow-key stepping on the focused
   * field keeps working either way; that's native `<input type="number">` behaviour, unrelated
   * to which glyphs are visible. Unset, falls back to `GOG_CONFIG.inputfield.showSpinButtons`,
   * then to `true`.
   */
  readonly showSpinButtons = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** aria-label for the number field's increment button. Unset, falls back to `GOG_CONFIG.labels.increment`. */
  readonly incrementLabel = input<string | undefined>(undefined);
  /** aria-label for the number field's decrement button. Unset, falls back to `GOG_CONFIG.labels.decrement`. */
  readonly decrementLabel = input<string | undefined>(undefined);
  readonly errorMessage = input('');
  /**
   * Formats the value to a fixed shape as it is typed — the same engine as `[gogMask]`, whose
   * JSDoc has the pattern language: `0` a digit, `a` a letter, `*` either, `\` escapes, anything
   * else a literal; an array for a value whose length varies. Unset (`null`), no mask. Has no
   * effect on `type="number"` or `"password"`.
   */
  readonly mask = input<GogMask | null>(null);
  /** Extra slot characters for `mask`, or overrides of `0`, `a` and `*`: `{ H: /[0-9a-f]/i }`. */
  readonly maskTokens = input<GogMaskTokens>({});
  /**
   * What a form gets from a masked field, and how a value written into it is read: the slot
   * characters alone (`'raw'`, the default) or the text as shown (`'formatted'`). The `value`
   * model is always the text as shown. A non-empty value that fills no pattern puts
   * `{ gogMask: { actual, required } }` on the field's form control.
   */
  readonly maskValue = input<GogMaskValue>('raw');
  /**
   * See `GogErrorDisplay`. Unset, falls back to `GOG_CONFIG.control.errorDisplay`, then to
   * `'manual'` — matching every other control in the library.
   */
  readonly errorDisplay = input<GogErrorDisplay | undefined>(undefined);
  readonly name = input('');
  /**
   * The `<input>`'s `id`. Left unset, the field generates one — the label's `for` and the error
   * message's `aria-describedby` both need a real id, and a field that is silently unlabelled
   * without one is the wrong default. Set this only when something outside the component has to
   * reference the input by a known id.
   */
  readonly inputId = input('');
  readonly disabled = input(false, { transform: booleanAttribute });
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  /**
   * Full width of the container by default, matching every other field-style control.
   * Set to `false` to shrink the field to fit its content instead.
   */
  readonly fullWidth = input(true, { transform: booleanAttribute });
  /** Default icon name for the leading icon. */
  readonly iconStart = input<GogIconName | ''>('');
  /**
   * Default icon name for the trailing icon. On `type="password"` it sits beside the reveal
   * toggle, and on `type="number"` beside the stepper.
   */
  readonly iconEnd = input<GogIconName | ''>('');
  /** aria-label for the reveal-password button, shown when `type` is `'password'`. Unset, falls back to `GOG_CONFIG.labels.showPassword`. */
  readonly showPasswordLabel = input<string | undefined>(undefined);
  /** aria-label for the hide-password button, shown once the password is revealed. Unset, falls back to `GOG_CONFIG.labels.hidePassword`. */
  readonly hidePasswordLabel = input<string | undefined>(undefined);
  /**
   * Whether to offer a clear button once the field has text. Unset, falls back to
   * `GOG_CONFIG.control.clearable`, then to `false`.
   */
  readonly clearable = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Accessible name for the clear button. Unset, falls back to `GOG_CONFIG.labels.clear`. */
  readonly clearAriaLabel = input<string | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.floatLabel.variant`, then to `'none'` (off). */
  readonly floatLabel = input<GogFloatLabelVariant | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.floatLabel.showPlaceholder`, then to `false`. */
  readonly floatLabelShowPlaceholder = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /**
   * Two-way bindable value: `[(value)]="signal"` or `[value]` / `(valueChange)`.
   * Always a string, including for `type="number"` — that field's `formControl`/
   * `formControlName` value is a `number` (or `null` when empty); the string here is only
   * the raw text shown in the native input.
   */
  readonly value = model<string>('');

  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly globalConfig = inject(GOG_CONFIG);
  /** Set when this is the field inside a `gog-numberfield`. */
  protected readonly numberHost = inject(GOG_NUMBER_HOST, { optional: true });
  private readonly cvaDisabled = signal(false);
  /** Instance input → `GOG_CONFIG` → the component's own default. See `resolveConfigured`. */
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.control?.size, DEFAULT_SIZE),
  );
  private readonly resolvedErrorDisplay = computed(() =>
    resolveConfigured(
      this.errorDisplay(),
      this.globalConfig.control?.errorDisplay,
      DEFAULT_ERROR_DISPLAY,
    ),
  );
  private readonly errorState =
    this.numberHost?.errorState ??
    new GogErrorState(this.errorMessage, this.resolvedErrorDisplay, this.ngControl);
  private readonly passwordVisible = signal(false);
  private readonly fieldElement = viewChild<ElementRef<HTMLInputElement>>('field');
  protected readonly compiledMask = computed(() => {
    const mask = this.mask();
    if (!mask || mask.length === 0 || this.type() === 'number' || this.type() === 'password') {
      return null;
    }
    return compileMask(mask, this.maskTokens());
  });
  private readonly maskController = new GogMaskController(
    () => this.fieldElement()?.nativeElement,
    () => this.compiledMask(),
  );
  private readonly maskValidator = gogMaskValidator(
    () => this.compiledMask(),
    () => this.maskValue(),
  );
  /** The form control the mask validator was added to — a `formControl` binding can swap it. */
  private maskValidated: AbstractControl | null = null;
  /** A digits-only mask asks for the numeric keyboard, unless `inputMode` says otherwise. */
  protected readonly effectiveInputMode = computed(
    () => this.inputMode() ?? (this.compiledMask()?.numeric ? 'numeric' : null),
  );
  /** Set from `(focus)`/`(blur)` on the `<input>` — see `onFocus`/`onBlur`. */
  protected readonly isFocused = signal(false);

  /**
   * The single size modifier, replacing one `[class.gog-input-wrapper--<size>]` binding per size.
   * Empty for `'md'`: that is this component's default size and has no modifier rule of its own — every `gog-input-wrapper--*` chain bottoms out at it.
   */
  protected readonly sizeClass = computed(() =>
    this.resolvedSize() === 'md' ? '' : `gog-input-wrapper--${this.resolvedSize()}`,
  );

  /** Instance input → `GOG_CONFIG.labels` → the built-in English default. */
  protected readonly resolvedClearLabel = computed(() =>
    resolveConfigured(this.clearAriaLabel(), this.globalConfig.labels?.clear, DEFAULT_LABELS.clear),
  );
  protected readonly resolvedIncrementLabel = computed(() =>
    resolveConfigured(
      this.incrementLabel(),
      this.globalConfig.labels?.increment,
      DEFAULT_LABELS.increment,
    ),
  );
  protected readonly resolvedDecrementLabel = computed(() =>
    resolveConfigured(
      this.decrementLabel(),
      this.globalConfig.labels?.decrement,
      DEFAULT_LABELS.decrement,
    ),
  );

  protected readonly resolvedShowSpinButtons = computed(() =>
    resolveConfigured(
      this.showSpinButtons(),
      this.globalConfig.inputfield?.showSpinButtons,
      DEFAULT_SHOW_SPIN_BUTTONS,
    ),
  );

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  /** Disabled and read-only both refuse edits; the affordances that offer one key off this. */
  protected readonly isNotEditable = computed(() => this.isDisabled() || this.readonly());
  protected readonly isPasswordField = computed(() => this.type() === 'password');
  protected readonly isNumberField = computed(() => this.type() === 'number');
  protected readonly hasSpinButtons = computed(
    () =>
      (this.numberHost?.showButtons() ??
        (this.isNumberField() && this.resolvedShowSpinButtons())) &&
      !this.readonly(),
  );
  /** Whether the text is a bare number, which has no letter to take its direction from. */
  protected readonly isPlainNumber = computed(
    () => this.numberHost?.editing() ?? this.isNumberField(),
  );
  /** Current field value as a number, or `null` while empty. */
  private readonly numericValue = computed(() => {
    if (this.numberHost) return this.numberHost.value();
    return this.value() === '' ? null : Number(this.value());
  });
  protected readonly isAtMin = computed(() => {
    const min = this.numberHost ? this.numberHost.min() : this.min();
    const current = this.numericValue();
    return min !== null && current !== null && current <= min;
  });
  protected readonly isAtMax = computed(() => {
    const max = this.numberHost ? this.numberHost.max() : this.max();
    const current = this.numericValue();
    return max !== null && current !== null && current >= max;
  });
  protected readonly effectiveType = computed(() =>
    this.isPasswordField() && this.passwordVisible() ? 'text' : this.type(),
  );
  protected readonly effectiveAutocomplete = computed(
    () => this.autocomplete() || (this.type() === 'password' ? 'current-password' : 'off'),
  );
  protected readonly hasError = this.errorState.hasError;
  protected readonly visibleError = this.errorState.visibleError;

  /** Fallback id, generated once per instance — see `resolvedInputId`. */
  private readonly autoId = nextGogControlId('gog-input');
  /** The consumer's `inputId` when given, otherwise the generated one. Never empty. */
  protected readonly resolvedInputId = computed(() => this.inputId() || this.autoId);
  /**
   * Only non-null while the error element is actually rendered — the template renders it on
   * `visibleError()`, and an `aria-describedby` pointing at an id that isn't in the DOM is worse
   * than none at all.
   */
  protected readonly errorId = computed(() =>
    this.visibleError() ? `${this.resolvedInputId()}-error` : null,
  );

  private readonly floatLabelState = new GogFloatLabelState(
    this.floatLabel,
    this.floatLabelShowPlaceholder,
    this.placeholder,
    this.isFocused,
    // "Has content" for a text field is simply a non-empty value.
    computed(() => this.value() !== ''),
    this.globalConfig,
  );

  private readonly clearableState = new GogClearableState(
    this.clearable,
    computed(() => this.value() !== ''),
    this.isNotEditable,
    this.globalConfig,
    () => false,
  );
  /** Whether to render the clear button right now — see `GogClearableState`. */
  protected readonly showClear = this.clearableState.isVisible;

  /**
   * Both the stepper and the clear button are on screen — only possible on a `clearable`
   * number field with a value. Drives `.gog-input-wrapper--spin-clear`, which widens the end
   * gutter and shifts the clear button clear of the stepper; without it the two overlap.
   */
  protected readonly hasSpinAndClear = computed(
    () => this.hasSpinButtons() && this.showClear() && !this.isPasswordField(),
  );

  protected readonly resolvedFloatLabel = this.floatLabelState.variant;
  protected readonly isFloatLabelActive = this.floatLabelState.isActive;
  protected readonly isFloatLabelFloated = this.floatLabelState.isFloated;
  protected readonly effectivePlaceholder = this.floatLabelState.effectivePlaceholder;

  /** Projected `gogInputAddonStart` element, if any. */
  protected readonly addonStart = contentChild(GogInputAddonStartDirective);
  /** Projected `gogInputAddonEnd` element, if any. */
  protected readonly addonEnd = contentChild(GogInputAddonEndDirective);

  /**
   * Drives the wrapper's `--icon-start` class, which widens the field's leading gutter. Counts
   * a projected addon as well as `iconStart`, or the addon would overlap the text.
   */
  protected readonly hasIconStart = computed(() => !!this.addonStart() || !!this.iconStart());

  /**
   * Rendered widths of the two addon slots, in px; 0 when there is none. The text gutter reserves
   * an icon's width, and an addon can be wider — `https://`, `kg`, a two-button group — so the
   * stylesheet takes the larger of the two. Measured, because the markup is the consumer's.
   */
  protected readonly addonStartWidth = signal(0);
  protected readonly addonEndWidth = signal(0);
  private readonly addonStartSlot = viewChild<ElementRef<HTMLElement>>('addonStartSlot');
  private readonly addonEndSlot = viewChild<ElementRef<HTMLElement>>('addonEndSlot');

  protected readonly passwordToggleIcon = computed<GogIconName>(() =>
    this.passwordVisible() ? 'eye-off' : 'eye',
  );
  /**
   * The end slot's only self-labelling control is the password toggle: a projected addon
   * carries its own `aria-label`, and a bare `iconEnd` is decorative.
   */
  protected readonly passwordToggleLabel = computed(() =>
    this.passwordVisible()
      ? resolveConfigured(
          this.hidePasswordLabel(),
          this.globalConfig.labels?.hidePassword,
          DEFAULT_LABELS.hidePassword,
        )
      : resolveConfigured(
          this.showPasswordLabel(),
          this.globalConfig.labels?.showPassword,
          DEFAULT_LABELS.showPassword,
        ),
  );
  protected readonly hasIconEnd = computed(
    () => this.showClear() || !!this.addonEnd() || !!this.iconEnd() || this.isPasswordField(),
  );
  /**
   * A password field that also has an end addon or `iconEnd`: both render, the toggle at the
   * edge and the other beside it. Drives `.gog-input-wrapper--toggle-pair`, which widens the
   * end gutter by one icon step.
   */
  protected readonly hasPasswordCompanion = computed(
    () => this.isPasswordField() && (!!this.addonEnd() || !!this.iconEnd()),
  );
  /**
   * The same pairing beside the stepper. The clear button still outranks the companion, so a
   * number field with something to clear shows `--spin-clear` instead.
   */
  protected readonly hasSpinCompanion = computed(
    () => this.hasSpinButtons() && !this.showClear() && (!!this.addonEnd() || !!this.iconEnd()),
  );

  /** `number` for a `type="number"` field (`null` when empty), `string` otherwise. */
  private _onChange: (val: string | number | null) => void = () => {};
  private _onTouched: () => void = () => {};

  constructor() {
    // Registering through NgControl instead of NG_VALUE_ACCESSOR keeps `this.ngControl`
    // available for `hasError` — providing NG_VALUE_ACCESSOR on the component while also
    // injecting NgControl would be a dependency cycle.
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
    trackWidth(this.addonStartSlot, this.addonStartWidth);
    trackWidth(this.addonEndSlot, this.addonEndWidth);

    // A value bound from outside (`[value]`, no form) is conformed like a typed one; the
    // field's own writes already are, and are recognised by being the controller's display.
    effect(() => {
      const value = this.value();
      const compiled = this.compiledMask();
      untracked(() => {
        if (!compiled || value === this.maskController.state.display) return;
        this.value.set(this.maskController.write(value, false).display);
      });
    });
    // A new pattern re-shapes what is there and re-judges it.
    effect(() => {
      this.compiledMask();
      untracked(() => {
        const { raw } = this.maskController.state;
        const state = raw
          ? this.maskController.write(raw, true)
          : this.maskController.write(this.value(), false);
        this.value.set(state.display);
        this.maskValidated?.updateValueAndValidity();
      });
    });
    effect(() => {
      const type = this.type();
      if (isDevMode() && this.mask() && (type === 'number' || type === 'password')) {
        console.warn(
          `gog-inputfield: mask has no effect with type="${type}" — a number input exposes no ` +
            'caret, and a password has no shape to show. Use type="text" or "tel".',
        );
      }
    });
  }

  ngDoCheck(): void {
    this.errorState.check();
    this.attachMaskValidator();
  }

  /**
   * Puts the mask's validator on the field's form control. Here rather than in `ngOnInit`: a
   * `formControl` directive on the same element gets its control after this component's init.
   * Validity is refreshed a microtask later, outside the check that found the control.
   */
  private attachMaskValidator(): void {
    const control = this.ngControl?.control ?? null;
    if (!control || control === this.maskValidated) return;
    this.maskValidated?.removeValidators(this.maskValidator);
    control.addValidators(this.maskValidator);
    this.maskValidated = control;
    queueMicrotask(() => control.updateValueAndValidity());
  }

  writeValue(val: string | number | null): void {
    const text = val === null || val === undefined ? '' : String(val);
    if (this.compiledMask()) {
      this.value.set(this.maskController.write(text, this.maskValue() === 'raw').display);
      return;
    }
    this.value.set(text);
  }

  registerOnChange(fn: (val: string | number | null) => void): void {
    this._onChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this._onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  protected togglePasswordVisibility(): void {
    this.passwordVisible.update((visible) => !visible);
  }

  onInput(event: Event): void {
    const input = event.target as HTMLInputElement;
    if (this.compiledMask()) {
      // `null` while an IME composition is open: the text is not final, so nothing is emitted.
      this.emitMasked(this.maskController.input());
      return;
    }
    this.value.set(input.value);

    if (this.isNumberField()) {
      this._onChange(input.value === '' ? null : input.valueAsNumber);
      return;
    }

    this._onChange(input.value);
  }

  protected onKeydown(event: KeyboardEvent): void {
    this.emitMasked(this.maskController.keydown(event));
  }

  protected onCompositionStart(): void {
    this.maskController.compositionStart();
  }

  protected onCompositionEnd(): void {
    this.emitMasked(this.maskController.compositionEnd());
  }

  private emitMasked(state: { display: string } | null): void {
    if (!state) return;
    this.value.set(state.display);
    this._onChange(this.maskController.value(this.maskValue()));
  }

  /** Increments (`direction: 1`) or decrements (`direction: -1`) by `step`, clamped to min/max. */
  protected stepValue(direction: 1 | -1): void {
    if (this.isNotEditable()) return;
    if (this.numberHost) {
      this.numberHost.stepBy(direction);
      return;
    }

    const step = this.step() ?? DEFAULT_STEP;
    const current = this.numericValue() ?? this.min() ?? 0;
    let next = roundToStep(current + direction * step, step);

    const min = this.min();
    const max = this.max();
    if (min !== null) next = Math.max(next, min);
    if (max !== null) next = Math.min(next, max);

    this.value.set(String(next));
    this._onChange(next);
  }

  /**
   * Clears the field and notifies any attached form.
   *
   * The value written to the form control has to match what `onInput` writes when the user
   * empties the field by hand — `null` for a number field, `''` otherwise. Emitting `''` for a
   * number field put a string into a control typed `number | null`, which then failed
   * `Validators.min`-style checks and round-tripped the wrong type to the server.
   */
  protected clearValue(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.maskController.write('', true);
    this.value.set('');
    this._onChange(this.isNumberField() ? null : '');
    this._onTouched();
  }

  /** Puts the cursor in the field. */
  focus(options?: FocusOptions): void {
    this.fieldElement()?.nativeElement.focus(options);
  }

  onFocus(): void {
    this.isFocused.set(true);
  }

  onBlur(): void {
    this.isFocused.set(false);
    this._onTouched();
  }
}

/**
 * Keeps `width` at the slot's rendered inline size while the slot exists, and at 0 when it does
 * not. A browser-only measurement: without `ResizeObserver` (the server) the value stays 0 and the
 * gutter falls back to an icon's width, which is what it was before addons were measured.
 */
function trackWidth(
  slot: Signal<ElementRef<HTMLElement> | undefined>,
  width: WritableSignal<number>,
): void {
  effect((onCleanup) => {
    const element = slot()?.nativeElement;
    if (!element || typeof ResizeObserver === 'undefined') {
      width.set(0);
      return;
    }
    const observer = new ResizeObserver(([entry]) =>
      width.set(entry.borderBoxSize?.[0]?.inlineSize ?? element.offsetWidth),
    );
    observer.observe(element);
    onCleanup(() => observer.disconnect());
  });
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogInputfieldComponent`. Removed in 22.0.0. */
export const InputfieldComponent = GogInputfieldComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogInputfieldComponent`. Removed in 22.0.0. */
export type InputfieldComponent = GogInputfieldComponent;
