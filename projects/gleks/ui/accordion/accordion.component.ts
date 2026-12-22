import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  model,
  output,
  Signal,
  signal,
  untracked,
} from '@angular/core';
import {
  configurableBooleanAttribute,
  GOG_CONFIG,
  GogSize,
  handleRovingFocusKeydown,
  resolveConfigured,
  resolveRipple,
} from '@guildofgleks/ui/shared';
import { GogSkeletonComponent } from '@guildofgleks/ui/skeleton';

import { GogAccordionPanelComponent } from './accordion-panel.component';
import {
  GogAccordionChevronDirective,
  GogAccordionContentDirective,
  GogAccordionHeaderDirective,
} from './accordion-slots';
import {
  GOG_ACCORDION_DATA_ROW,
  GOG_ACCORDION_STATE,
  type GogAccordionItem,
  type GogAccordionState,
} from './accordion-state';

/** Cycled by `skeletonWidth()` — see there for why these are fixed rather than random. */
const SKELETON_WIDTHS = ['62%', '45%', '71%', '53%'] as const;

export interface GogAccordionToggleEvent {
  item: GogAccordionItem;
  open: boolean;
}

/**
 * Sections that open and close. Rows come from `items`, sharing one template, or from
 * `<gog-accordion-panel>` children, each with its own markup. Given both, `items` come first.
 */
@Component({
  selector: 'gog-accordion',
  imports: [GogAccordionPanelComponent, GogSkeletonComponent],
  templateUrl: './accordion.component.html',
  styleUrl: './accordion.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: GOG_ACCORDION_STATE, useExisting: forwardRef(() => GogAccordionComponent) },
  ],
  viewProviders: [{ provide: GOG_ACCORDION_DATA_ROW, useValue: true }],
  host: {
    class: 'gog-accordion-host',
    /*
     * The skeleton rows are `aria-hidden`, and the real headers are not rendered while loading —
     * so without this the whole component is simply *empty* to a screen reader, which reads as
     * "there is nothing here" rather than "this is coming". `gog-button` and `gog-spinner-overlay`
     * already do this; see the loading-state rule in `api-design.instructions.md`.
     */
    '[attr.aria-busy]': 'loading() ? "true" : null',
  },
})
export class GogAccordionComponent implements GogAccordionState {
  private static nextUid = 0;
  readonly items = input<readonly GogAccordionItem[]>([]);

  /**
   * The single size modifier, replacing one `[class.gog-accordion--<size>]` binding per size.
   * Empty for `'lg'`: that is this component's default size, and its tokens are what every
   * `--gog-accordion-*` chain bottoms out at, so it has no modifier rule of its own.
   */
  protected readonly sizeClass = computed(() =>
    this.resolvedSize() === 'lg' ? '' : `gog-accordion--${this.resolvedSize()}`,
  );
  /** Unset, falls back to `GOG_CONFIG.accordion.size`, then to `'lg'`. */
  readonly size = input<GogSize | undefined>(undefined);
  private readonly globalConfig = inject(GOG_CONFIG);
  protected readonly resolvedSize = computed(() =>
    resolveConfigured(this.size(), this.globalConfig.accordion?.size, 'lg' as GogSize),
  );
  /**
   * Press ripple. Unset, falls back to `GOG_CONFIG.ripple.enabled`, then to `false` — so
   * `[ripple]="false"` opts one instance out of an app that turned it on everywhere.
   */
  readonly ripple = input<boolean | undefined, unknown>(undefined, {
    transform: configurableBooleanAttribute,
  });
  /** Declared after the input it reads: field initialisers run in source order. */
  readonly rippleEnabled = resolveRipple(this.ripple, this.globalConfig);

  readonly expandFirst = input(false, { transform: booleanAttribute });
  readonly multi = input(false, { transform: booleanAttribute });
  readonly loading = input(false, { transform: booleanAttribute });
  /**
   * How many skeleton rows to render while `loading` is true and there are no rows yet — the
   * common case of "the list itself hasn't arrived yet," where there's no count to derive one
   * from. Ignored once there are `items` or panels: then one skeleton row is rendered per row
   * instead, so the placeholder matches the eventual shape.
   */
  readonly skeletonCount = input(3);
  readonly showChevron = input(true, { transform: booleanAttribute });
  /**
   * When set, wraps each header button in `role="heading"` with this `aria-level`,
   * so screen-reader users navigating by headings can find accordion sections.
   * Left unset by default since not every accordion instance represents document structure
   * (e.g. one nested inside a card).
   */
  readonly headingLevel = input<2 | 3 | 4 | 5 | 6 | undefined>(undefined);
  /**
   * Two-way bindable set of currently open item ids. Exposed as a model so consumers
   * can drive the accordion externally (e.g. `[(openIds)]="mySet"`) instead of only
   * reacting to the `gogToggle` output.
   */
  readonly openIds = model<ReadonlySet<string | number>>(new Set());
  /**
   * The one open section, for single-open mode: `[(openId)]="section"`, `null` when all are closed.
   * It mirrors `openIds`, which stays the source of truth. Writing it opens that section alone;
   * under `multi` it reads the one that has been open longest, so bind `openIds` there.
   */
  readonly openId = model<string | number | null>(null);
  readonly gogToggle = output<GogAccordionToggleEvent>();

  private readonly headerSlots = contentChildren(GogAccordionHeaderDirective, {
    descendants: true,
  });
  private readonly chevronSlots = contentChildren(GogAccordionChevronDirective, {
    descendants: true,
  });
  private readonly contentSlots = contentChildren(GogAccordionContentDirective, {
    descendants: true,
  });
  readonly headerTpl: Signal<GogAccordionHeaderDirective | undefined> = computed(() =>
    this.headerSlots().find((slot) => slot.belongsToAccordion(this)),
  );
  readonly chevronTpl: Signal<GogAccordionChevronDirective | undefined> = computed(() =>
    this.chevronSlots().find((slot) => slot.belongsToAccordion(this)),
  );
  readonly contentTpl: Signal<GogAccordionContentDirective | undefined> = computed(() =>
    this.contentSlots().find((slot) => slot.belongsToAccordion(this)),
  );

  private readonly panelChildren = contentChildren(GogAccordionPanelComponent, {
    descendants: true,
  });
  /** Declared panels, those of a nested accordion left out. */
  private readonly panels = computed(() =>
    this.panelChildren().filter((panel) => panel.accordion === this),
  );
  private readonly itemsById = computed(() => new Map(this.items().map((item) => [item.id, item])));

  /**
   * Unique per-instance id prefix. Prevents duplicate DOM ids (and therefore broken
   * aria-controls/aria-labelledby wiring) when several accordions render on the same
   * page and their items happen to share `id` values (e.g. ids coming straight from a DB).
   */
  readonly uid = `gog-acc-${GogAccordionComponent.nextUid++}`;
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /**
   * Tracks whether the expandFirst auto-open has already run, independently of
   * `openIds` itself. Reading `openIds().size` directly inside the effect would
   * re-subscribe the effect to every future toggle (since `openIds()` gets read
   * on every run once `expandFirst` is true), causing pointless re-evaluation
   * on each click and re-opening the first item if `items` is later replaced
   * with a new array reference after the user closed everything by hand.
   */
  private readonly autoExpanded = signal(false);
  protected readonly skeletonRows = computed(() => {
    const count = this.items().length || this.panels().length || this.skeletonCount();
    return Array.from({ length: count }, (_, index) => index);
  });

  /**
   * Placeholder title widths, cycled by row index.
   *
   * Every bar used to be 55%, which reads as a repeating progress artifact rather than as text
   * that has not arrived — real titles are not all the same length. Cycled rather than random:
   * a random width would differ between the server-rendered pass and hydration, and would make
   * every snapshot of this component unstable.
   */
  protected skeletonWidth(index: number): string {
    return SKELETON_WIDTHS[index % SKELETON_WIDTHS.length];
  }

  /** The value `openId` and `openIds` last agreed on, so each sync can tell which of them moved. */
  private syncedOpenId: string | number | null = null;

  constructor() {
    effect(() => {
      const id = this.openId();
      untracked(() => {
        if (id === this.syncedOpenId) return;
        this.syncedOpenId = id;
        this.openIds.set(new Set(id === null ? [] : [id]));
      });
    });

    effect(() => {
      const open = this.openIds();
      untracked(() => this.syncOpenId(open));
    });

    effect(() => {
      const first = this.items()[0]?.id ?? this.panels()[0]?.resolvedId();

      if (!this.expandFirst() || first === undefined || untracked(this.autoExpanded)) {
        return;
      }

      untracked(() => this.setOpenIds(new Set([first])));
      this.autoExpanded.set(true);
    });
  }

  private setOpenIds(open: ReadonlySet<string | number>): void {
    this.openIds.set(open);
    this.syncOpenId(open);
  }

  private syncOpenId(open: ReadonlySet<string | number>): void {
    const [first = null] = open;
    if (first === this.syncedOpenId) return;
    this.syncedOpenId = first;
    this.openId.set(first);
  }

  itemById(id: string | number): GogAccordionItem | undefined {
    return this.itemsById().get(id);
  }

  isOpen(id: string | number): boolean {
    return this.openIds().has(id);
  }

  toggle(item: GogAccordionItem): void {
    if (item.disabled) {
      return;
    }

    const id = item.id;
    const current = this.openIds();
    const next = new Set(current);

    if (next.has(id)) {
      next.delete(id);
    } else {
      if (!this.multi()) next.clear();
      next.add(id);
    }

    this.setOpenIds(next);
    this.gogToggle.emit({ item, open: next.has(id) });
  }

  onHeaderKeydown(event: KeyboardEvent): void {
    const host = this.host.nativeElement;
    // Disabled headers are excluded so arrow/Home/End navigation skips over them,
    // matching the WAI-ARIA expectation that non-interactive controls aren't focus stops.
    // The headers of an accordion nested in a body are that accordion's, not a stop of this one.
    const headers = Array.from(
      host.querySelectorAll<HTMLButtonElement>('.gog-accordion__header:not([disabled])'),
    ).filter((header) => header.closest('.gog-accordion-host') === host);

    handleRovingFocusKeydown(event, headers);
  }
}

/** @deprecated since 21.21.0 (2026-12-14) — use `GogAccordionComponent`. Removed in 22.0.0. */
export const AccordionComponent = GogAccordionComponent;
/** @deprecated since 21.21.0 (2026-12-14) — use `GogAccordionComponent`. Removed in 22.0.0. */
export type AccordionComponent = GogAccordionComponent;
