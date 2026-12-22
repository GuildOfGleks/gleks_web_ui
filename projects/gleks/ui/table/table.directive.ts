import { booleanAttribute, computed, Directive, inject, input } from '@angular/core';

import { GOG_CONFIG, type GogSize, resolveConfigured } from '@guildofgleks/ui/shared';

/**
 * Makes a `<table>` you write yourself look like a `gog-table`:
 *
 * ```html
 * <table gogTable size="sm">
 *   <tbody>
 *     <tr><th scope="row">Blocked</th><td>No</td></tr>
 *   </tbody>
 * </table>
 * ```
 *
 * For a table that is not rows of one shape under columns: a list of names and values, cells that
 * span, rows that differ. It gives the look and nothing else — no sorting, paging or selection,
 * which is `gog-table`'s work — and leaves the markup, with its `scope` and `<caption>`, yours.
 *
 * Rows need a `<thead>`, `<tbody>` or `<tfoot>` around them, as a browser adds one only when it
 * parses HTML and Angular creates elements directly. Wrap the table in `gog-scroll axis="horizontal"`
 * if it can be wider than its place.
 */
@Directive({
  selector: 'table[gogTable]',
  host: {
    class: 'gog-native-table',
    '[class]': 'sizeClass()',
    '[class.gog-native-table--striped]': 'striped()',
    '[class.gog-native-table--col-borders]': 'showColumnBorders()',
  },
})
export class GogTableDirective {
  /** Row density. Unset, falls back to `GOG_CONFIG.table.size`, then to `'lg'`, as on `gog-table`. */
  readonly size = input<GogSize | undefined>(undefined);
  /** Tints every second row of each `<tbody>`. */
  readonly striped = input(false, { transform: booleanAttribute });
  /** Draws the vertical rules between columns. */
  readonly showColumnBorders = input(false, { transform: booleanAttribute });

  private readonly globalConfig = inject(GOG_CONFIG);
  protected readonly sizeClass = computed(
    () =>
      `gog-native-table--${resolveConfigured(this.size(), this.globalConfig.table?.size, 'lg' as GogSize)}`,
  );
}
