import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { GogScrollComponent } from '@guildofgleks/ui';
import { SinceBadgeComponent } from '../since-badge/since-badge';

/**
 * One row of an API table. `type` is the input's type, an output's payload or a slot's context;
 * `default` is shown only for inputs.
 */
export interface ApiRow {
  readonly name: string;
  readonly type?: string;
  readonly default?: string;
  readonly description: string;
  readonly since?: string;
}

/** Which table: it picks the column set, so every page's tables read the same way. */
export type ApiTableKind =
  'inputs' | 'outputs' | 'slots' | 'methods' | 'directives' | 'deprecations' | 'tokens';

interface Column {
  readonly label: string;
  readonly field: 'name' | 'type' | 'default' | 'description';
}

const COLUMNS: Record<ApiTableKind, readonly Column[]> = {
  inputs: [
    { label: 'Name', field: 'name' },
    { label: 'Type', field: 'type' },
    { label: 'Default', field: 'default' },
    { label: 'Description', field: 'description' },
  ],
  outputs: [
    { label: 'Name', field: 'name' },
    { label: 'Payload', field: 'type' },
    { label: 'Description', field: 'description' },
  ],
  slots: [
    { label: 'Directive', field: 'name' },
    { label: 'Context', field: 'type' },
    { label: 'Description', field: 'description' },
  ],
  directives: [
    { label: 'Selector', field: 'name' },
    { label: 'Goes on', field: 'type' },
    { label: 'Description', field: 'description' },
  ],
  // A row built from a `GOG_DEPRECATIONS` entry: `type` is when it was deprecated, `default` the
  // version that removes it, `description` what to use instead.
  deprecations: [
    { label: 'Name', field: 'name' },
    { label: 'Instead', field: 'description' },
    { label: 'Deprecated', field: 'type' },
    { label: 'Removed in', field: 'default' },
  ],
  methods: [
    { label: 'Signature', field: 'name' },
    { label: 'Description', field: 'description' },
  ],
  tokens: [
    { label: 'Token', field: 'name' },
    { label: 'Description', field: 'description' },
  ],
};

/**
 * The API reference table every component page uses (`docs/lab-component-pages.md`, D8), so
 * column order, `since` chips and wrapping are the same everywhere and a fix lands once.
 */
@Component({
  selector: 'app-api-table',
  imports: [GogScrollComponent, SinceBadgeComponent],
  templateUrl: './api-table.html',
  styleUrl: './api-table.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ApiTableComponent {
  readonly rows = input.required<readonly ApiRow[]>();
  readonly kind = input<ApiTableKind>('inputs');

  protected readonly columns = computed(() => COLUMNS[this.kind()]);
  /** Names the table's scroller, which is a region of its own on a narrow screen. */
  protected readonly scrollLabel = computed(() => `API table: ${this.kind()}`);
}
