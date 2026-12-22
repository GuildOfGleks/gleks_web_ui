import { DOCUMENT, isPlatformBrowser } from '@angular/common';
import {
  ApplicationRef,
  booleanAttribute,
  computed,
  DestroyRef,
  Directive,
  DoCheck,
  effect,
  ElementRef,
  inject,
  input,
  ModelSignal,
  output,
  PLATFORM_ID,
  Signal,
  signal,
  TemplateRef,
} from '@angular/core';
import { ControlValueAccessor, NgControl } from '@angular/forms';

import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GogClearableState,
  type GogDropdownDirection,
  GogDropdownOverlay,
  type GogDropdownPlacement,
  type GogDropdownTriggerRect,
  type GogErrorDisplay,
  GogErrorState,
  GogFloatLabelState,
  GogFloatLabelVariant,
  gogScrolledOutOfView,
  GogSize,
  resolveConfigured,
  resolveCssLengthPx,
  resolveDropdownPlacement,
  resolveLengthToken,
  resolveNumberToken,
} from '@guildofgleks/ui/shared';

/** Gap between the trigger and the panel. */
const PANEL_GAP = 2;
/** Smallest allowed gap between the panel and the viewport edge. */
const VIEWPORT_PADDING = 8;
/** Used only if a subclass's `panelMaxHeightToken` isn't declared anywhere in the cascade. */
const FALLBACK_MAX_PANEL_HEIGHT = 260;
/** Must match the `var(--gog-dropdown-z, …)` fallback in the component stylesheets. */
const DEFAULT_PANEL_Z_INDEX = 300;

/** Built-in defaults, used when neither the instance input nor `GOG_CONFIG` supplies one. */
const DEFAULT_SIZE: GogSize = 'md';
const DEFAULT_ERROR_DISPLAY: GogErrorDisplay = 'manual';
const DEFAULT_APPEND_TO_BODY = false;
const DEFAULT_DROPDOWN_DIRECTION: GogDropdownDirection = 'auto';
const DEFAULT_CLEAR_SELECTION_LABEL = 'Clear selection';

/**
 * A field whose trigger opens a panel: open/close, placement, the append-to-body overlay,
 * click-outside, the label, size, error and clear button, and the `ControlValueAccessor` plumbing.
 * It knows nothing about what the panel holds — `GogDropdownBase` puts a listbox in it, and
 * `gog-tree-select` a tree.
 *
 * Exported for the same reason as `GogDropdownBase`: it appears in the public type signatures of
 * the components that extend it. It is not meant to be used or subclassed by consumers.
 */
@Directive({
  host: {
    // Drives the :host(.gog-host--auto-width) rules in each subclass's stylesheet —
    // without this binding the `fullWidth` input has no visible effect. Inverted from
    // gog-button's full-width class: these controls are full width by default, so the
    // class only appears once a consumer opts *out* of that.
    '[class.gog-host--auto-width]': '!fullWidth()',
  },
})
export abstract class GogDropdownFieldBase<TValue> implements ControlValueAccessor, DoCheck {
  private static nextUid = 0;

  readonly label = input('');
  readonly ariaLabel = input('');
  readonly placeholder = input('Select...');
  /**
   * Whether to offer a clear button once something is selected. Unset, falls back to
   * `GOG_CONFIG.control.clearable`, then to the control's own default.
   */
  readonly clearable = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /**
   * Accessible name for the clear button. Unset, falls back to
   * `GOG_CONFIG.labels.clearSelection`, then to `'Clear selection'`.
   */
  readonly clearAriaLabel = input<string | undefined>(undefined);
  /** Instance input → `GOG_CONFIG.labels` → the built-in English default. */
  protected readonly resolvedClearLabel = computed(() =>
    resolveConfigured(
      this.clearAriaLabel(),
      this.globalConfig.labels?.clearSelection,
      DEFAULT_CLEAR_SELECTION_LABEL,
    ),
  );
  /**
   * Smallest width the trigger may shrink to, as any CSS length. Only meaningful with
   * `[fullWidth]="false"`, where the trigger otherwise sizes to whatever is currently selected
   * and can collapse to almost nothing on a short option. Left unset it falls back to the
   * `--gog-{select,multiselect}-min-width` token.
   */
  readonly minWidth = input<string | null>(null);
  readonly errorMessage = input('');
  /**
   * See `GogErrorDisplay`. Unset, falls back to `GOG_CONFIG.control.errorDisplay`, then to
   * `'manual'` — matching every other control in the library.
   */
  readonly errorDisplay = input<GogErrorDisplay | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  readonly size = input<GogSize | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.dropdown.direction`, then to `'auto'`. */
  readonly dropdownDirection = input<GogDropdownDirection | undefined>(undefined);
  /**
   * Explicit stacking order for the panel. Left unset the panel falls back to the
   * stylesheet's `--gog-dropdown-z`, so the default lives in CSS where a consumer can
   * retheme it, rather than being baked into the component.
   */
  readonly dropdownZIndex = input<number | null>(null);
  /**
   * Fixed panel width as any CSS length (`'320px'`, `'40ch'`, `'100%'`, …), applied only
   * when `appendToBody` is set. Left unset the panel matches the trigger's width, same as
   * the inline panel already does via CSS.
   */
  readonly dropdownWidth = input<string | null>(null);
  /**
   * Fixed panel max-height as any CSS length, applied only when `appendToBody` is set.
   * `px`, `%` and `vh` also feed the up/down placement math (see `resolveCssLengthPx`); any
   * other unit still renders correctly but is invisible to that heuristic, so the panel may
   * pick the "wrong" side close to a viewport edge. Left unset the panel is as tall as its
   * `--gog-<block>-panel-max-height` token allows, or as the room on its side does.
   */
  readonly dropdownMaxHeight = input<string | null>(null);
  /** Unset, falls back to `GOG_CONFIG.dropdown.appendToBody`, then to `false`. */
  readonly appendToBody = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  readonly disabled = input(false, { transform: booleanAttribute });
  /**
   * Full width of the container by default, matching every other field-style control.
   * Set to `false` to shrink the trigger to fit its selected label instead.
   */
  readonly fullWidth = input(true, { transform: booleanAttribute });
  /** Unset, falls back to `GOG_CONFIG.floatLabel.variant`, then to `'none'` (off). */
  readonly floatLabel = input<GogFloatLabelVariant | undefined>(undefined);
  /** Unset, falls back to `GOG_CONFIG.floatLabel.showPlaceholder`, then to `false`. */
  readonly floatLabelShowPlaceholder = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /** After the panel opened, by the reader or from code: the moment to load options for it. */
  readonly gogOpened = output<void>();
  /** After the panel closed, whatever closed it. */
  readonly gogClosed = output<void>();

  readonly isOpen = signal(false);

  /** The `<ng-template>` holding the panel markup, rendered inline or into `<body>`. */
  protected abstract readonly panelTemplate: Signal<TemplateRef<unknown> | undefined>;
  /** Declared by the subclass so each control keeps its own value type. */
  protected abstract readonly value: ModelSignal<TValue>;
  /** Value applied when a form writes `null` / the control is reset. */
  protected abstract readonly emptyValue: TValue;
  /** BEM class of the focusable trigger. */
  protected abstract readonly triggerClass: string;
  /**
   * BEM block that carries the size modifier — `.gog-select` vs `.gog-ms-wrapper`. Separate
   * from `triggerClass` because in `gog-multiselect` the two are different elements.
   */
  protected abstract readonly sizeBlockClass: string;
  /** BEM block of the panel, which repeats the size modifier when appended to `<body>`. */
  protected abstract readonly panelBlockClass: string;
  /** Whether the control currently has a selection — drives the float-label "filled" state. */
  protected abstract readonly hasFloatValue: Signal<boolean>;
  /** Keep in sync with the real `max-height` on the subclass's `__dropdown` block. */
  protected readonly panelMaxHeightToken: string = '--gog-dropdown-panel-max-height';

  /**
   * Unique per-instance suffix, so several dropdowns on a page can't collide on DOM ids.
   *
   * Deliberately a bare number rather than `nextGogControlId()` (which the single-element
   * controls use): each subclass derives *several* ids from this one instance — trigger,
   * listbox, label, error — so what it needs is the instance number, not one finished id.
   */
  protected readonly uid = ++GogDropdownFieldBase.nextUid;

  protected readonly elRef = inject(ElementRef<HTMLElement>);
  protected readonly isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
  protected readonly document = inject(DOCUMENT);
  private readonly appRef = inject(ApplicationRef);
  private readonly destroyRef = inject(DestroyRef);
  private readonly ngControl = inject(NgControl, { optional: true, self: true });
  /** `protected` so subclasses can resolve their own inputs against the same config object. */
  protected readonly globalConfig = inject(GOG_CONFIG);
  protected readonly overlay = new GogDropdownOverlay(
    this.appRef,
    this.document,
    this.globalConfig.theme?.attribute,
  );

  /** Set from `(focus)`/`(blur)` on the trigger — see `onFocusIn`/`onFocusOut`. */
  protected readonly isFocused = signal(false);

  /** Instance input → `GOG_CONFIG` → the component's own default. See `resolveConfigured`. */
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.control?.size, DEFAULT_SIZE),
  );
  protected readonly resolvedErrorDisplay = computed(() =>
    resolveConfigured(
      this.errorDisplay(),
      this.globalConfig.control?.errorDisplay,
      DEFAULT_ERROR_DISPLAY,
    ),
  );
  protected readonly resolvedAppendToBody = computed(() =>
    resolveConfigured(
      this.appendToBody(),
      this.globalConfig.dropdown?.appendToBody,
      DEFAULT_APPEND_TO_BODY,
    ),
  );
  protected readonly resolvedDropdownDirection = computed(() =>
    resolveConfigured(
      this.dropdownDirection(),
      this.globalConfig.dropdown?.direction,
      DEFAULT_DROPDOWN_DIRECTION,
    ),
  );

  /**
   * The single size modifier for the wrapper, replacing one `[class.<block>--<size>]` binding
   * per size. Empty for `'md'`: that is the default size and has no modifier rule of its own —
   * every `--gog-<block>-size-*` chain bottoms out at the `md` tokens.
   */
  protected readonly sizeClass = computed(() =>
    this.resolvedSize() === DEFAULT_SIZE ? '' : `${this.sizeBlockClass}--${this.resolvedSize()}`,
  );
  /**
   * Same modifier repeated on the panel, but only when it is appended to `<body>` — outside
   * the component's subtree the panel no longer inherits the wrapper's size tokens, so it has
   * to carry them itself. See the `--portal` blocks in the component stylesheets.
   */
  protected readonly panelSizeClass = computed(() =>
    this.resolvedAppendToBody() && this.resolvedSize() !== DEFAULT_SIZE
      ? `${this.panelBlockClass}--${this.resolvedSize()}`
      : '',
  );

  private readonly cvaDisabled = signal(false);
  private readonly errorState = new GogErrorState(
    this.errorMessage,
    this.resolvedErrorDisplay,
    this.ngControl,
  );

  protected readonly isDisabled = computed(() => this.disabled() || this.cvaDisabled());
  protected readonly dropdownDirectionState = signal<'up' | 'down'>('down');
  protected readonly panelPlacement = signal<GogDropdownPlacement | null>(null);
  /**
   * Stacking order to write onto the panel, or null to leave it to the stylesheet.
   *
   * Only needed when appending to `<body>`: an inline panel inherits `--gog-dropdown-z` from
   * its surroundings — which is how a dropdown inside a dialog ends up above the dialog —
   * but an appended one sits outside that subtree and inherits nothing, so the value has
   * to be resolved from the trigger and written out explicitly.
   */
  protected readonly panelZIndex = signal<number | null>(null);

  /**
   * Explicit panel width, or null to let it size to its own content.
   *
   * The panel used to be pinned to the trigger's width, which broke a trigger narrower than its
   * options: with `[fullWidth]="false"` the trigger shrinks to the *current* selection, so
   * picking a short option cut the longer ones off in the list. It now sizes to its content with
   * the trigger width as a floor — see `resolvedPanelMinWidth`.
   */
  protected readonly resolvedPanelWidth = computed(() => this.dropdownWidth());

  /** The trigger's width, used as the panel's minimum so it never renders narrower than it. */
  protected readonly resolvedPanelMinWidth = computed(() => {
    const width = this.panelPlacement()?.width;
    return width != null ? `${width}px` : null;
  });
  /**
   * With `dropdownWidth` set, the room to the viewport's edge replaces the theme's
   * `--gog-<block>-panel-max-width`, which would cut a wider value short.
   */
  protected readonly resolvedPanelMaxWidth = computed(() => {
    const left = this.panelPlacement()?.left;
    return this.dropdownWidth() && left != null ? `calc(100vw - ${left + 8}px)` : null;
  });
  /** `dropdownMaxHeight`, or the panel's own cap held to the room there is. */
  protected readonly resolvedPanelMaxHeight = computed(() => {
    const maxHeight = this.panelPlacement()?.maxHeight;
    return this.dropdownMaxHeight() ?? (maxHeight != null ? `${maxHeight}px` : null);
  });

  protected readonly hasError = this.errorState.hasError;
  protected readonly visibleError = this.errorState.visibleError;

  /**
   * Each control supplies its own default: `gog-multiselect` shipped a clear button before
   * `clearable` existed, so it keeps one; `gog-select` opts in.
   */
  protected abstract readonly clearableByDefault: boolean;

  private readonly clearableState = new GogClearableState(
    this.clearable,
    computed(() => this.hasFloatValue()),
    this.isDisabled,
    this.globalConfig,
    // read lazily for the same field-initialisation-order reason as hasFloatValue below
    () => this.clearableByDefault,
  );

  /** Whether to render the clear button right now — see `GogClearableState`. */
  protected readonly showClear = this.clearableState.isVisible;

  /** Resets the control to its empty value and notifies any attached form. */
  protected clearValue(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.commitValue(this.emptyValue);
  }

  /**
   * `hasFloatValue` is wrapped in a `computed` rather than passed straight through: these
   * field initializers run before the *subclass's* do, so `this.hasFloatValue` is still
   * undefined right here. The arrow defers the read until the signal is first evaluated, by
   * which time the subclass has assigned it.
   */
  private readonly floatLabelState = new GogFloatLabelState(
    this.floatLabel,
    this.floatLabelShowPlaceholder,
    this.placeholder,
    this.isFocused,
    computed(() => this.hasFloatValue()),
    this.globalConfig,
  );

  protected readonly resolvedFloatLabel = this.floatLabelState.variant;
  protected readonly isFloatLabelActive = this.floatLabelState.isActive;
  protected readonly isFloatLabelFloated = this.floatLabelState.isFloated;
  protected readonly effectivePlaceholder = this.floatLabelState.effectivePlaceholder;

  private maxPanelHeight = FALLBACK_MAX_PANEL_HEIGHT;
  private repositionFrame: number | null = null;

  private onChangeFn: (val: TValue) => void = () => {};
  private onTouchedFn: () => void = () => {};

  constructor() {
    // Registering through NgControl instead of NG_VALUE_ACCESSOR keeps `this.ngControl`
    // available for `hasError` — providing NG_VALUE_ACCESSOR on the component while also
    // injecting NgControl would be a dependency cycle.
    if (this.ngControl) {
      this.ngControl.valueAccessor = this;
    }
    this.destroyRef.onDestroy(() => this.overlay.detach());
    this.bindWhileOpen();
  }

  /**
   * Binds the click-outside and reposition listeners only for as long as the panel is
   * open. Bound permanently — as host listeners were — every dropdown on the page runs a
   * handler on every document click and every scroll frame, whether or not it is showing
   * anything.
   */
  private bindWhileOpen(): void {
    effect((onCleanup) => {
      if (!this.isOpen() || !this.isBrowser) return;

      const onDocumentClick = (event: MouseEvent) => this.closeIfClickedOutside(event);
      const onReflow = () => this.scheduleReposition();

      // Capture phase: scroll does not bubble, so a bubble-phase listener on window would
      // miss scrolling inside a nested container — which is exactly the case appendToBody
      // exists for. Passive: these handlers never call preventDefault.
      this.document.addEventListener('click', onDocumentClick);
      window.addEventListener('scroll', onReflow, { passive: true, capture: true });
      window.addEventListener('resize', onReflow, { passive: true });

      onCleanup(() => {
        this.document.removeEventListener('click', onDocumentClick);
        window.removeEventListener('scroll', onReflow, { capture: true });
        window.removeEventListener('resize', onReflow);

        if (this.repositionFrame !== null) {
          cancelAnimationFrame(this.repositionFrame);
          this.repositionFrame = null;
        }

        this.onPanelGone();
      });
    });
  }

  /** The panel closed, or the control was destroyed with it open. */
  protected onPanelGone(): void {
    // Nothing of its own to stop.
  }

  ngDoCheck(): void {
    this.errorState.check();
  }

  writeValue(val: TValue | null): void {
    this.value.set(val ?? this.emptyValue);
  }

  registerOnChange(fn: (val: TValue) => void): void {
    this.onChangeFn = fn;
  }

  registerOnTouched(fn: () => void): void {
    this.onTouchedFn = fn;
  }

  setDisabledState(isDisabled: boolean): void {
    this.cvaDisabled.set(isDisabled);
    if (isDisabled) {
      this.close();
    }
  }

  /** Bound to `(focus)` on the trigger — only drives the float-label floated state. */
  protected onFocusIn(): void {
    this.isFocused.set(true);
  }

  /** Bound to `(blur)` on the trigger — only drives the float-label floated state. */
  protected onFocusOut(): void {
    this.isFocused.set(false);
  }

  protected toggle(): void {
    if (this.isDisabled()) return;
    if (this.isOpen()) {
      this.close();
    } else {
      this.open();
    }
  }

  /** Opens the panel, unless the field is disabled. */
  openPanel(): void {
    this.open();
  }

  /** Closes the panel, leaving the focus where it is. */
  closePanel(): void {
    this.close();
  }

  protected open(): void {
    if (this.isDisabled() || this.isOpen()) return;

    this.isOpen.set(true);
    this.refreshPanelMetrics();
    this.updatePlacement();

    if (this.resolvedAppendToBody()) {
      this.attachOverlay();
    }
    this.gogOpened.emit();
  }

  protected close(): void {
    if (!this.isOpen()) return;

    this.isOpen.set(false);
    this.overlay.detach();
    // Closing is this control's equivalent of a blur, which is when a form control is
    // conventionally considered touched.
    this.markTouched();
    this.gogClosed.emit();
  }

  /** Writes a new selection out to both the model and the attached form control. */
  protected commitValue(next: TValue): void {
    this.value.set(next);
    this.onChangeFn(next);
    this.markTouched();
  }

  protected markTouched(): void {
    this.onTouchedFn();
  }

  private closeIfClickedOutside(event: MouseEvent): void {
    const target = event.target as Node | null;
    if (!target) return;

    const inside =
      this.elRef.nativeElement.contains(target) ||
      (this.overlay.hostElement?.contains(target) ?? false);

    if (!inside) {
      this.close();
    }
  }

  /**
   * Coalesces bursts of scroll/resize events into one reposition per frame. Placement
   * reads layout, so running it per event is what makes a scroll janky.
   */
  private scheduleReposition(): void {
    if (this.repositionFrame !== null) return;

    this.repositionFrame = requestAnimationFrame(() => {
      this.repositionFrame = null;
      if (!this.isOpen()) return;
      if (gogScrolledOutOfView(this.triggerElement())) {
        this.close();
        return;
      }
      this.updatePlacement();
    });
  }

  /**
   * Escape from the trigger or the filter box. It is taken — prevented — only while the panel is
   * open, so a container that also answers Escape (a `gog-dialog`) closes on the next press
   * instead of on this one; on a closed dropdown it is left alone for that container.
   */
  /** What an arrow on the trigger does. */
  protected onTriggerArrowKeydown(_event: Event): void {
    // Nothing here: a control whose trigger is a text field has its own keys.
  }

  /**
   * The trigger's keys in one listener: a `(keydown.<key>)` binding each is five per field, and a
   * form or an editable table has many fields.
   */
  protected onTriggerKeydown(event: KeyboardEvent): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    switch (event.key) {
      case 'Enter':
      case ' ':
        this.toggle();
        event.preventDefault();
        break;
      case 'Escape':
        this.onEscapeKeydown(event, false);
        break;
      case 'ArrowDown':
      case 'ArrowUp':
        this.onTriggerArrowKeydown(event);
        break;
    }
  }

  protected onEscapeKeydown(event: Event, refocus: boolean): void {
    if (!this.isOpen()) return;
    event.preventDefault();
    this.close();
    if (refocus) this.focusTrigger();
  }

  /** Focuses the field, without opening its panel unless the field opens on focus. */
  focus(options?: FocusOptions): void {
    (this.elRef.nativeElement as HTMLElement)
      .querySelector<HTMLElement>(`.${this.triggerClass}`)
      ?.focus(options);
  }

  protected focusTrigger(): void {
    this.focus();
  }

  private attachOverlay(): void {
    if (!this.isBrowser) return;

    const template = this.panelTemplate();
    if (!template) return;

    this.overlay.attach(template, this.elRef.nativeElement);
  }

  /**
   * Reads the tokens that feed the placement. Done once per open instead of on every scroll tick,
   * because `getComputedStyle` forces a style recalculation and the tokens cannot change while the
   * panel is on screen.
   */
  protected refreshPanelMetrics(): void {
    if (!this.isBrowser) {
      this.maxPanelHeight = FALLBACK_MAX_PANEL_HEIGHT;
      this.panelZIndex.set(null);
      return;
    }

    this.maxPanelHeight = resolveLengthToken(
      this.elRef.nativeElement,
      this.panelMaxHeightToken,
      FALLBACK_MAX_PANEL_HEIGHT,
    );
    this.panelZIndex.set(this.resolvedAppendToBody() ? this.resolvePanelZIndex() : null);
  }

  /**
   * The panel's height, used to choose up/down and to cap `max-height`: as tall as it may get,
   * unless a subclass knows better. A resolvable `dropdownMaxHeight` is exact, so it wins.
   */
  protected estimatePanelHeight(): number {
    const custom = this.dropdownMaxHeight();
    const resolved = custom ? resolveCssLengthPx(custom, window.innerHeight) : null;
    return resolved ?? this.maxPanelHeight;
  }

  /**
   * The trigger's own rect, not the whole component's — a label above it or an error
   * message below it sit in normal document flow and are not part of what the panel needs
   * to clear. This also keeps `appendToBody` placement consistent with the inline panel,
   * which is already positioned purely relative to the trigger via CSS.
   */
  private triggerRect(): GogDropdownTriggerRect {
    return this.triggerElement().getBoundingClientRect();
  }

  private triggerElement(): HTMLElement {
    const host = this.elRef.nativeElement as HTMLElement;
    return host.querySelector<HTMLElement>(`.${this.triggerClass}`) ?? host;
  }

  /**
   * The stacking order the panel would have had if it were still inside the subtree. Resolved, not
   * parsed: the token is a `calc()` of `--gog-z-base`, which a parse turns into the fallback.
   */
  private resolvePanelZIndex(): number {
    const host = this.elRef.nativeElement as HTMLElement;
    if (getComputedStyle(host).getPropertyValue('--gog-dropdown-z').trim()) {
      return resolveNumberToken(host, '--gog-dropdown-z', DEFAULT_PANEL_Z_INDEX);
    }

    // Not every DOM implementation resolves inherited custom properties through
    // getComputedStyle (jsdom does not), so also look for an inline declaration up the
    // tree — which is exactly how gog-dialog hands its stacking order to nested dropdowns.
    for (let el: HTMLElement | null = host; el; el = el.parentElement) {
      if (el.style.getPropertyValue('--gog-dropdown-z').trim()) {
        return resolveNumberToken(el, '--gog-dropdown-z', DEFAULT_PANEL_Z_INDEX);
      }
    }

    return DEFAULT_PANEL_Z_INDEX;
  }

  protected updatePlacement(): void {
    if (!this.isBrowser) return;

    const placement = resolveDropdownPlacement(
      this.resolvedDropdownDirection(),
      this.triggerRect(),
      this.estimatePanelHeight(),
      window.innerHeight,
      PANEL_GAP,
      VIEWPORT_PADDING,
    );

    this.dropdownDirectionState.set(placement.direction);
    // A panel opening down is given all the room below it, which is a limit and not a size.
    this.panelPlacement.set({
      ...placement,
      maxHeight: Math.min(placement.maxHeight, this.maxPanelHeight),
    });
  }
}

/** A pixel length out of a computed style, or `fallback` for anything that is not one. */
export function readPx(raw: string, fallback: number): number {
  const parsed = Number.parseFloat(raw.trim());
  return Number.isFinite(parsed) ? parsed : fallback;
}
