import {
  afterNextRender,
  computed,
  contentChild,
  Directive,
  inject,
  Injector,
  input,
  Signal,
  signal,
  TemplateRef,
} from '@angular/core';

import {
  configurableBooleanAttribute,
  getByPath,
  type GogOptionAccessor,
  handleRovingFocusKeydown,
  isRovingFocusKey,
  isSameOptionValue,
  nextRovingFocusIndex,
  readOption,
  readOptionLabel,
  readOptionValue,
  resolveConfigured,
  resolveCssLengthPx,
  resolveLengthToken,
  resolveRipple,
  type RovingFocusKey,
} from '@guildofgleks/ui/shared';
import { GogVirtualWindow } from '@guildofgleks/ui/shared/virtual';

import { GogDropdownFieldBase, readPx } from './dropdown-field-base';

/** Context handed to a `gogDropdownChevron` template. */
export interface GogDropdownChevronContext {
  /** Whether the panel is open. */
  $implicit: boolean;
  open: boolean;
}

/**
 * Custom markup for the trigger's chevron, on `gog-select` and `gog-multiselect`. The library turns
 * only its own default chevron; a custom one keeps the orientation it is drawn in and gets `open`
 * to show the state itself — the rule `gogAccordionChevron` follows:
 *
 * ```html
 * <gog-select [options]="opts">
 *   <ng-template gogDropdownChevron let-open>
 *     <gog-icon [name]="open ? 'chevron-up' : 'chevron-down'" />
 *   </ng-template>
 * </gog-select>
 * ```
 *
 * On `gog-autocomplete` it replaces the chevron of `showDropdownButton`, and shows nothing without it.
 */
@Directive({ selector: '[gogDropdownChevron]' })
export class GogDropdownChevronDirective {
  readonly templateRef = inject<TemplateRef<GogDropdownChevronContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: GogDropdownChevronDirective,
    _context: unknown,
  ): _context is GogDropdownChevronContext {
    return true;
  }
}

/** Context handed to a `gogDropdownValue` template. */
export interface GogDropdownValueContext<TOption> {
  /** The chosen option, untouched. */
  $implicit: TOption;
  /** Its resolved label. */
  label: string;
}

/**
 * Custom markup for what a closed `gog-select` shows of the chosen option; the placeholder is not
 * affected. It stands inside the field's own button, so nothing in it can be a control:
 *
 * ```html
 * <gog-select [options]="users" optionLabel="fullName" optionValue="id" [(value)]="userId">
 *   <ng-template gogDropdownValue [gogDropdownValueTypeOf]="users" let-user>
 *     <code>{{ user.code }}</code> {{ user.fullName }}
 *   </ng-template>
 * </gog-select>
 * ```
 */
@Directive({ selector: '[gogDropdownValue]' })
export class GogDropdownValueDirective<TOption = unknown> {
  readonly templateRef = inject<TemplateRef<GogDropdownValueContext<TOption>>>(TemplateRef);

  /** Types the template's context, as `gogDropdownOptionTypeOf` does; never read at runtime. */
  readonly gogDropdownValueTypeOf = input<readonly TOption[]>();

  static ngTemplateContextGuard<TOption>(
    _dir: GogDropdownValueDirective<TOption>,
    _context: unknown,
  ): _context is GogDropdownValueContext<TOption> {
    return true;
  }
}

/** Context handed to a `gogDropdownOption` template. */
export interface GogDropdownOptionContext<TOption> {
  /** The consumer's own option object, untouched. */
  $implicit: TOption;
  selected: boolean;
  disabled: boolean;
  /** The resolved label, so a custom row can decorate it rather than re-derive it. */
  label: string;
}

/**
 * Custom markup for one option row, on `gog-select`, `gog-multiselect` and `gog-autocomplete`:
 *
 * ```html
 * <gog-select [options]="users" optionLabel="fullName" optionValue="id" [(value)]="userId">
 *   <ng-template gogDropdownOption [gogDropdownOptionTypeOf]="users" let-user let-selected="selected">
 *     <img [src]="user.avatar" alt="" /> {{ user.fullName }}
 *   </ng-template>
 * </gog-select>
 * ```
 *
 * Without `gogDropdownOptionTypeOf`, `let-user` is `unknown` and the first property read fails
 * to compile under `strictTemplates`.
 */
@Directive({ selector: '[gogDropdownOption]' })
export class GogDropdownOptionDirective<TOption = unknown> {
  readonly templateRef = inject<TemplateRef<GogDropdownOptionContext<TOption>>>(TemplateRef);

  /**
   * Types the template's context; never read at runtime. Nothing else in a template tells the
   * compiler what `TOption` is, so bind the same array as the component's `options` and the
   * row's `let-` variable is checked against it. Named apart from the selector on purpose: an
   * input called `gogDropdownOption` would turn every bare `<ng-template gogDropdownOption>`
   * into a string binding to it.
   */
  readonly gogDropdownOptionTypeOf = input<readonly TOption[]>();

  static ngTemplateContextGuard<TOption>(
    _dir: GogDropdownOptionDirective<TOption>,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars -- only used as a type guard
    ctx: unknown,
  ): ctx is GogDropdownOptionContext<TOption> {
    return true;
  }
}

/**
 * The shape the listbox controls assume when their accessor inputs are left at their defaults.
 *
 * It is no longer required: `optionLabel` / `optionValue` / `optionDisabled` accept any property
 * path or function, so a consumer can pass their own DTO straight through. This interface just
 * describes what the *default* accessors (`'name'` / `'id'` / `'disabled'`) expect to find.
 */
export interface GogDropdownOption {
  id: string | number;
  name: string;
  disabled?: boolean;
}

/** Used only if a subclass's `optionHeightToken` isn't declared anywhere in the cascade. */
const FALLBACK_OPTION_HEIGHT = 40;

/**
 * Shared behaviour for the listbox-style controls, on top of `GogDropdownFieldBase`: the options
 * and how to read them, keyboard navigation and windowing. Subclasses supply only what actually
 * differs — the value type, the panel markup, and the BEM class names used to find the trigger
 * and the options.
 *
 * Exported because it appears in the public type signatures of the components that
 * extend it; it is not meant to be used or subclassed by consumers.
 */
@Directive()
export abstract class GogDropdownBase<
  TValue,
  TOption = GogDropdownOption,
> extends GogDropdownFieldBase<TValue> {
  /**
   * Your own objects, read by the accessors below, or plain strings and numbers: `['Kyiv', 'Lviv']`.
   * A plain option is its own text and value, and a property path is not looked for in it.
   */
  readonly options = input<readonly TOption[]>([]);
  /**
   * How to read an option's visible text — a property path (`'name'`, `'profile.title'`) or a
   * function. Defaults to `'name'`, matching `GogDropdownOption`.
   */
  readonly optionLabel = input<GogOptionAccessor<TOption, string>>('name');
  /**
   * How to read the value this control emits for an option. A property path or a function, or
   * `null` to emit **the option object itself** — which is what lets a consumer keep their own
   * DTO end to end instead of mapping ids back to objects on every change.
   *
   * Defaults to `'id'`, matching `GogDropdownOption`, so existing code is unaffected.
   */
  readonly optionValue = input<GogOptionAccessor<TOption, unknown> | null>('id');
  /**
   * The property, or path to one, that identifies a value which is an object: `dataKey="id"` with
   * `[optionValue]="null"`. Without it objects are compared by identity, so an option that a server
   * sent again as a new object is not shown as the chosen one.
   */
  readonly dataKey = input('');
  /** How to read whether an option is disabled. Defaults to `'disabled'`. */
  readonly optionDisabled = input<GogOptionAccessor<TOption, boolean>>('disabled');
  /**
   * How an option is matched against the query. Left null, the resolved `optionLabel` is
   * matched case-insensitively as a substring — pass a function to search other fields, match
   * on a prefix, or plug in your own fuzzy matcher.
   */
  readonly filterMatch = input<((option: TOption, query: string) => boolean) | null>(null);
  /**
   * Press ripple on the panel's options. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then
   * to `false`. The trigger itself never ripples — it is a field, not a button.
   */
  readonly ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Projected `gogDropdownOption` template, if the consumer supplied one. */
  protected readonly optionSlot = contentChild(GogDropdownOptionDirective);

  /** An option's visible text, via `optionLabel`. */
  protected labelOf(option: TOption): string {
    return readOptionLabel(option, this.optionLabel());
  }

  /**
   * The value this control emits for an option, via `optionValue` — or the option object
   * itself when `optionValue` is `null`.
   */
  protected override valueOf(option: TOption): unknown {
    return readOptionValue(option, this.optionValue());
  }

  /** Whether an option is disabled, via `optionDisabled`. Anything falsy counts as enabled. */
  protected isOptionDisabled(option: TOption): boolean {
    return !!readOption(option, this.optionDisabled());
  }

  /** Context for a projected `gogDropdownOption` row. */
  protected optionContext(option: TOption, selected: boolean): GogDropdownOptionContext<TOption> {
    return {
      $implicit: option,
      selected,
      disabled: this.isOptionDisabled(option),
      label: this.labelOf(option),
    };
  }

  /** Shared by all three controls to match a resolved option value against the current value. */
  protected sameValue(a: unknown, b: unknown): boolean {
    const dataKey = this.dataKey();
    if (dataKey && a !== null && b !== null && typeof a === 'object' && typeof b === 'object') {
      const key = getByPath(a, dataKey);
      // Two objects that both lack the key are not the same one.
      if (key != null) return isSameOptionValue(key, getByPath(b, dataKey));
    }
    return isSameOptionValue(a, b);
  }

  /** BEM class of one option button, used to collect keyboard-navigable elements. */
  protected abstract readonly optionClass: string;
  /**
   * Spacing tokens feeding the height estimate. Overridable so each control keeps the
   * `--gog-<block>-*` names it already exposes to consumers for theming.
   */
  /**
   * The gap **between rows**, as a seed for the first frame. Like `optionHeightToken`, the real
   * value is measured from the rendered list and replaces this.
   *
   * **Read the options container's CSS before pointing this at a token, not the token's name.**
   * Two of the three controls name a token `--gog-<block>-option-gap` and use it for the gap
   * *inside* a row — between the check mark and the label — with no gap between rows at all.
   * Seeding from it added 12px per row of panel that does not exist. Only `gog-multiselect`'s
   * options container declares a `gap`, and only it overrides this.
   */
  protected readonly optionGapToken: string = '--gog-dropdown-option-gap';
  protected readonly optionsPaddingToken: string = '--gog-dropdown-options-padding';
  /** Estimated row height fed into the placement math; not a real layout property. */
  protected readonly optionHeightToken: string = '--gog-dropdown-option-height';
  private readonly injector = inject(Injector);
  protected readonly rippleEnabled = resolveRipple(this.ripple, this.globalConfig);
  /**
   * The options actually rendered. Everything downstream — the loops, the keyboard navigation
   * target list, the panel height estimate, and multiselect's select-all — reads this rather
   * than `options()`. A subclass that narrows the list overrides this one signal — the panel's
   * search box in `GogFilterableDropdownBase`, the typed query in `gog-autocomplete` — so
   * filtering stays consistent instead of only hiding rows visually.
   */
  protected readonly visibleOptions: Signal<readonly TOption[]> = computed(() => this.options());

  /**
   * Scrolls `index` into view **without moving focus**, which is what a combobox needs: focus
   * stays in the text field and the highlight is pointed at with `aria-activedescendant`, so
   * nothing scrolls the row into view on its own the way focusing it would.
   */
  protected revealOption(index: number): void {
    const offset = this.virtualWindow.scrollOffsetFor(index);
    if (offset !== null) this.setPanelScrollTop(offset);
  }

  /** Puts the scroller, the window and the keyboard's idea of "here" back at the top together. */
  protected resetPanelScroll(): void {
    this.activeOptionIndex.set(-1);
    this.setPanelScrollTop(0);
  }

  /**
   * Moves the scroller and the window's own idea of where it is, in that order and in the same
   * turn.
   *
   * The signal is written here rather than waiting for the scroller to echo the change back
   * through `(gogScroll)`: that echo is coalesced into an animation frame, so a keyboard move
   * that scrolled would compute its new range one frame after it moved focus -- which is one
   * frame during which the row it is trying to focus has not been rendered.
   */
  private setPanelScrollTop(top: number): void {
    this.panelViewport.update((viewport) => ({ ...viewport, scrollTop: top }));

    const viewport = this.panelViewportElement();
    if (!viewport) return;
    // Feature-detected rather than assumed, for the reason `gog-autocomplete` records against
    // `scrollIntoView`: jsdom implements neither, and an unhandled throw here fails a whole test
    // run rather than this line. Assigning `scrollTop` is the equivalent every host does have.
    if (typeof viewport.scrollTo === 'function') {
      viewport.scrollTo({ top, behavior: 'auto' });
    } else {
      viewport.scrollTop = top;
    }
  }

  /**
   * `gog-scroll`'s scrolling element inside the open panel, found in the DOM rather than with a
   * `viewChild`: an appended panel is attached to `<body>` as its own change-detection root, so a
   * view query on this component does not reach it.
   */
  private panelViewportElement(): HTMLElement | null {
    if (!this.isBrowser) return null;
    const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
    return scope.querySelector<HTMLElement>('.gog-scroll__viewport');
  }

  /** Measured once per open rather than per scroll tick — see `refreshPanelMetrics`. */
  private optionGap = 0;
  private optionsPadding = 0;
  private optionHeight = FALLBACK_OPTION_HEIGHT;
  /**
   * A real row's height, once one has ever been rendered. `null` until then.
   *
   * The token this class reads for `optionHeight` calls itself an estimate, and it is a bad one:
   * measured against a rendered row in all eleven shipped themes it is wrong in every one, from
   * -0.62px (`terminal`) to +8.38px (`parchment`), and low in ten of them. No static value can be
   * right -- the same `parchment` row is 48.38px at `--gog-density: 1` and 42.38px at 0.85,
   * because the height is padding plus leading plus border and a theme or a consumer can move
   * every term.
   *
   * That matters because the estimate is not decorative: `estimatePanelHeight` multiplies it by
   * the option count and `resolveDropdownDirection` opens the panel up or down on the result. Low
   * by 7px a row means a five-row panel judged to fit below when it needs 37px more than there is.
   * Only short lists were ever affected -- above `panelMaxHeightToken` the cap dominates and the
   * error is masked -- which is why it went unseen.
   */
  private measuredOptionHeight: number | null = null;
  /**
   * The real gap between two rows, once a list has ever rendered. `null` until then.
   *
   * Measured for the same reason the row height is, and it came out of the same audit: the token
   * `optionGapToken` seeds from is the *inside* of a row in two of the three controls (mark to
   * label), while their options containers declare no row gap at all. Reading the container is
   * exact where reading a token is a guess about what the token means.
   */
  private measuredOptionGap: number | null = null;
  private measureFrame: number | null = null;
  // ── Windowing ────────────────────────────────────────────────────────────────
  //
  // See `docs/virtualization.md`. The arithmetic is `GogVirtualWindow`'s; what lives here is
  // everything that touches the page: what the row pitch really is, how tall the scroller
  // actually became, where it is scrolled to, and which index the keyboard is on.

  /**
   * Whether this instance windows its list. Resolved the same way every other dropdown setting
   * is: instance input, then `GOG_CONFIG.dropdown.virtualize`, then off.
   *
   * **Off by default and never switched on automatically.** A windowed list and a plain one
   * differ under `Ctrl+F`, under a screen reader's "list all items", and under any consumer CSS
   * that targets `:last-child`; flipping that at a row-count threshold would make the component's
   * behaviour depend on how much data happened to arrive, which works in development and
   * surprises in production. `GOG_CONFIG.ripple.enabled` is off by default for the same reason.
   */
  protected readonly resolvedVirtualize = computed(() =>
    resolveConfigured(this.virtualizeRequest(), this.globalConfig.dropdown?.virtualize, false),
  );

  /**
   * The subclass's own `virtualize` input, if it offers one.
   *
   * A subclass overrides this with its input rather than the base declaring one, so a control
   * that has not adopted windowing yet does not inherit a public input that does nothing. Read
   * only from inside a `computed`, which is what lets a subclass field override a base field
   * that was initialised first.
   */
  protected readonly virtualizeRequest: Signal<boolean | undefined> = signal(undefined);

  /**
   * How far apart two rows start, in px: the row's own height plus whatever gap the list puts
   * between rows. Seeded from the tokens and replaced by the measurement, exactly as the
   * placement estimate is -- and for a window it matters more, because the error accumulates
   * once per row instead of once per panel.
   */
  protected readonly rowPitch = signal(0);

  /**
   * The gap alone, as a signal, because `spacerHeight` needs it from inside a `computed` and the
   * cached `measuredOptionGap` beside it is a plain field -- a computed reading that would be
   * correct only by the accident of `rowPitch` changing in the same statement.
   */
  private readonly rowGap = signal(0);

  /**
   * The scroller's real geometry, fed from `gog-scroll`'s own `(gogScroll)`.
   *
   * The plan called for a `ResizeObserver` on the scroller; it is not needed, because the
   * scroller already runs one and already coalesces scroll and resize into a single
   * rAF-batched emission carrying both numbers. A second observer would have measured the same
   * element one frame later.
   *
   * `height` is the viewport's `clientHeight`, never `--gog-*-panel-max-height`: that token is a
   * cap, and a panel with three options is three rows tall.
   */
  protected readonly panelViewport = signal<{ scrollTop: number; height: number }>({
    scrollTop: 0,
    height: 0,
  });

  private readonly virtualWindow = new GogVirtualWindow({
    count: computed(() => this.visibleOptions().length),
    rowHeight: this.rowPitch,
    viewportHeight: computed(() => this.panelViewport().height),
    scrollTop: computed(() => this.panelViewport().scrollTop),
  });

  /** Index into `visibleOptions()` of the row the keyboard is on, or -1 for none. */
  protected readonly activeOptionIndex = signal(-1);

  /** The slice of `visibleOptions()` actually stamped into the panel. */
  protected readonly optionWindow = computed(() =>
    this.resolvedVirtualize()
      ? this.virtualWindow.range()
      : { start: 0, end: this.visibleOptions().length },
  );

  /**
   * What the template loops over. Identical to `visibleOptions()` when not windowing, and the
   * same array instance, so nothing re-renders for the sake of a slice that changed nothing.
   */
  protected readonly renderedOptions = computed(() => {
    const all = this.visibleOptions();
    const { start, end } = this.optionWindow();
    return start === 0 && end === all.length ? all : all.slice(start, end);
  });

  /**
   * Filler above and below the rendered rows, in px.
   *
   * Spacers rather than absolute positioning: the rows stay flex children of the same container,
   * so every gap, selector and `:last-child` the component already relies on keeps working. See
   * `GogVirtualWindow`'s own note for why that trade is worth making for a one-column list.
   */
  protected readonly padBefore = computed(() =>
    this.resolvedVirtualize() ? this.spacerHeight(this.virtualWindow.padBefore()) : 0,
  );
  protected readonly padAfter = computed(() =>
    this.resolvedVirtualize() ? this.spacerHeight(this.virtualWindow.padAfter()) : 0,
  );

  /**
   * A spacer's own height, less the gap the flex column puts either side of it.
   *
   * A spacer is a flex child like a row, so a list that declares `gap` gets one *around the
   * spacer too* -- and the window's padding already accounts for every gap in the rows it stands
   * in for. Left uncorrected, an open panel is two gaps too tall and every rendered row sits one
   * gap lower than its index says. It is a constant, not an accumulating error, which is exactly
   * why it would have survived review: at `gog-multiselect`'s 4px nothing looks wrong, it is just
   * 4px wrong everywhere.
   *
   * `gog-select` and `gog-autocomplete` declare no row gap, so this subtracts nothing there. The
   * subtraction can never go negative on a spacer that exists: any non-zero padding is at least
   * one whole row, and a row is taller than the gap beside it.
   */
  private spacerHeight(padding: number): number {
    if (padding <= 0) return 0;
    return Math.max(0, padding - this.rowGap());
  }

  /**
   * A windowed listbox holds twenty `role="option"` children and has to announce ten thousand.
   *
   * Set only while windowing. An unwindowed list has every option in the DOM, and the browser's
   * own count is then both correct and free -- restating it would be one more thing to keep true.
   */
  protected readonly ariaSetSize = computed(() =>
    this.resolvedVirtualize() ? this.visibleOptions().length : null,
  );

  /** The real position of a rendered row in the full list, 1-based, or null when not windowing. */
  protected ariaPosInSet(renderedIndex: number): number | null {
    return this.resolvedVirtualize() ? this.optionWindow().start + renderedIndex + 1 : null;
  }

  /** `(gogScroll)` on the panel's `gog-scroll`. */
  protected onPanelScroll(metrics: { scrollTop: number; clientHeight: number }): void {
    this.panelViewport.update((viewport) => ({
      scrollTop: metrics.scrollTop,
      // A zero is "not laid out yet", not "no viewport": the scroller's first emission comes
      // from its own `afterNextRender`, which can land before the panel has a height. Taking it
      // literally would throw away the seed and render the whole list for a frame -- the one
      // thing the seed exists to prevent -- and then render it again once the real height
      // arrived. The last number known to be real is a better answer than a zero.
      height: metrics.clientHeight > 0 ? metrics.clientHeight : viewport.height,
    }));
    this.releaseFocusLeavingTheWindow();
  }

  /**
   * A row that scrolls out of the window is unmounted, and an unmounted element holding focus
   * drops it on `<body>` -- where an open panel has no keyboard at all: Escape does not close it
   * and the arrows scroll the page instead of the list.
   *
   * So a mouse scroll that would take the focused row away hands focus back to the trigger,
   * which is a state both Escape and ArrowDown work from. Checked here rather than in an effect
   * because this runs *before* the re-render, while the row still exists and can still be asked
   * whether it is the focused one -- after the unmount that question has no answer.
   *
   * This is the price of windowing that a plain list does not pay, and the reason it is opt-in.
   */
  private releaseFocusLeavingTheWindow(): void {
    const active = this.activeOptionIndex();
    if (!this.isBrowser || !this.resolvedVirtualize() || active < 0) return;

    const { start, end } = this.optionWindow();
    if (active >= start && active < end) return;

    this.activeOptionIndex.set(-1);

    const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
    const focused = this.document.activeElement;
    if (
      focused instanceof HTMLElement &&
      scope.contains(focused) &&
      focused.classList.contains(this.optionClass)
    ) {
      this.focusTrigger();
    }
  }

  protected override open(): void {
    if (this.isDisabled() || this.isOpen()) return;
    super.open();
    this.scheduleOptionMeasure();
  }

  protected override onPanelGone(): void {
    if (this.measureFrame === null) return;
    cancelAnimationFrame(this.measureFrame);
    this.measureFrame = null;
  }

  /**
   * Gives the window numbers to work from before anything has rendered.
   *
   * Without this the first frame has a viewport height of zero, which `GogVirtualWindow`
   * deliberately reads as "render everything" -- correct, and exactly the 10 000 rows the window
   * exists to avoid, stamped once before the scroller reports its real height a frame later. The
   * seed is the same panel-height estimate placement already uses, so no new arithmetic and no
   * new token.
   */
  private seedWindow(): void {
    this.activeOptionIndex.set(-1);
    const gap = this.measuredOptionGap ?? this.optionGap;
    this.rowGap.set(gap);
    this.rowPitch.set((this.measuredOptionHeight ?? this.optionHeight) + gap);
    this.panelViewport.set({
      scrollTop: 0,
      height: this.isBrowser ? this.estimatePanelHeight() : 0,
    });
  }
  /**
   * Reads one real row after the panel has rendered, and re-places if the token had lied.
   *
   * One frame late by construction -- the row has to exist -- so the very first open of an
   * instance can be placed from the estimate and corrected before the next paint. Every later
   * open starts from the measurement and is right immediately, which is why this caches rather
   * than measuring each time.
   *
   * Deliberately does **not** fall back to the token when no row is found: an empty list has no
   * row to measure and no rows to be wrong about, and overwriting a good measurement with the
   * token because the user filtered everything away would undo the fix.
   */
  private scheduleOptionMeasure(): void {
    if (!this.isBrowser || this.measureFrame !== null) return;

    this.measureFrame = requestAnimationFrame(() => {
      this.measureFrame = null;
      if (!this.isOpen()) return;

      const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
      const row = scope.querySelector<HTMLElement>(`.${this.optionClass}`);
      const height = row?.getBoundingClientRect().height ?? 0;
      if (height <= 0) return;

      // The row's own parent is the options container, so the gap comes for free once the row
      // has been found -- no second selector for a class each subclass would have to declare.
      // `row-gap` computes to the keyword `normal` when a flex container sets no gap, which is
      // used as zero; `readPx` returns the fallback for anything it cannot parse, which is that.
      const gap = row?.parentElement
        ? readPx(getComputedStyle(row.parentElement).rowGap, 0)
        : (this.measuredOptionGap ?? this.optionGap);

      const changed =
        this.measuredOptionHeight === null
          ? Math.abs(height - this.optionHeight) > 0.5 || Math.abs(gap - this.optionGap) > 0.5
          : Math.abs(height - this.measuredOptionHeight) > 0.5 ||
            Math.abs(gap - (this.measuredOptionGap ?? this.optionGap)) > 0.5;
      this.measuredOptionHeight = height;
      this.measuredOptionGap = gap;
      // The window reads this too, and it is the reason the measurement is not optional there:
      // a placement is wrong once, a pitch is wrong once per row and the error accumulates down
      // the list until the rendered rows and the scrollbar disagree about where they are.
      this.rowGap.set(gap);
      this.rowPitch.set(height + gap);
      if (changed) this.updatePlacement();
    });
  }

  /** Jumps from the trigger into the option list on ArrowDown/ArrowUp while open. */
  protected override onTriggerArrowKeydown(event: Event): void {
    if (!this.isOpen()) return;
    event.preventDefault();

    // Windowed, the last option is not in the DOM to be focused, so the entry point is an index
    // in the full list rather than an element in the rendered slice. Home/End mean the first and
    // last *reachable* option, which is what ArrowDown and ArrowUp mean from the trigger.
    if (this.resolvedVirtualize()) {
      this.moveActiveOption((event as KeyboardEvent).key === 'ArrowUp' ? 'End' : 'Home');
      return;
    }

    const options = this.enabledOptionElements();
    if (options.length === 0) return;

    const index = (event as KeyboardEvent).key === 'ArrowUp' ? options.length - 1 : 0;
    options[index]?.focus();
  }

  protected onOptionKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      this.close();
      this.focusTrigger();
      return;
    }

    if (event.key === 'Tab') {
      // Deliberately not prevented: closing and handing focus back to the trigger lets
      // the browser's own Tab handling continue from there, so focus lands on whatever
      // follows the control. Without this, tabbing out of an appended panel would jump
      // to the end of the document, since that is where the panel's DOM lives.
      this.close();
      this.focusTrigger();
      return;
    }

    // The inversion windowing needs: arrow keys move an index in `visibleOptions()`, and the DOM
    // follows it. Walking rendered elements stops at the edge of the window, so ArrowDown from
    // the last rendered row would wrap to the first rendered row rather than advance the list.
    if (this.resolvedVirtualize() && isRovingFocusKey(event.key)) {
      event.preventDefault();
      this.moveActiveOption(event.key);
      return;
    }

    handleRovingFocusKeydown(event, this.enabledOptionElements());
  }

  /**
   * Moves the keyboard's index by one roving-focus key, skipping disabled options and wrapping,
   * then makes the DOM agree: scroll first if the target is outside the window, focus second.
   */
  private moveActiveOption(key: RovingFocusKey): void {
    const options = this.visibleOptions();
    if (options.length === 0) return;

    const current = this.activeOptionIndex();
    // With nothing active yet, start one step *behind* the intended first target and let the
    // wrap do the work, so a disabled first (or last) option is skipped by the same code that
    // skips one in the middle.
    const from =
      current >= 0 ? current : key === 'ArrowUp' || key === 'End' ? 0 : options.length - 1;

    this.focusOptionAt(
      nextRovingFocusIndex(
        key,
        from,
        options.length,
        (index) => !this.isOptionDisabled(options[index]),
      ),
    );
  }

  /**
   * Puts the keyboard on `index` and the focus with it.
   *
   * The wait is conditional on purpose: `scrollOffsetFor` returns null when the row is already
   * visible, which means it is already rendered and can be focused in this turn. Only a move
   * that actually changes the window has to wait for the render that stamps the row.
   */
  private focusOptionAt(index: number): void {
    this.activeOptionIndex.set(index);

    const offset = this.virtualWindow.scrollOffsetFor(index);
    if (offset === null) {
      this.focusRenderedOption(index);
      return;
    }

    this.setPanelScrollTop(offset);
    if (!this.isBrowser) return;
    afterNextRender(() => this.focusRenderedOption(index), { injector: this.injector });
  }

  private focusRenderedOption(index: number): void {
    if (!this.isBrowser) return;
    const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
    scope
      .querySelector<HTMLElement>(`.${this.optionClass}[data-gog-option-index="${index}"]`)
      ?.focus();
  }

  /** Extra chrome stacked above the options (e.g. a select-all row), in px. */
  protected extraPanelHeight(): number {
    return 0;
  }

  private enabledOptionElements(): HTMLButtonElement[] {
    const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
    return Array.from(
      scope.querySelectorAll<HTMLButtonElement>(`.${this.optionClass}:not([aria-disabled="true"])`),
    );
  }

  /** The row metrics as well, and with them the window's first numbers. */
  protected override refreshPanelMetrics(): void {
    super.refreshPanelMetrics();
    const read = (token: string, fallback: number): number =>
      this.isBrowser ? resolveLengthToken(this.elRef.nativeElement, token, fallback) : fallback;
    this.optionGap = read(this.optionGapToken, 0);
    this.optionsPadding = read(this.optionsPaddingToken, 0);
    this.optionHeight = read(this.optionHeightToken, FALLBACK_OPTION_HEIGHT);
    this.seedWindow();
  }

  /**
   * The panel's height, used to choose up/down and to cap `max-height`.
   *
   * Estimated on the very first open of an instance and exact from then on. Measuring needs a
   * rendered row and placement runs before the panel renders, so the first pass uses the row
   * height token; `measureOptionHeight` then reads a real row and re-places if it disagreed.
   * Every open after that starts from the measurement.
   *
   * A resolvable `dropdownMaxHeight` replaces the row-count arithmetic outright, since it is
   * exact rather than derived.
   */
  protected override estimatePanelHeight(): number {
    const custom = this.dropdownMaxHeight();
    if (custom) {
      const resolved = resolveCssLengthPx(custom, window.innerHeight);
      if (resolved !== null) return resolved;
    }

    const count = Math.max(this.visibleOptions().length, 1);
    const rowHeight = this.measuredOptionHeight ?? this.optionHeight;
    const gap = this.measuredOptionGap ?? this.optionGap;
    const rows = count * rowHeight + Math.max(count - 1, 0) * gap;
    return Math.min(
      rows + this.optionsPadding * 2 + this.extraPanelHeight(),
      super.estimatePanelHeight(),
    );
  }
}
