import { NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  Injector,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  effect,
  inject,
  input,
  model,
  output,
  signal,
  viewChild,
  booleanAttribute,
} from '@angular/core';

import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GOG_FOCUSABLE,
  resolveConfigured,
} from '@guildofgleks/ui/shared';
import {
  GogDropdownBase,
  GogDropdownChevronDirective,
  type GogDropdownOption,
} from '@guildofgleks/ui/shared/dropdown';
import { GogRippleDirective } from '@guildofgleks/ui/ripple';
import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogScrollComponent } from '@guildofgleks/ui/scroll';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

/** Built-in defaults, used when neither the instance input nor `GOG_CONFIG` supplies one. */
const DEFAULT_SEARCH_DEBOUNCE = 300;
const DEFAULT_MIN_LENGTH = 1;
const DEFAULT_OPEN_ON_FOCUS = true;
const DEFAULT_SHOW_DROPDOWN_BUTTON = false;
const DEFAULT_SHOW_OPTIONS_LABEL = 'Show options';

/** Context handed to a `gogAutocompleteFooter` template. */
export interface GogAutocompleteFooterContext {
  /** The text in the field, as it is typed. */
  $implicit: string;
}

/**
 * Markup under the options of a `gog-autocomplete`, always in sight: a count, a "load more", an
 * "add what I typed".
 *
 * ```html
 * <gog-autocomplete #city [options]="cities()">
 *   <ng-template gogAutocompleteFooter let-query>
 *     <button type="button" (click)="add(query); city.closePanel()">Add "{{ query }}"</button>
 *   </ng-template>
 * </gog-autocomplete>
 * ```
 *
 * A press in it keeps the panel open and the caret in the field. Tab goes from the field into the
 * footer when something in it takes the focus, and Escape comes back.
 */
@Directive({ selector: '[gogAutocompleteFooter]' })
export class GogAutocompleteFooterDirective {
  readonly templateRef = inject<TemplateRef<GogAutocompleteFooterContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _dir: GogAutocompleteFooterDirective,
    _context: unknown,
  ): _context is GogAutocompleteFooterContext {
    return true;
  }
}

/**
 * A text field that suggests options as you type.
 *
 * ```html
 * <gog-autocomplete
 *   [options]="users"
 *   optionLabel="profile.fullName"
 *   [optionValue]="null"
 *   [(value)]="user"
 *   (gogSearch)="load($event)"
 *   [loading]="loading()"
 * />
 * ```
 *
 * Shares `GogDropdownBase` with `gog-select` — placement, the append-to-body overlay, the
 * option accessors, float label, error state and `ControlValueAccessor` all come from there.
 * What makes it a separate control rather than a mode of `gog-select` is the trigger: here it
 * is a real `<input>`, which changes the ARIA contract completely. The input keeps DOM focus
 * the whole time and the highlighted option is pointed at with `aria-activedescendant`, where
 * a listbox moves focus onto the option itself.
 */
@Component({
  selector: 'gog-autocomplete',
  imports: [
    GogRippleDirective,
    GogIconComponent,
    NgTemplateOutlet,
    GogScrollComponent,
    GogSpinnerComponent,
  ],
  templateUrl: './autocomplete.component.html',
  styleUrl: './autocomplete.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Only bites when the control has opted out of full width; otherwise the container decides.
    '[style.--gog-autocomplete-min-width]': 'minWidth()',
    /*
     * The spinner in the actions slot is `aria-hidden`, so a field fetching its suggestions
     * looked idle to a screen reader — the one case where the wait is not the user's own doing
     * and they have no way to tell. Required of every `loading` input; see the loading-state
     * rule in `api-design.instructions.md`.
     */
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class GogAutocompleteComponent<
  TOption = GogDropdownOption,
  TValue = string | number | null,
> extends GogDropdownBase<TValue, TOption> {
  readonly inputId = input('');

  /**
   * Two-way bindable selected value: `[(value)]="signal"`. Carries whatever `optionValue`
   * resolves to — an id by default, or the option object itself when `optionValue` is `null`.
   */
  readonly value = model<TValue>(null as TValue);

  /**
   * Whether to narrow `options` in the browser as the user types.
   *
   * Leave it on for a list you already hold. Turn it **off** when `gogSearch` fetches an
   * already-filtered list from a server: filtering that answer a second time against the same
   * query is the classic double-filtering bug, and it silently drops rows whose match the
   * server found in a field this component cannot see.
   */
  readonly filterLocal = input(true, { transform: booleanAttribute });
  /** How many characters before the panel opens at all. */
  readonly minLength = input<number | undefined>(undefined);
  /**
   * Whether focusing the field opens the panel immediately, showing the full option list —
   * before `minLength` would otherwise have let anything through. Off, the field behaves as
   * before: nothing opens until enough has been typed. Unset, falls back to
   * `GOG_CONFIG.autocomplete.openOnFocus`, then to `true`.
   */
  readonly openOnFocus = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Milliseconds of quiet before `gogSearch` fires. `0` emits on every keystroke. */
  readonly searchDebounce = input<number | undefined>(undefined);
  /**
   * Whether the field has a chevron button that shows the whole list, whatever is typed, and closes
   * it again. Not a tab stop: ArrowDown in the field does the same. Unset, falls back to
   * `GOG_CONFIG.autocomplete.showDropdownButton`, then to `false`.
   */
  readonly showDropdownButton = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Shows a spinner in the trailing slot — for a server-backed source that is still loading. */
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * Shown in place of the list when nothing matches. Unset, falls back to
   * `GOG_CONFIG.labels.filterEmpty`, then to `'No matches'`.
   */
  readonly emptyMessage = input<string | undefined>(undefined);

  /**
   * Whether free text that matches no option is discarded when the field loses focus.
   *
   * On (the default) the field always ends up reflecting a real selection: editing is treated
   * as transient, so the current `value` survives keystrokes and Escape or blur snaps the text
   * back to it.
   *
   * Off, what the user typed is itself meaningful — a create-as-you-type flow. The text is left
   * alone by blur and by Escape, which then only closes the panel, and `value` is dropped as
   * soon as it stops matching, so the two never disagree. Read the typed text from `gogSearch`
   * rather than from `value`.
   */
  readonly forceSelection = input(true, { transform: booleanAttribute });

  /** The current query, debounced. Wire a server-side lookup to this. */
  readonly gogSearch = output<string>();
  /**
   * Fires when the panel is scrolled to the end of the option list — the signal to fetch and
   * append another page of a large or server-backed source, rather than handing the whole
   * thing over up front. Forwarded from the panel's own `gog-scroll`.
   */
  readonly gogLoadMore = output<void>();

  protected readonly panelTemplate = viewChild<TemplateRef<unknown>>('panelTpl');
  /** Projected `gogAutocompleteFooter` template, if there is one. */
  protected readonly footerSlot = contentChild(GogAutocompleteFooterDirective);
  /** The footer's height, once one has been drawn: placement runs before the panel is. */
  private footerHeight = 0;
  /** Projected `gogDropdownChevron` template, for the dropdown button. */
  protected readonly chevronSlot = contentChild(GogDropdownChevronDirective);
  /** A cleared autocomplete is `null`, whatever `TValue` the consumer bound. */
  protected readonly emptyValue = null as TValue;
  protected readonly optionClass = 'gog-autocomplete__option';
  protected readonly triggerClass = 'gog-autocomplete__control';
  protected readonly sizeBlockClass = 'gog-autocomplete';
  protected readonly panelBlockClass = 'gog-autocomplete__dropdown';
  /** Opt-in, matching `gog-select` and `gog-inputfield`. */
  protected readonly clearableByDefault = false;
  /*
   * `optionGapToken` is deliberately not overridden. `--gog-autocomplete-option-gap` is the gap *inside*
   * a row -- between an option icon and its label -- and the options container declares no gap
   * between rows at all, so the base's undeclared default resolving to zero is the
   * truth. Pointing the seed at this token by its name added 12px of panel per row to
   * the height estimate that up/down placement is decided from.
   */
  protected override readonly panelMaxHeightToken = '--gog-autocomplete-panel-max-height';
  protected override readonly optionHeightToken = '--gog-autocomplete-option-height';

  private readonly config = inject(GOG_CONFIG);
  private readonly ownDestroyRef = inject(DestroyRef);
  private readonly ownInjector = inject(Injector);
  protected readonly resolvedEmptyMessage = computed(
    () => this.emptyMessage() ?? this.config.labels?.filterEmpty ?? 'No matches',
  );

  protected readonly triggerId = computed(() => this.inputId() || `gog-autocomplete-${this.uid}`);
  protected readonly listboxId = computed(() => `${this.triggerId()}-listbox`);
  protected readonly labelId = computed(() => `${this.triggerId()}-label`);
  protected readonly errorId = computed(() =>
    this.hasError() ? `${this.triggerId()}-error` : null,
  );
  protected optionId(index: number): string {
    return `${this.triggerId()}-option-${index}`;
  }

  protected readonly resolvedMinLength = computed(() =>
    resolveConfigured(this.minLength(), this.config.autocomplete?.minLength, DEFAULT_MIN_LENGTH),
  );
  private readonly resolvedDebounce = computed(() =>
    resolveConfigured(
      this.searchDebounce(),
      this.config.autocomplete?.searchDebounce,
      DEFAULT_SEARCH_DEBOUNCE,
    ),
  );
  protected readonly resolvedOpenOnFocus = computed(() =>
    resolveConfigured(
      this.openOnFocus(),
      this.config.autocomplete?.openOnFocus,
      DEFAULT_OPEN_ON_FOCUS,
    ),
  );
  protected readonly resolvedShowDropdownButton = computed(() =>
    resolveConfigured(
      this.showDropdownButton(),
      this.config.autocomplete?.showDropdownButton,
      DEFAULT_SHOW_DROPDOWN_BUTTON,
    ),
  );
  protected readonly showOptionsLabel =
    this.config.labels?.showOptions ?? DEFAULT_SHOW_OPTIONS_LABEL;

  /** What is actually in the `<input>`. Not the same thing as the committed `value`. */
  protected readonly query = signal('');
  /**
   * True right after `openOnFocus` opens the panel, until the user actually types. The field
   * may already be showing a previously-selected label at that point — this keeps the panel's
   * list unfiltered by it, so focusing shows every option rather than just the one that
   * happens to match the current text. Cleared on the first keystroke, so filtering resumes
   * exactly as before.
   */
  protected readonly browsingAll = signal(false);
  /**
   * Which option the arrows have highlighted. `-1` means none — Enter then does nothing rather
   * than committing whichever row happened to be first, which is what stops a fast typist from
   * selecting something they never looked at.
   */
  protected readonly activeIndex = signal(-1);

  protected readonly selectedOption = computed<TOption | null>(() => {
    const value = this.value();
    const listed = this.options().find((option) => this.sameValue(this.valueOf(option), value));
    // With `optionValue` null the value is an option itself, so it can be named when the list does
    // not hold it: one set before the first search, or one the next search did not return.
    const own = this.optionValue() === null && typeof value === 'object' ? value : null;
    return listed ?? (own as TOption | null);
  });
  protected readonly selectedLabel = computed(() => {
    const option = this.selectedOption();
    return option === null ? '' : this.labelOf(option);
  });
  protected readonly hasFloatValue = computed(() => this.value() != null || this.query() !== '');

  /**
   * Local filtering, replacing the base's panel-filter behaviour: here the query comes from the
   * trigger, not from a search box inside the panel. Overriding this rather than duplicating a
   * second filtered list keeps the keyboard targets, the empty state and the panel height
   * estimate all reading the same set.
   */
  protected override readonly visibleOptions = computed(() => {
    const query = this.browsingAll() ? '' : this.query().trim();
    if (!this.filterLocal() || query === '') return this.options();

    const match = this.filterMatch();
    if (match) return this.options().filter((option) => match(option, query));

    const needle = query.toLowerCase();
    return this.options().filter((option) => this.labelOf(option).toLowerCase().includes(needle));
  });

  protected readonly activeOptionId = computed(() => {
    const index = this.activeIndex();
    return index >= 0 && index < this.visibleOptions().length ? this.optionId(index) : null;
  });

  private searchTimer: ReturnType<typeof setTimeout> | null = null;
  /**
   * True from the first keystroke until the edit is resolved — by blur, Escape, picking an
   * option, or the clear button. Deliberately a plain field, not a signal: the sync effect below
   * must not re-run when it changes, only consult it.
   *
   * It exists because the effect used to use `!isOpen()` to mean "the user is not mid-edit", and
   * the panel closes for reasons that are not that. Backspacing the last character takes the text
   * under `minLength`, which closes the panel — so the effect fired and wrote the selected label
   * straight back into the field. Nine backspaces on "Amsterdam" left "Amsterdam": the field
   * could not be cleared at all while a selection was held.
   */
  private editing = false;

  constructor() {
    super();
    this.ownDestroyRef.onDestroy(() => this.cancelPendingSearch());

    // Keep the field showing the selection whenever the user is not mid-edit. Covers a value
    // written by a form, a `[(value)]` set from outside, and the options arriving after the
    // value did — which is the normal order for a server-backed control. All three change
    // what this reads, so it runs when the *value* moves and never merely because the panel opened
    // or closed. A value dropped from outside, as by a form's reset, takes the text with it;
    // without `forceSelection` the text is the reader's own and stays.
    effect(() => {
      const label = this.selectedLabel();
      const dropped = this.value() == null && this.forceSelection();
      if ((label !== '' || dropped) && !this.editing) {
        this.query.set(label);
      }
    });
  }

  /**
   * Renders only the options in view instead of all of them. Off by default, with
   * `GOG_CONFIG.dropdown.virtualize` as the app-wide default.
   *
   * Worth pairing with `gogLoadMore`, which solves the other half: that keeps the number of
   * records the server sends small, and this keeps the number of rows the browser builds small.
   * Neither implies the other — a `gogLoadMore` list that has loaded 10 000 records still stamps
   * 10 000 rows without this.
   *
   * The count stays honest through `aria-setsize`/`aria-posinset`; `Ctrl+F` sees only the
   * rendered rows and CSS targeting `:last-child` matches the last rendered one. Focus is not at
   * risk here the way it is on `gog-select` — this is a combobox, so focus never leaves the text
   * field.
   *
   * @default false
   */
  readonly virtualize = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  protected override readonly virtualizeRequest = this.virtualize;

  protected isSelected(option: TOption): boolean {
    return this.sameValue(this.valueOf(option), this.value());
  }

  protected onInput(event: Event): void {
    const text = (event.target as HTMLInputElement).value;
    this.editing = true;
    this.browsingAll.set(false);
    this.query.set(text);
    this.activeIndex.set(-1);
    // Typing replaces the list under the window, so the scroller and the range go back to the
    // top together — otherwise a search made while scrolled down shows the end of its results.
    this.resetPanelScroll();

    // Whether editing over a selection drops it depends on which mode this is in.
    //
    // With `forceSelection` off, free text is itself the answer, so the moment it diverges from
    // the selected option the value no longer describes what the field shows and has to go.
    //
    // With it on, the edit is *transient* — Escape or blur snaps the field back to the
    // selection — so the value is kept until one of those resolves it. Dropping it per
    // keystroke instead would mean a user who types one character to refine their search and
    // then changes their mind has silently lost what they had picked.
    if (!this.forceSelection() && this.value() != null && text !== this.selectedLabel()) {
      this.commitValue(this.emptyValue);
    }

    if (text.trim().length >= this.resolvedMinLength()) {
      this.open();
    } else {
      this.close();
    }

    this.scheduleSearch(text);
  }

  /**
   * The input owns its arrow keys; the base's option-focusing handlers are deliberately not
   * wired up here. Moving DOM focus into the list would take the caret out of the field, which
   * is exactly what a combobox must not do.
   */
  protected onInputKeydown(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.isOpen()) {
          this.open();
          return;
        }
        this.moveActive(event.key === 'ArrowDown' ? 1 : -1);
        return;
      }
      case 'Home':
      case 'End': {
        if (!this.isOpen()) return;
        // Only claimed while the list is showing — otherwise Home/End belong to the caret.
        event.preventDefault();
        this.setActive(event.key === 'Home' ? 0 : this.visibleOptions().length - 1);
        return;
      }
      case 'Enter': {
        const option = this.visibleOptions()[this.activeIndex()];
        if (this.isOpen() && option) {
          event.preventDefault();
          this.pick(option);
        }
        return;
      }
      case 'Escape': {
        if (!this.isOpen()) return;
        event.preventDefault();
        this.endEdit();
        return;
      }
      case 'Tab': {
        const first = event.shiftKey ? undefined : this.footerFocusables()[0];
        if (this.isOpen() && first) {
          event.preventDefault();
          first.focus();
          return;
        }
        // Not prevented: the panel closes and the browser's own Tab handling carries on.
        this.close();
        return;
      }
    }
  }

  protected onOptionClick(option: TOption, event: MouseEvent): void {
    event.preventDefault();
    event.stopPropagation();
    this.pick(option);
  }

  /**
   * Keeps the caret in the field while an option is clicked. Without it the input blurs first,
   * `forceSelection` wipes the text, and the click lands on a list that has already closed.
   */
  protected onOptionMousedown(event: MouseEvent): void {
    event.preventDefault();
  }

  protected onInputFocus(): void {
    this.onFocusIn();

    if (this.resolvedOpenOnFocus() && !this.isOpen()) {
      this.browsingAll.set(true);
      this.open();
    }
  }

  protected onInputBlur(event: FocusEvent): void {
    // The footer is a part of this control, so going into it is not leaving.
    if (this.isInFooter(event.relatedTarget)) return;
    this.onFocusOut();
    this.endEdit();
  }

  /**
   * Same rule for blur and Escape, and for the same reason: with `forceSelection` off the typed text
   * *is* the answer, so the panel closes and the text is left alone. Restoring there would wipe
   * what the user is in the middle of writing, which is the one thing that mode promises not to do.
   */
  private endEdit(): void {
    this.close();
    this.editing = false;
    if (this.forceSelection()) this.restoreSelectedText();
  }

  /** The chevron button: the whole list, or away with it. The focus is in the field either way. */
  protected onDropdownButtonClick(): void {
    if (this.isOpen()) {
      this.close();
      return;
    }
    // Opens the panel itself with `openOnFocus`, unless the field was focused already.
    this.focus();
    if (this.isOpen()) return;
    this.browsingAll.set(true);
    this.open();
  }

  /** Keeps the caret in the field, except for a press on something that takes text itself. */
  protected onFooterMousedown(event: MouseEvent): void {
    if (!(event.target as HTMLElement).closest('input, textarea, select')) event.preventDefault();
  }

  protected onFooterKeydown(event: KeyboardEvent): void {
    if (event.key === 'Escape') {
      event.preventDefault();
      // The focus first: with `openOnFocus` a field focused after closing would open again.
      this.focus();
      this.endEdit();
      return;
    }
    if (event.key !== 'Tab') return;

    const stops = this.footerFocusables();
    if (event.shiftKey && event.target === stops[0]) {
      event.preventDefault();
      this.focus();
    } else if (!event.shiftKey && event.target === stops.at(-1) && this.resolvedAppendToBody()) {
      // Not prevented: from the field the browser's own Tab goes on to what follows it, not to the
      // end of the document, where this panel is. An inline panel is in its place already.
      this.focus();
      this.close();
    }
  }

  protected onFooterFocusout(event: FocusEvent): void {
    const to = event.relatedTarget;
    if (this.isInFooter(to) || (to instanceof Node && this.elRef.nativeElement.contains(to))) {
      return;
    }
    this.onFocusOut();
    this.endEdit();
  }

  private isInFooter(target: EventTarget | null): boolean {
    return target instanceof Node && !!this.footerElement()?.contains(target);
  }

  /** Found in the DOM, as a panel appended to `<body>` is out of reach of a view query. */
  private footerElement(): HTMLElement | null {
    if (!this.isBrowser) return null;
    const scope = this.overlay.hostElement ?? (this.elRef.nativeElement as HTMLElement);
    return scope.querySelector<HTMLElement>('.gog-autocomplete__footer');
  }

  private footerFocusables(): HTMLElement[] {
    const found = this.footerElement()?.querySelectorAll<HTMLElement>(GOG_FOCUSABLE) ?? [];
    return Array.from(found).filter((el) => !el.matches(':disabled, [tabindex="-1"]'));
  }

  protected override extraPanelHeight(): number {
    return this.footerSlot() ? this.footerHeight : 0;
  }

  protected override open(): void {
    if (this.isDisabled() || this.isOpen()) return;
    super.open();
    if (this.footerSlot()) {
      afterNextRender(() => this.measureFooter(), { injector: this.ownInjector });
    }
  }

  private measureFooter(): void {
    const height = this.footerElement()?.offsetHeight ?? 0;
    if (!this.isOpen() || height === this.footerHeight) return;
    this.footerHeight = height;
    this.updatePlacement();
  }

  protected override close(): void {
    super.close();
    this.activeIndex.set(-1);
    this.browsingAll.set(false);
  }

  /** Clearing has to empty the *text* as well; the base only knows about the value. */
  protected override clearValue(event: Event): void {
    super.clearValue(event);
    this.editing = false;
    this.query.set('');
    this.cancelPendingSearch();
    this.gogSearch.emit('');
  }

  private pick(option: TOption): void {
    if (this.isOptionDisabled(option)) return;

    this.editing = false;
    this.commitValue(this.valueOf(option) as TValue);
    this.query.set(this.labelOf(option));
    this.close();
    this.cancelPendingSearch();
  }

  /** Snaps the field back to whatever `value` holds — the empty string when nothing is picked. */
  private restoreSelectedText(): void {
    this.query.set(this.selectedLabel());
  }

  private moveActive(step: number): void {
    const count = this.visibleOptions().length;
    if (count === 0) return;

    const current = this.activeIndex();
    // From "nothing highlighted", ArrowDown starts at the top and ArrowUp at the bottom.
    const next = current === -1 ? (step > 0 ? 0 : count - 1) : (current + step + count) % count;
    this.setActive(next);
  }

  private setActive(index: number): void {
    const count = this.visibleOptions().length;
    if (count === 0 || index < 0 || index >= count) return;

    this.activeIndex.set(index);
    this.scrollActiveIntoView(index);
  }

  private scrollActiveIntoView(index: number): void {
    if (!this.isBrowser) return;

    // Windowed, the row may not exist to be scrolled to: `scrollIntoView` needs an element and
    // the window's whole point is that most of them are not there. The arithmetic knows where
    // the row *would* be, which is the same answer one frame earlier.
    if (this.resolvedVirtualize()) {
      this.revealOption(index);
      return;
    }

    // The highlighted row is not focused, so nothing scrolls it into view for us.
    queueMicrotask(() => {
      const option = document.getElementById(this.optionId(index));
      // Feature-detected rather than assumed: this runs in a microtask, so a host without
      // `scrollIntoView` (jsdom, for one) would throw where nothing can catch it, and an
      // unhandled rejection fails the whole test run rather than just this line.
      if (typeof option?.scrollIntoView === 'function') {
        option.scrollIntoView({ block: 'nearest' });
      }
    });
  }

  private scheduleSearch(query: string): void {
    this.cancelPendingSearch();

    const delay = this.resolvedDebounce();
    if (delay <= 0) {
      this.gogSearch.emit(query);
      return;
    }

    this.searchTimer = setTimeout(() => {
      this.searchTimer = null;
      this.gogSearch.emit(query);
    }, delay);
  }

  private cancelPendingSearch(): void {
    if (this.searchTimer !== null) {
      clearTimeout(this.searchTimer);
      this.searchTimer = null;
    }
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogAutocompleteComponent`. Removed in 22.0.0. */
export const AutocompleteComponent = GogAutocompleteComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogAutocompleteComponent`. Removed in 22.0.0. */
export type AutocompleteComponent<
  TOption = GogDropdownOption,
  TValue = string | number | null,
> = GogAutocompleteComponent<TOption, TValue>;
