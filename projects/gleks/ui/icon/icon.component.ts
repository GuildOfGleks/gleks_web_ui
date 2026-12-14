import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  PLATFORM_ID,
  PendingTasks,
  TemplateRef,
  computed,
  input,
  inject,
  isDevMode,
  booleanAttribute,
} from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import {
  CORE_ICON_DEFS,
  GOG_ICONS,
  GogBuiltinIconName,
  GogIconName,
} from '@guildofgleks/ui/shared';

import { catalogue, loadCatalogue } from './icon-catalogue';

export type { GogIconName, GogBuiltinIconName } from '@guildofgleks/ui/shared';

/**
 * Names already warned about, so a missing icon rendered in a `@for` logs once rather than once
 * per row. Module-level because the point is one message per name per page, not per component.
 */
const warnedNames = new Set<string>();

function isCoreName(name: string): name is keyof typeof CORE_ICON_DEFS {
  return Object.prototype.hasOwnProperty.call(CORE_ICON_DEFS, name);
}

@Component({
  selector: 'gog-icon',
  imports: [NgTemplateOutlet],
  template: `
    @if (template(); as iconTpl) {
      <ng-container *ngTemplateOutlet="iconTpl" />
    } @else if (iconSvg(); as svg) {
      <span [innerHTML]="svg"></span>
    }
  `,
  styleUrl: './icon.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    class: 'gog-icon',
    '[attr.aria-hidden]': 'ariaHidden() ? "true" : null',
    // The host is a custom element, which ARIA treats as a generic, and a generic may not be
    // named — Chrome exposes it as "generic", and screen readers skip it in reading mode.
    '[attr.role]': 'ariaHidden() ? null : "img"',
    '[attr.aria-label]': 'ariaHidden() ? null : ariaLabel()',
  },
})
export class GogIconComponent {
  private readonly sanitizer = inject(DomSanitizer);
  private readonly pendingTasks = inject(PendingTasks);
  /** App-registered icons; overrides a built-in of the same name. See `provideGogIcons`. */
  private readonly registered = inject(GOG_ICONS);

  /**
   * The `<svg>` the server rendered into this host, read once at construction, before Angular
   * touches the DOM. While the catalogue chunk is still on its way, hydration draws this — the same
   * markup the server produced — so the DOM matches the server's and the icon never blinks out.
   * `null` for an icon created on the client, whose host starts empty.
   */
  private readonly serverMarkup: string | null = isPlatformBrowser(inject(PLATFORM_ID))
    ? (inject<ElementRef<HTMLElement>>(ElementRef).nativeElement.querySelector(
        ':scope > span > svg',
      )?.outerHTML ?? null)
    : null;

  /** A built-in name, or one registered through `provideGogIcons(...)`. */
  readonly name = input<GogIconName>('close');
  readonly template = input<TemplateRef<unknown> | null>(null);
  readonly title = input('');
  readonly ariaHidden = input(true, { transform: booleanAttribute });

  protected readonly ariaLabel = computed(() =>
    this.ariaHidden() ? null : this.title() || this.name(),
  );

  /**
   * The markup to render, or `null` when the name resolves to nothing.
   *
   * Registered names first, then the core glyphs (eager, in `shared`), then the catalogue, which
   * loads on the first name that needs it. Until it arrives the icon draws what the server drew,
   * or nothing. The server waits for it (`PendingTasks`), so server-rendered HTML always carries
   * the glyph.
   *
   * An unknown name renders **nothing** and warns in dev mode — it never throws. An icon is
   * decoration: taking an app down mid-render over a typo in a glyph name would be a far worse
   * failure than the missing glyph, and the warning is what gets the typo fixed. A name counts as
   * unknown only once the catalogue has been looked through.
   */
  protected readonly iconSvg = computed(() => {
    const name = this.name();
    const markup =
      this.registered[name] ?? (isCoreName(name) ? CORE_ICON_DEFS[name] : this.fromCatalogue(name));

    if (markup === undefined) return this.serverMarkup && this.trust(this.serverMarkup);

    if (markup === null) {
      if (isDevMode() && !warnedNames.has(name)) {
        warnedNames.add(name);
        console.warn(
          `[gog-icon] No icon named "${name}". Register it with provideGogIcons({ '${name}': '<svg…>' }), or use one of the built-ins.`,
        );
      }
      return null;
    }

    return this.trust(markup);
  });

  /** The glyph, `null` if the catalogue has no such name, `undefined` while it is still loading. */
  private fromCatalogue(name: string): string | null | undefined {
    const loaded = catalogue();
    if (loaded) return loaded[name as GogBuiltinIconName] ?? null;
    this.request();
    return undefined;
  }

  private requested = false;

  private request(): void {
    if (this.requested) return;
    this.requested = true;
    // Registered synchronously, so a server render (and `whenStable`) cannot settle before it.
    // Nothing here writes a signal: the catalogue signal is set later, when the import resolves.
    const done = this.pendingTasks.add();
    void loadCatalogue().finally(done);
  }

  private trust(markup: string) {
    return this.sanitizer.bypassSecurityTrustHtml(markup);
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogIconComponent`. Removed in 22.0.0. */
export const IconComponent = GogIconComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogIconComponent`. Removed in 22.0.0. */
export type IconComponent = GogIconComponent;
