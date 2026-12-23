/*
 * `@guildofgleks/ui/chart` -- `gog-chart` and its series.
 *
 * Its own entry point, as the scheduler and the gantt have: it lives on a dashboard's route, and the root would put
 * it in every app's initial bundle (docs/entry-points.md). Nothing in the root or `shared` imports it back --
 * `check:layering` rule D.
 */
export { GogChartComponent } from './chart.component';
export { GogChartSeriesComponent } from './chart-series.component';
export type { GogChartColor, GogChartPoint, GogChartSeriesType, GogChartType } from './chart-types';
