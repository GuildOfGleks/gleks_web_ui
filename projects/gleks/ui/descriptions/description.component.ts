import {
  ChangeDetectionStrategy,
  Component,
  TemplateRef,
  booleanAttribute,
  computed,
  input,
  viewChild,
} from '@angular/core';

type DescriptionValue = string | number | null | undefined;

/** A `value` nobody bound. Bound and `undefined` is a missing value, which has to be told apart. */
const UNBOUND = Symbol('unbound') as unknown as undefined;

/**
 * One field of a `gog-descriptions`: a label and its value. It draws nothing by itself. A `<dl>` may
 * hold no custom element, so `gog-descriptions` draws the `<dt>` and `<dd>`, and this holds what goes
 * in them.
 *
 * Content between the tags is drawn in place of the text. With `value` bound as well, a missing value
 * is still a dash, so a tag needs no `@if` around it. Content with no `value` is always drawn.
 */
@Component({
  selector: 'gog-description',
  template: `<ng-template
    ><ng-content>{{ text() }}</ng-content></ng-template
  >`,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDescriptionComponent {
  readonly label = input.required<string>();
  /** `null`, `undefined` and a blank string are missing; `0` is not. */
  readonly value = input<DescriptionValue>(UNBOUND);
  /** Takes the whole row: an address, a note. */
  readonly wide = input(false, { transform: booleanAttribute });

  /** @internal */
  readonly template = viewChild.required(TemplateRef);
  private readonly bound = computed(() => this.value() !== UNBOUND);
  protected readonly text = computed(() => (this.bound() ? `${this.value() ?? ''}` : ''));
  /** @internal */
  readonly missing = computed(() => this.bound() && this.text().trim() === '');
}
