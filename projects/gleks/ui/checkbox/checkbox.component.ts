import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChild,
  inject,
  input,
  isDevMode,
  model,
  signal,
  booleanAttribute,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import {
  GOG_CHECKABLE_CONTROL_PADDING,
  GOG_CHECKABLE_CONTROL_SIZE_MAP,
  GOG_CONFIG,
  GogSize,
  isSameOptionValue,
  resolveConfigured,
} from '@guildofgleks/ui/shared';

/** Built-in defaults, used when neither the instance input nor `GOG_CONFIG` supplies one. */
const DEFAULT_SIZE: GogSize = 'md';

/**
 * Custom markup for the checkbox's tick:
 *
 * ```html
 * <ng-template gogCheckboxIcon><my-icon /></ng-template>
 * ```
 */
@Directive({ selector: '[gogCheckboxIcon]' })
export class GogCheckboxIconDirective {
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

@Component({
  selector: 'gog-checkbox',
  imports: [GogIconComponent],
  templateUrl: './checkbox.component.html',
  styleUrl: './checkbox.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[style.--gog-checkbox-box-size]': 'boxSize()',
    '[style.--gog-checkbox-label-size]': 'labelSize()',
    '[style.--gog-checkbox-icon-size]': 'iconSize()',
    '[style.--gog-checkbox-padding]': 'checkboxPadding',
    // Drives the :host(.gog-host--full-width) rules in the stylesheet — without this
    // binding the `fullWidth` input has no visible effect.
    '[class.gog-host--full-width]': 'fullWidth()',
  },
})
export class GogCheckboxComponent implements ControlValueAccessor {
  readonly label = input('');
  readonly ariaLabel = input('');
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  readonly indeterminate = input(false, { transform: booleanAttribute });
  readonly disabled = input(false, { transform: booleanAttribute });
  readonly fullWidth = input(false, { transform: booleanAttribute });
  /**
   * This checkbox's member of an array-valued group. Set, the form value is an array and checking
   * adds `value` to it, unchecking removes it — several checkboxes bound to one control, anywhere
   * in the template. Unset (the default), the checkbox is binary and its form value a boolean.
   * Membership uses the same equality as `gog-select`: primitives as strings, objects by identity.
   */
  readonly value = input<unknown>(undefined);
  /** Projected `gogCheckboxIcon` template, replacing the built-in tick. */
  protected readonly checkIconSlot = contentChild(GogCheckboxIconDirective);

  /**
   * Two-way bindable checked state: `[(checked)]="signal"`.
   * This is the same state Angular Forms drives via `writeValue`/`registerOnChange`
   * when the component is used with `formControlName`/`[formControl]`.
   * Don't wire both a form directive AND `[(checked)]` to the same instance —
   * pick one, otherwise you end up with two competing sources of truth.
   */
  readonly checked = model<boolean>(false);
  private readonly globalConfig = inject(GOG_CONFIG);
  /** Instance input → `GOG_CONFIG` → the component's own default. See `resolveConfigured`. */
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.control?.size, DEFAULT_SIZE),
  );
  protected readonly controlSize = computed(
    () => GOG_CHECKABLE_CONTROL_SIZE_MAP[this.resolvedSize()],
  );
  protected readonly boxSize = computed(() => this.controlSize().boxSize);
  protected readonly checkboxPadding = GOG_CHECKABLE_CONTROL_PADDING;
  protected readonly labelSize = computed(() => this.controlSize().labelSize);
  protected readonly iconSize = computed(() => this.controlSize().indicatorSize);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  private readonly cvaDisabled = signal(false);
  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());

  constructor() {
    // Registering through NgControl instead of NG_VALUE_ACCESSOR matches the pattern used
    // by every other form control in the library — providing NG_VALUE_ACCESSOR on the
    // component while also injecting NgControl would be a dependency cycle.
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
  }

  writeValue(val: unknown): void {
    this.checked.set(this.inGroup() ? this.isMemberOf(val) : ((val as boolean | null) ?? false));
  }

  registerOnChange(fn: (val: unknown) => void): void {
    this.onCheckedChange = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
  }

  onInputChange(event: Event): void {
    if (this.isDisabled()) return;
    const input = event.target as HTMLInputElement;
    const next = input.checked;
    /*
     * The browser clears `indeterminate` on a press. This component draws the dash from its own
     * input rather than from the property, so the rendering is unaffected — but the binding's
     * value has not changed, so Angular writes nothing back and the DOM property is left
     * disagreeing with what is on screen. That matters to anything reading the element instead
     * of the component: a consumer's `input:indeterminate` rule, a test, an automation script.
     */
    input.indeterminate = this.indeterminate();
    this.checked.set(next);
    this.onCheckedChange(this.inGroup() ? this.nextGroupValue(next) : next);
    this.onTouched();
  }

  onBlur(): void {
    if (this.isDisabled()) return;
    this.onTouched();
  }

  private inGroup(): boolean {
    return this.value() !== undefined;
  }

  private isMemberOf(group: unknown): boolean {
    if (group == null) return false;
    if (!Array.isArray(group)) {
      this.warnNotAnArray(group);
      return false;
    }
    return group.some((item) => isSameOptionValue(item, this.value()));
  }

  /**
   * The group's array after this press, built from the control's **live** value. Reactive Forms
   * does not write a change reported by one accessor back to the other accessors of the same
   * control, so a sibling's earlier press is only visible here, never in anything this instance
   * was last told. Without a control there is no group array to read, and the result starts empty.
   */
  private nextGroupValue(checked: boolean): unknown[] {
    const live: unknown = this.ngControl?.value;
    const current = Array.isArray(live) ? live : [];
    const own = this.value();
    const without = current.filter((item) => !isSameOptionValue(item, own));
    return checked ? [...without, own] : without;
  }

  private warned = false;
  private warnNotAnArray(found: unknown): void {
    if (this.warned || !isDevMode()) return;
    this.warned = true;
    console.warn(
      `[gog-checkbox] has a \`value\`, so its form control should hold an array of the checked values, ` +
        `but it holds ${JSON.stringify(found)}. Bind a FormControl<T[]>, or drop \`value\` for a boolean checkbox.`,
    );
  }

  private onCheckedChange: (val: unknown) => void = () => {};

  private onTouched: () => void = () => {};
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogCheckboxComponent`. Removed in 22.0.0. */
export const CheckboxComponent = GogCheckboxComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogCheckboxComponent`. Removed in 22.0.0. */
export type CheckboxComponent = GogCheckboxComponent;
