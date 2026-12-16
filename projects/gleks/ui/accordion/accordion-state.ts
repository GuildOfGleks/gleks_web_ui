import { InjectionToken, Signal, TemplateRef } from '@angular/core';

export interface GogAccordionItem {
  id: string | number;
  title: string;
  /** When true, the item's header is non-interactive and skipped by keyboard navigation. */
  disabled?: boolean;

  [key: string]: unknown;
}

export interface GogAccordionHeaderContext {
  $implicit: GogAccordionItem;
  open: boolean;
}

export interface GogAccordionChevronContext {
  $implicit: GogAccordionItem;
  open: boolean;
}

/** A slot directive, as far as whoever renders it is concerned. */
export interface GogAccordionSlotTemplate<C> {
  readonly templateRef: TemplateRef<C>;
}

/**
 * What a `gog-accordion-panel` needs from the `gog-accordion` it sits in.
 *
 * A token rather than the component itself, to keep the import graph acyclic, as `gog-tabs` does:
 * the accordion renders its `items` through the panel, so the panel cannot import it back.
 */
export interface GogAccordionState {
  /** Prefix of every header and body id, unique per accordion. */
  readonly uid: string;
  readonly showChevron: Signal<boolean>;
  readonly headingLevel: Signal<2 | 3 | 4 | 5 | 6 | undefined>;
  readonly rippleEnabled: Signal<boolean>;
  /** The accordion's own slots. A panel's header and chevron fall back to them. */
  readonly headerTpl: Signal<GogAccordionSlotTemplate<GogAccordionHeaderContext> | undefined>;
  readonly chevronTpl: Signal<GogAccordionSlotTemplate<GogAccordionChevronContext> | undefined>;
  /** The body of every entry of `items`; a declared panel has its own. */
  readonly contentTpl: Signal<
    GogAccordionSlotTemplate<{ $implicit: GogAccordionItem }> | undefined
  >;
  /** The entry of `items` with this id, for the rows the accordion renders from data. */
  itemById(id: string | number): GogAccordionItem | undefined;
  isOpen(id: string | number): boolean;
  toggle(item: GogAccordionItem): void;
  onHeaderKeydown(event: KeyboardEvent): void;
}

export const GOG_ACCORDION_STATE = new InjectionToken<GogAccordionState>('GOG_ACCORDION_STATE');

/** The panel a slot directive was declared in, compared by identity. */
export interface GogAccordionPanelRef {
  readonly accordion: GogAccordionState;
}

export const GOG_ACCORDION_PANEL = new InjectionToken<GogAccordionPanelRef>('GOG_ACCORDION_PANEL');

/**
 * Present only for the panels an accordion renders itself, one per entry of `items`. Provided in
 * the accordion's `viewProviders`, which projected content cannot see, so a declared panel reads
 * `null`.
 */
export const GOG_ACCORDION_DATA_ROW = new InjectionToken<true>('GOG_ACCORDION_DATA_ROW');
