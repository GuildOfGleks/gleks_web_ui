/*
 * `@guildofgleks/ui/gantt` -- `gog-gantt`, its columns and its slots.
 *
 * Its own entry point for the reason the scheduler has one: a large component that lives on one
 * route, which the root would put in every app's initial bundle (docs/entry-points.md). Nothing in
 * the root or `shared` imports it back -- `check:layering` rule D.
 */
export { GogGanttComponent } from './gantt.component';
export {
  GogGanttBarDirective,
  GogGanttCellDirective,
  GogGanttColumnComponent,
  GogGanttTooltipDirective,
} from './gantt-slots';
export type { GogGanttBarContext, GogGanttCellContext } from './gantt-slots';
export type { GogGanttZoom } from './gantt-layout';
export type { GogGanttLinkType } from './gantt-links';
export type {
  GogGanttChange,
  GogGanttChangeKind,
  GogGanttPlace,
  GogGanttSaveResult,
} from './gantt-edit';
