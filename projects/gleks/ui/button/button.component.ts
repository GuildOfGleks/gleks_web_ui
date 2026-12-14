import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  ElementRef,
  inject,
  input,
  isDevMode,
  output,
  booleanAttribute,
} from '@angular/core';

import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GogAriaCurrent,
  GogAriaHasPopup,
  GogSeverity,
  GogSize,
  GogVariant,
  resolveConfigured,
  resolveRipple,
} from '@guildofgleks/ui/shared';
import { GogRippleDirective } from '@guildofgleks/ui/ripple';
import { GogSpinnerComponent } from '@guildofgleks/ui/spinner';

const DEFAULT_DEBOUNCE = 300;
/** Built-in default, used when neither the instance input nor `GOG_CONFIG` supplies one. */
const DEFAULT_SIZE: GogSize = 'md';

/**
 * `<gog-button routerLink>` and `<gog-button href>` look right and are wrong. The host is a custom
 * element with no role, so `href` does nothing; and Angular's `RouterLink`, finding no anchor, puts
 * `tabindex="0"` on the host — a second tab stop in front of the real `<button>`, announced as
 * nothing — and navigates on click, with no link semantics, no address to copy and no Ctrl+click
 * into a new tab. The right element is `<a gogButton routerLink>`.
 *
 * Read off the host's attributes, because the package has no router dependency: a static
 * `routerLink="/x"` leaves a `routerlink` attribute, a bound `[routerLink]` leaves the `tabindex`
 * RouterLink writes, and a `tabindex` written by hand is the same second tab stop.
 */
function warnIfUsedAsLink(host: HTMLElement): void {
  const cause = host.hasAttribute('href')
    ? '`href`'
    : host.hasAttribute('routerlink')
      ? '`routerLink`'
      : host.hasAttribute('tabindex')
        ? "`tabindex` (which Angular's RouterLink also adds)"
        : null;
  if (!cause) return;
  console.warn(
    `[gog-button] ${cause} on <gog-button> does not make a link: the host has no role, and a ` +
      'tabindex on it is a second tab stop in front of the real button. For navigation write ' +
      '<a gogButton routerLink="…"> or <a gogButton href="…">.',
    host,
  );
}

@Component({
  selector: 'gog-button',
  imports: [GogRippleDirective, GogSpinnerComponent],
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    // Drives the :host(.gog-host--full-width) rules in the stylesheet — without this
    // binding the `fullWidth` input has no visible effect.
    '[class.gog-host--full-width]': 'fullWidth()',
  },
})
export class GogButtonComponent {
  variant = input<GogVariant>('primary');
  /**
   * What the action means, as opposed to how loudly the button is drawn. `'accent'` — the
   * default — is the absence of a claim and leaves the button exactly as it was; the four status
   * names paint it in that status's colour.
   *
   * **Orthogonal to `variant`, on purpose.** A destructive action is destructive whether it is
   * filled, outlined or a ghost, so this does not add a fifth variant: it re-points the colours
   * all four are built from. `variant="ghost" severity="danger"` is a quiet delete, and
   * `variant="primary" severity="danger"` is a loud one.
   *
   * ```html
   * <gog-button severity="danger" (gogClick)="deleteAccount()">Delete account</gog-button>
   * <gog-button variant="outline" severity="warning">Discard draft</gog-button>
   * ```
   *
   * A filled severity button's label is `--gog-<status>-text-color`, which each theme states for
   * its own hue; a transparent one's is that hue mixed toward the page's ink until it reads as
   * text, since the raw status colour clears WCAG AA on the page in only five of the eleven
   * shipped themes. Override `--gog-button-<status>-ink` to change it.
   */
  severity = input<GogSeverity>('accent');
  /** Unset, falls back to `GOG_CONFIG.control.size`, then to `'md'`. */
  size = input<GogSize | undefined>(undefined);
  disabled = input(false, { transform: booleanAttribute });
  fullWidth = input(false, { transform: booleanAttribute });
  type = input<'button' | 'submit' | 'reset'>('button');
  loading = input(false, { transform: booleanAttribute });
  /**
   * Press ripple. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then to `false` — so
   * `[ripple]="false"` is how one button opts out of an app that turned it on everywhere.
   */
  ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });

  /**
   * Minimum time, in ms, between accepted clicks. This is a spam/double-click
   * guard, not a delay before the first click fires: the first click in a
   * window is emitted immediately (leading edge), and any further clicks
   * within `debounce` ms are silently dropped until the window elapses.
   * Unset, falls back to `GOG_CONFIG.button.debounce`, then to `300`.
   */
  debounce = input<number | undefined>(undefined);

  /**
   * Accessible name for the button, forwarded to the native <button>.
   * Setting `aria-label` directly on <gog-button> in a template does NOT
   * work — that attribute lands on the custom element host, not on the
   * actual interactive <button> inside it, so assistive tech never sees it.
   * Use this input instead, especially for icon-only buttons.
   */
  ariaLabel = input<string | null>(null);

  /**
   * State and relationship attributes, forwarded to the native `<button>` for the same reason
   * `ariaLabel` is: this component hides the real button, so an `[attr.aria-*]` written on
   * `<gog-button>` lands on the custom element — which has no role — and reaches nothing.
   * It fails silently, with no error and no visible difference.
   *
   * `null` (the default) omits the attribute. `false` is **not** the same as `null` here and is
   * deliberately forwarded: a toggle button in its off state has to say `aria-pressed="false"`,
   * because a button with no `aria-pressed` at all is not a toggle button — it is a button that
   * does something, and a screen reader will describe it as one.
   *
   * ```html
   * <gog-button [ariaPressed]="isRtl()" (gogClick)="toggle()">Mirror</gog-button>
   *
   * <gog-button [ariaExpanded]="isOpen()" ariaControls="filters" ariaHasPopup="dialog">
   *   Filters
   * </gog-button>
   * ```
   *
   * The `[gogButton]` directive needs none of this: it styles an element the consumer owns, so
   * `aria-pressed` written there already lands where it should.
   */
  ariaPressed = input<boolean | 'mixed' | null>(null);
  /** See `ariaPressed`. `false` renders `aria-expanded="false"`; `null` omits the attribute. */
  ariaExpanded = input<boolean | null>(null);
  /** Id of the element this button controls — pairs with `ariaExpanded`. See `ariaPressed`. */
  ariaControls = input<string | null>(null);
  /** What this button opens, if anything. See `ariaPressed`. */
  ariaHasPopup = input<GogAriaHasPopup | null>(null);
  /**
   * Marks this button as the current item of a set — `'page'` for the current page of a
   * pagination. Only the current one carries it; `false` renders `aria-current="false"`, which is
   * the same as omitting it, so leave the others at `null`. See `ariaPressed`.
   */
  ariaCurrent = input<GogAriaCurrent | null>(null);

  gogClick = output<MouseEvent>();

  /** Fully non-interactive: excluded from tab order via the native `disabled` attribute. */
  protected isNativeDisabled = computed(() => this.disabled());
  /** Logically blocked from activating (disabled OR loading), used to guard click handling. */
  protected isDisabled = computed(() => this.disabled() || this.loading());
  private static readonly SPINNER_SIZE_BY_BUTTON_SIZE: Record<GogSize, GogSize> = {
    xsm: 'sm',
    sm: 'sm',
    md: 'sm',
    lg: 'md',
    slg: 'md',
  };
  private readonly globalConfig = inject(GOG_CONFIG);
  protected readonly rippleEnabled = resolveRipple(this.ripple, this.globalConfig);
  /** Instance input → `GOG_CONFIG` → the component's own default. See `resolveConfigured`. */
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.control?.size, DEFAULT_SIZE),
  );
  protected spinnerSize = computed<GogSize>(
    () => GogButtonComponent.SPINNER_SIZE_BY_BUTTON_SIZE[this.resolvedSize()],
  );

  protected readonly resolvedDebounce = computed(() =>
    resolveConfigured(this.debounce(), this.globalConfig.button?.debounce, DEFAULT_DEBOUNCE),
  );

  /**
   * The single size modifier, replacing one `[class.gog-btn--<size>]` binding per size.
   * Always emitted — `gog-btn` has a rule for every size, `md` included.
   */
  protected readonly sizeClass = computed(() => `gog-btn--${this.resolvedSize()}`);

  /**
   * Size and severity in one binding, because a template may carry only one `[class]`. `'accent'`
   * emits nothing: it is the absence of a severity, and a `.gog-btn--accent` class would be a
   * selector that has to exist for no reason.
   */
  protected readonly stateClasses = computed(() => {
    const severity = this.severity();
    return severity === 'accent' ? this.sizeClass() : `${this.sizeClass()} gog-btn--${severity}`;
  });

  /** When the current debounce window closes, as a `performance.now()` time; 0 before any click. */
  private windowEndsAt = 0;

  constructor() {
    if (isDevMode()) {
      const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
      afterNextRender(() => warnIfUsedAsLink(host));
    }
  }

  /**
   * Decides synchronously, because a click that is not emitted has to be cancelled in the same
   * event: with `type="submit"` the native button would otherwise still submit its form, which is
   * the double submission `loading` and `debounce` are there to prevent.
   */
  protected onClick(event: MouseEvent): void {
    const now = performance.now();
    if (this.isDisabled() || now < this.windowEndsAt) {
      event.preventDefault();
      return;
    }
    this.windowEndsAt = now + this.resolvedDebounce();
    this.gogClick.emit(event);
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogButtonComponent`. Removed in 22.0.0. */
export const ButtonComponent = GogButtonComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogButtonComponent`. Removed in 22.0.0. */
export type ButtonComponent = GogButtonComponent;
