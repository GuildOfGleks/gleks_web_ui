import { Directive, inject, TemplateRef } from '@angular/core';

import {
  GOG_ACCORDION_PANEL,
  GOG_ACCORDION_STATE,
  type GogAccordionChevronContext,
  type GogAccordionHeaderContext,
  type GogAccordionItem,
  type GogAccordionPanelRef,
  type GogAccordionState,
} from './accordion-state';

/**
 * Where a slot was declared. Content queries reach every descendant, so an accordion also sees the
 * slots of its panels and of any accordion nested in them; each side takes only its own.
 */
abstract class AccordionSlot {
  private readonly accordion = inject(GOG_ACCORDION_STATE, { optional: true });
  private readonly panel = inject(GOG_ACCORDION_PANEL, { optional: true });

  /** Declared directly in this accordion, outside its panels. */
  belongsToAccordion(accordion: GogAccordionState): boolean {
    return this.accordion === accordion && this.panel?.accordion !== accordion;
  }

  /** Declared directly in this panel, outside any accordion nested in it. */
  belongsToPanel(panel: GogAccordionPanelRef): boolean {
    return this.panel === panel && this.accordion === panel.accordion;
  }
}

/**
 * A body. On the accordion it is rendered once per entry of `items`. Inside a
 * `gog-accordion-panel` it makes that panel's body **lazy**: built the first time the panel opens
 * and kept afterwards, as `gogTabContent` does for a tab.
 */
@Directive({
  selector: '[gogAccordionContent]',
})
export class GogAccordionContentDirective extends AccordionSlot {
  readonly templateRef = inject<TemplateRef<{ $implicit: GogAccordionItem }>>(TemplateRef);
}

/** A header's markup: for every row on the accordion, for one row inside a `gog-accordion-panel`. */
@Directive({
  selector: '[gogAccordionHeader]',
})
export class GogAccordionHeaderDirective extends AccordionSlot {
  readonly templateRef = inject<TemplateRef<GogAccordionHeaderContext>>(TemplateRef);
}

/** A chevron's markup, scoped like `gogAccordionHeader`. */
@Directive({
  selector: '[gogAccordionChevron]',
})
export class GogAccordionChevronDirective extends AccordionSlot {
  readonly templateRef = inject<TemplateRef<GogAccordionChevronContext>>(TemplateRef);
}
