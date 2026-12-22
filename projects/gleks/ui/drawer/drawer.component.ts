import { ChangeDetectionStrategy, Component, contentChild, Directive, input } from '@angular/core';
import { type DialogConfig, GogDialogBase, type GogDrawerSide } from '@guildofgleks/ui/dialog';

/** The drawer's row of buttons, on your own element: it stays in sight while the content scrolls. */
@Directive({
  selector: '[gogDrawerFooter]',
  host: { class: 'gog-dialog__footer' },
})
export class GogDrawerFooterDirective {}

/**
 * A panel that slides in from an edge of the window, over the page: a list's filters, a record beside its
 * table, a phone's navigation.
 *
 * ```html
 * <gog-drawer [(open)]="filtering" title="Filters">
 *   <app-filters [(value)]="filters" />
 *   <div gogDrawerFooter><gog-button (gogClick)="apply()">Apply</gog-button></div>
 * </gog-drawer>
 * ```
 *
 * It is a dialog in another place, drawn by the app's one `<gog-dynamic-dialog />` with all a dialog has:
 * the focus trap, Escape, the scroll lock, the stacking. The options are read when it opens.
 */
@Component({
  selector: 'gog-drawer',
  template: `
    <ng-template #content><ng-content /></ng-template>
    <ng-template #footer><ng-content select="[gogDrawerFooter]" /></ng-template>
  `,
  styles: `
    :host {
      display: none;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GogDrawerComponent extends GogDialogBase {
  /** The edge it is at. `start` and `end` follow the text direction. */
  readonly side = input<GogDrawerSide>('end');
  /** At `start` and `end`; unset, `--gog-drawer-width`. Always leaves `--gog-drawer-gap` of the window. */
  readonly width = input<string | undefined>(undefined);
  /** At `top` and `bottom`; unset, `--gog-drawer-height`: as tall as the content. */
  readonly height = input<string | undefined>(undefined);

  protected override readonly footerSlot = contentChild(GogDrawerFooterDirective);

  protected override options(): Partial<DialogConfig> {
    return { side: this.side(), width: this.width(), height: this.height() };
  }
}
