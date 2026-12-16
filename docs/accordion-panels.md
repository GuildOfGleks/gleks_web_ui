# `gog-accordion` declarative panels

**Target: the minor `docs/primeng-migration.md` is building, the next item of phase 3.**
`gog-accordion` renders `items[]` through one shared template. That suits a list of like things (an
FAQ) and not the other common accordion: three sections of a form, each with its own markup, where
the one shared template becomes a `@switch` on `item.id`. PrimeNG's `p-accordion-panel` is written
the second way, so every migrated accordion hits this.

## The API

```html
<gog-accordion [(openId)]="section">
  <gog-accordion-panel panelId="contact" title="Contact details">
    <app-contact-form />
  </gog-accordion-panel>

  <gog-accordion-panel panelId="billing" [disabled]="!canBill()">
    <ng-template gogAccordionHeader let-open="open">Billing <gog-tag>New</gog-tag></ng-template>
    <ng-template gogAccordionContent><app-billing /></ng-template>
  </gog-accordion-panel>
</gog-accordion>
```

| New API                  | Type                                    | Default   |
| ------------------------ | --------------------------------------- | --------- |
| `gog-accordion-panel`    | component, `GogAccordionPanelComponent` |           |
| — `panelId`              | `string \| number`                      | generated |
| — `title`                | `string`                                | `''`      |
| — `disabled`             | `boolean`                               | `false`   |
| `gog-accordion` `openId` | model, `string \| number \| null`       | `null`    |

`items`, `openIds`, `multi`, `gogToggle` and the three slots keep working exactly as they do.

## Decisions (approved by the owner, 2026-12-16)

1. **One new element, not PrimeNG's three.** The body is the panel's own content and a plain header
   is `title`, as on `gog-tab`. A rich header is a slot, which the library's rule makes a directive
   on a template. `gog-accordion-header` and `gog-accordion-content` elements would be a second
   slot mechanism. The schematic (phase 5) folds PrimeNG's three elements into this one.
2. **The existing slot directives are reused inside a panel.** `gogAccordionHeader` and
   `gogAccordionChevron` on the accordion apply to every panel; inside a panel they apply to that
   panel and win. The context does not change: `$implicit` is a `GogAccordionItem`, which a panel
   supplies as `{ id: panelId, title, disabled }`, and `gogToggle` emits the same.
3. **`gogAccordionContent` inside a panel means lazy**: built on first open, kept afterwards.
   Content written directly in the panel is built at once and hidden. This is `gogTabContent`'s
   rule, with no `lazy` input.
4. **`openId`, not `value`.** It sits beside `openIds` and means the same thing for one section;
   `value` is PrimeNG's word, and D1 keeps that vocabulary in the schematic. `openIds` stays the
   source of truth and `openId` mirrors it, so either may be bound. Writing `openId` opens that
   section alone; it is meant for single-open mode, and under `multi` an app binds `openIds`.
5. **`panelId`, not `id`.** A panel is a real element in the DOM, so `id`, `class` and `data-*` on
   it stay the consumer's own: an anchor link to `id="billing"` works. An input named `id` would
   take that attribute over.
6. **`items[]` is rendered through the same panel component**, so the markup, the styles and the
   settling logic exist once. The wrapper of a row changes from a `<div>` to a
   `<gog-accordion-panel>` carrying the same `gog-accordion__item` classes.
7. **No `[(open)]` on a panel.** The accordion already owns which sections are open, and
   single-open mode needs one owner. Two bindings could contradict each other.

## Traps to cover

- **Nested accordions.** Signal content queries reach descendants, so an outer accordion would take
  the header template of one nested in its panel. Each slot directive records the panel it was
  declared in, and an accordion accepts only those at its own level. Arrow-key navigation has the
  same flaw today (it collects every header under the host) and is fixed with it.
- **`expandFirst`, `loading`** read `items` only today: both must count panels.
- **Panels behind `@if`/`@for`**, and a panel inside a consumer's wrapper component, which a content
  query does not see: opening and closing must not depend on the query.

## Status

| Step                                                                         | State |
| ---------------------------------------------------------------------------- | ----- |
| The API above approved by the owner                                          | done  |
| `gog-accordion-panel`, `items[]` rendered through it, `openId`               | done  |
| Specs: slots and precedence, lazy, nesting, `openId`, `expandFirst`, loading | done  |
| Showcase examples, the specimen page                                         | done  |
| `AGENTS.md`, README, CHANGELOG, `lab-after-publish.md`                       | done  |
