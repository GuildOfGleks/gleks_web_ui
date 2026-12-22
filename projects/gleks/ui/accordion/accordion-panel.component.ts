import { isPlatformBrowser, NgTemplateOutlet } from '@angular/common';
import {
  booleanAttribute,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  DestroyRef,
  effect,
  ElementRef,
  forwardRef,
  inject,
  input,
  PLATFORM_ID,
  signal,
  untracked,
} from '@angular/core';

import { GogIconComponent } from '@guildofgleks/ui/icon';
import { GogRippleDirective } from '@guildofgleks/ui/ripple';

import {
  GogAccordionChevronDirective,
  GogAccordionContentDirective,
  GogAccordionHeaderDirective,
} from './accordion-slots';
import {
  GOG_ACCORDION_DATA_ROW,
  GOG_ACCORDION_PANEL,
  GOG_ACCORDION_STATE,
  type GogAccordionItem,
  type GogAccordionPanelRef,
} from './accordion-state';

/**
 * One section of a `gog-accordion`, declared in the template with its own body.
 *
 * ```html
 * <gog-accordion [(openId)]="section">
 *   <gog-accordion-panel panelId="contact" title="Contact details">…</gog-accordion-panel>
 *   <gog-accordion-panel panelId="billing" title="Billing" [disabled]="!canBill()">
 *     <ng-template gogAccordionContent><app-billing /></ng-template>
 *   </gog-accordion-panel>
 * </gog-accordion>
 * ```
 *
 * Content written directly in the panel is built at once and hidden while closed; inside
 * `gogAccordionContent` it is built on first open. The accordion renders its `items` through this
 * component too, so both forms are one implementation.
 */
@Component({
  selector: 'gog-accordion-panel',
  imports: [GogIconComponent, GogRippleDirective, NgTemplateOutlet],
  templateUrl: './accordion-panel.component.html',
  styleUrl: './accordion-panel.component.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    { provide: GOG_ACCORDION_PANEL, useExisting: forwardRef(() => GogAccordionPanelComponent) },
  ],
  host: {
    class: 'gog-accordion__item',
    '[class.gog-accordion__item--open]': 'open()',
    '[class.gog-accordion__item--disabled]': 'disabled()',
    // A static `title="…"` also lands on the element, where the browser turns it into a tooltip
    // over the whole panel, body included.
    '[attr.title]': 'null',
  },
})
export class GogAccordionPanelComponent implements GogAccordionPanelRef {
  private static nextUid = 0;
  private readonly generatedId = `gog-accordion-panel-${GogAccordionPanelComponent.nextUid++}`;

  /**
   * What `openId` and `openIds` name this panel by. Unset, it is generated, which is enough for a
   * panel nothing opens from outside. Not `id`: that attribute stays yours, for an anchor link.
   */
  readonly panelId = input<string | number | undefined>(undefined);
  /** Header text. A `gogAccordionHeader` template inside the panel replaces it. */
  readonly title = input('');
  /** The header is non-interactive and skipped by keyboard navigation. */
  readonly disabled = input(false, { transform: booleanAttribute });

  /** Read by the slot directives and by the accordion's own query. */
  readonly accordion = inject(GOG_ACCORDION_STATE);
  private readonly isDataRow = inject(GOG_ACCORDION_DATA_ROW, { optional: true }) === true;

  readonly resolvedId = computed(() => this.panelId() ?? this.generatedId);
  protected readonly open = computed(() => this.accordion.isOpen(this.resolvedId()));

  /** What the templates and `gogToggle` receive: the entry of `items`, or this panel as one. */
  protected readonly item = computed<GogAccordionItem>(() => {
    const id = this.resolvedId();
    const entry = this.isDataRow ? this.accordion.itemById(id) : undefined;
    return entry ?? { id, title: this.title(), disabled: this.disabled() };
  });

  private readonly headerSlots = contentChildren(GogAccordionHeaderDirective, {
    descendants: true,
  });
  private readonly chevronSlots = contentChildren(GogAccordionChevronDirective, {
    descendants: true,
  });
  private readonly contentSlots = contentChildren(GogAccordionContentDirective, {
    descendants: true,
  });

  protected readonly headerTpl = computed(
    () =>
      this.headerSlots().find((slot) => slot.belongsToPanel(this)) ?? this.accordion.headerTpl(),
  );
  protected readonly chevronTpl = computed(
    () =>
      this.chevronSlots().find((slot) => slot.belongsToPanel(this)) ?? this.accordion.chevronTpl(),
  );
  private readonly lazyTpl = computed(() =>
    this.contentSlots().find((slot) => slot.belongsToPanel(this)),
  );
  /** `items` bodies are built at once, as they always were; a panel's own template waits. */
  protected readonly bodyTpl = computed(() => {
    if (this.isDataRow) return this.accordion.contentTpl();
    return this.open() || this.everOpened() ? this.lazyTpl() : undefined;
  });
  /** Latches on first open, so a lazy body is built once and keeps its state when closed. */
  private readonly everOpened = signal(false);

  /**
   * Open and finished opening. The body clips while its height animates; kept once open, the clip
   * cut off a dropdown or menu opened inside it, and the body's `transform` put that dropdown under
   * the items below. A settled body drops both. Closing unsettles at once, so the collapse animates
   * clipped.
   */
  protected readonly settled = signal(false);

  constructor() {
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    const isBrowser = isPlatformBrowser(inject(PLATFORM_ID));
    let timer: ReturnType<typeof setTimeout> | undefined;
    inject(DestroyRef).onDestroy(() => clearTimeout(timer));

    effect(() => {
      const open = this.open();
      untracked(() => {
        clearTimeout(timer);
        if (!open) {
          this.settled.set(false);
          return;
        }
        this.everOpened.set(true);
        if (!isBrowser) return;
        const wait = toMs(
          getComputedStyle(host).getPropertyValue('--gog-accordion-body-transition-duration'),
        );
        timer = setTimeout(() => this.settled.set(true), wait);
      });
    });
  }
}

/** `'0.2s'` → 200, `'150ms'` → 150, anything else → 0. */
function toMs(duration: string): number {
  const value = Number.parseFloat(duration);
  if (!Number.isFinite(value)) return 0;
  return duration.trim().endsWith('ms') ? value : value * 1000;
}
