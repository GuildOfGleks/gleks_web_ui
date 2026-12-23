import type { GogSeverity } from '@guildofgleks/ui/shared';

/**
 * A series' colour: one of the theme's eight, by its number, a severity, or any CSS colour.
 *
 * The eight are computed for every theme, so that neighbours are told apart by a colour-blind reader.
 * `success` and `danger` are for what is good and bad, and not for a second series.
 */
export type GogChartColor = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | GogSeverity | (string & {});

/** How a series is drawn. */
export type GogChartSeriesType = 'bar' | 'line' | 'area';

/**
 * How a chart is drawn. `'doughnut'` and `'pie'` show the parts of a whole: the rows, by the values of the first series.
 * `'polar'` compares the rows by the areas of equal turns, and `'radar'` has a side for each row.
 */
export type GogChartType = GogChartSeriesType | 'doughnut' | 'pie' | 'polar' | 'radar';

/** What was pressed: a row of `data`, and which of its values. */
export interface GogChartPoint<T = unknown> {
  readonly item: T;
  /** The `label` of its series. */
  readonly series: string;
  readonly value: number;
  /** The row's place in `data`. */
  readonly index: number;
}

/** The theme's own colours, which are classes: their values are tokens. */
const THEME_COLORS: ReadonlySet<string> = new Set([
  ...['1', '2', '3', '4', '5', '6', '7', '8'],
  ...['accent', 'success', 'danger', 'warning', 'info'],
]);
export const PALETTE_SIZE = 8;

/** How a mark and its key in the legend are painted: by a class of the theme's, or a colour of the app's. */
export interface ChartInk {
  readonly name: string | null;
  readonly css: string | null;
}

export function inkOf(color: GogChartColor): ChartInk {
  const name = String(color);
  return THEME_COLORS.has(name) ? { name, css: null } : { name: null, css: name };
}
