import {
  ChangeDetectionStrategy,
  Component,
  DestroyRef,
  Directive,
  ElementRef,
  TemplateRef,
  afterNextRender,
  computed,
  contentChild,
  inject,
  input,
  output,
  signal,
  viewChild,
  booleanAttribute,
} from '@angular/core';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogIconComponent, type GogIconName } from '@guildofgleks/ui/icon';
import { GOG_CONFIG, GogAlertLive, GogSeverity, resolveConfigured } from '@guildofgleks/ui/shared';

/**
 * Custom markup for the alert's leading icon:
 *
 * ```html
 * <ng-template gogAlertIcon><my-icon /></ng-template>
 * ```
 */
@Directive({ selector: '[gogAlertIcon]' })
export class GogAlertIconDirective {
  readonly templateRef = inject<TemplateRef<unknown>>(TemplateRef);
}

/** Built-in default, used when `GOG_CONFIG.labels.closeAlert` is unset. */
const DEFAULT_CLOSE_LABEL = 'Dismiss message';

/**
 * The icon each severity shows when `iconName` is unset. `'accent'` carries no claim, so it
 * borrows `info`'s glyph rather than having one of its own — there is no icon for "this is a
 * message", and inventing one would say something the severity does not.
 */
const SEVERITY_ICONS: Record<GogSeverity, GogIconName> = {
  accent: 'info',
  success: 'success',
  danger: 'error',
  warning: 'warning',
  info: 'info',
};

/**
 * How long, in ms, a changed text has to stand still before it is announced. Longer than a second, so that a countdown is heard
 * once, when it stops, and not at every tick.
 */
const SETTLE = 1500;

/** Severities whose default announcement interrupts. See `GogAlertLive`. */
const ASSERTIVE_SEVERITIES: readonly GogSeverity[] = ['danger', 'warning'];

/**
 * A persistent, in-flow message — the thing `gog-toast` is not.
 *
 * A toast is transient, queued and portalled to a corner; this renders where it is written and
 * stays until something removes it. `docs/alert.md` has the argument for why it is a component
 * rather than a class, and the short version is that it owns semantics a class cannot express.
 *
 * **How it announces, and why the region is a separate hidden element.** A live region has to be
 * in the DOM *before* the text it announces lands inside it. An alert written as
 * `@if (error()) { <gog-alert>…</gog-alert> }` arrives with its own text in one insertion, and a
 * screen reader routinely skips that — the exact trap `gog-toast-container` exists to work
 * around, and the reason its regions are permanently mounted. So the visible alert renders
 * normally and a visually-hidden region beside it, empty at first, takes a copy of the text one
 * render later. The mutation inside an existing region is what gets announced. A text that changes
 * while the alert stays is copied again, once it has settled.
 *
 * That is also why the copy is read off the DOM rather than from an input: the body is projected
 * content, and the component has no other way to know what it says.
 */
@Component({
  selector: 'gog-alert',
  imports: [GogButtonComponent, GogIconComponent],
  templateUrl: './alert.component.html',
  styleUrl: './alert.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[class]': 'hostClasses()',
  },
})
export class GogAlertComponent {
  /**
   * What the message *means*. Shared with `gog-button`, `gog-progressbar` and `gogBadge`, so an
   * alert matches the rest of an app for free. `'accent'` is the library's own colour and claims
   * nothing, which is the right default for a notice that is neither good news nor bad.
   */
  readonly severity = input<GogSeverity>('accent');

  /** Optional title, above the projected body. */
  readonly heading = input<string>();

  /** Shows the close button and enables `dismissed`. The alert never removes itself. */
  readonly dismissible = input(false, { transform: booleanAttribute });

  /**
   * Overrides the severity's own glyph. `null` suppresses the icon entirely — for an alert whose
   * body already carries its meaning in words, and where a second signal is noise.
   */
  readonly iconName = input<GogIconName | null | undefined>(undefined);

  /** Projected `gogAlertIcon` template, shown in place of `iconName`. */
  protected readonly iconSlot = contentChild(GogAlertIconDirective);

  /**
   * How this message reaches a screen reader. **Defaults from `severity`** — `danger` and
   * `warning` interrupt, the rest wait — which is the less wrong default, since an unannounced
   * error costs more than an over-announced notice.
   *
   * **Set `'off'` for an alert that is on the page when it loads.** That is the commonest case and
   * the one the default gets wrong: a reader arriving at a page does not need it interrupted about
   * a message that was already there. The component cannot tell the two apart — see `GogAlertLive`
   * for what was measured before this was left to you.
   */
  readonly live = input<GogAlertLive | undefined>(undefined);

  /**
   * Pressed, not dismissed: the alert stays in the DOM and the consumer decides what happens.
   * A component that removed itself would take the focused element with it — see `docs/alert.md`
   * §3, which is iteration 2's work.
   */
  readonly dismissed = output<void>();

  private readonly globalConfig = inject(GOG_CONFIG);
  protected readonly closeLabel = computed(() =>
    resolveConfigured(undefined, this.globalConfig.labels?.closeAlert, DEFAULT_CLOSE_LABEL),
  );

  protected readonly hasIcon = computed(() => !!this.iconSlot() || this.iconName() !== null);

  protected readonly resolvedIconName = computed(
    () => this.iconName() ?? SEVERITY_ICONS[this.severity()],
  );

  protected readonly resolvedLive = computed<GogAlertLive>(
    () => this.live() ?? (ASSERTIVE_SEVERITIES.includes(this.severity()) ? 'assertive' : 'polite'),
  );

  /** `role` and `aria-live` both, because support for either alone is uneven. */
  protected readonly liveRole = computed(() =>
    this.resolvedLive() === 'assertive'
      ? 'alert'
      : this.resolvedLive() === 'polite'
        ? 'status'
        : null,
  );

  private readonly contentEl = viewChild<ElementRef<HTMLElement>>('content');
  /**
   * Empty until after the first render, which is the whole mechanism: the region exists, then the
   * text arrives inside it. Filling it during the first render would announce nothing.
   */
  protected readonly announcement = signal('');

  constructor() {
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      const element = this.contentEl()!.nativeElement;
      const copy = () =>
        this.announcement.set(
          this.resolvedLive() === 'off'
            ? ''
            : (element.textContent?.replace(/\s+/g, ' ').trim() ?? ''),
        );
      copy();
      let settled: ReturnType<typeof setTimeout> | undefined;
      const observer = new MutationObserver(() => {
        clearTimeout(settled);
        settled = setTimeout(copy, SETTLE);
      });
      observer.observe(element, { childList: true, subtree: true, characterData: true });
      destroyRef.onDestroy(() => {
        observer.disconnect();
        clearTimeout(settled);
      });
    });
  }

  protected readonly hostClasses = computed(() =>
    ['gog-alert', `gog-alert--${this.severity()}`, this.hasIcon() ? 'gog-alert--has-icon' : null]
      .filter((className): className is string => className !== null)
      .join(' '),
  );

  protected onDismiss(): void {
    this.dismissed.emit();
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogAlertComponent`. Removed in 22.0.0. */
export const AlertComponent = GogAlertComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogAlertComponent`. Removed in 22.0.0. */
export type AlertComponent = GogAlertComponent;
