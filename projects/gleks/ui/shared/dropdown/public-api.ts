/*
 * `@guildofgleks/ui/shared/dropdown` -- internal: the base classes `gog-select`,
 * `gog-multiselect`, `gog-autocomplete` and `gog-tree-select` are built on.
 *
 * Split from `@guildofgleks/ui/shared` for the reason `shared/date` gives: an app shell imports
 * `shared` eagerly, so anything a lazy page used from it landed in the initial chunk
 * (docs/component-entry-points.md, iteration 2b). The overlay and positioning helpers stay in
 * `shared` -- the tooltip, menu and popover use them too.
 *
 * Internal; the public subset is `@guildofgleks/ui/dropdown`'s named list.
 */
export * from './dropdown-base';
export * from './dropdown-field-base';
export * from './filterable-dropdown-base';
export type { GogMultiselectSummary } from './fit-labels';
export * from './label-summary';
