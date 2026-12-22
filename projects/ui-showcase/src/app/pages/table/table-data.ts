import type { GogTagVariant } from '@guildofgleks/ui';

export interface DemoRow {
  readonly component: string;
  readonly status: string;
  readonly owner: string | null;
  readonly updated: string;
}

export interface ServerRow {
  readonly id: number;
  readonly name: string;
  readonly team: string;
  readonly score: number;
}

export const STATUS_VARIANTS: Readonly<Record<string, GogTagVariant>> = {
  Ready: 'success',
  'In review': 'warning',
  Planned: 'info',
};

const OWNERS = ['Design', 'Forms', 'Data', 'Navigation', 'Feedback'];
const STATUSES = ['Ready', 'In review', 'Planned'];

export const ROWS: readonly DemoRow[] = [
  { component: 'Button', status: 'Ready', owner: 'Design', updated: 'Today' },
  { component: 'Checkbox', status: 'Ready', owner: 'Forms', updated: 'Yesterday' },
  { component: 'Table', status: 'In review', owner: 'Data', updated: '2 days ago' },
  { component: 'Accordion', status: 'Planned', owner: null, updated: 'This week' },
  { component: 'Spinner', status: 'Ready', owner: 'Feedback', updated: 'This month' },
];

/** Long enough that a capped table has something to scroll. */
export const TALL_ROWS: DemoRow[] = Array.from({ length: 24 }, (_, i) => ({
  component: `Component ${i + 1} with a deliberately long name`,
  status: STATUSES[i % 3],
  owner: OWNERS[i % 5],
  updated: `${i + 1} days ago`,
}));

/**
 * 10 000 rows whose heights differ — every seventh wraps — so the window places measured rows
 * beside estimated ones, which is what a table's virtualization has to handle and a dropdown's
 * does not.
 */
export const MANY_ROWS: DemoRow[] = Array.from({ length: 10000 }, (_, i) => ({
  component:
    i % 7 === 0
      ? `Component ${i + 1} — with a long note attached that wraps across several lines in a narrow column`
      : `Component ${i + 1}`,
  status: STATUSES[i % 3],
  owner: OWNERS[i % 5],
  updated: `${(i % 30) + 1} days ago`,
}));

/**
 * Stands in for a backend: 137 rows that only ever leave this module one page at a time, sorted
 * and sliced here — `gog-table` in `lazy` mode must not re-order or re-slice what it is handed.
 */
export const SERVER_ROWS: ServerRow[] = Array.from({ length: 137 }, (_, i) => ({
  id: i + 1,
  name: `Record ${String(i + 1).padStart(3, '0')}`,
  team: ['Design', 'Forms', 'Data', 'Navigation'][i % 4],
  score: ((i * 37) % 100) + 1,
}));

export interface DemoDepartment {
  readonly id: number;
  readonly name: string;
  readonly head: string | null;
  readonly people: number;
  readonly children?: readonly DemoDepartment[];
}

/** Four at the top, so that three to a page leaves a second one. */
export const DEPARTMENTS: readonly DemoDepartment[] = [
  {
    id: 1,
    name: 'Sales',
    head: 'Ada Holt',
    people: 42,
    children: [
      {
        id: 11,
        name: 'Retail',
        head: 'Ben Ortiz',
        people: 28,
        children: [
          { id: 111, name: 'Northern shops', head: 'Cleo Marsh', people: 16 },
          { id: 112, name: 'Southern shops', head: null, people: 12 },
        ],
      },
      { id: 12, name: 'Export', head: 'Dina Falk', people: 14 },
    ],
  },
  { id: 2, name: 'Legal', head: 'Emil Novak', people: 4 },
  {
    id: 3,
    name: 'Engineering',
    head: 'Fay Lindqvist',
    people: 35,
    children: [
      { id: 31, name: 'Web', head: 'Gus Adeyemi', people: 21 },
      { id: 32, name: 'Platform', head: 'Hana Sato', people: 14 },
    ],
  },
  {
    id: 4,
    name: 'Support',
    head: 'Ivo Brandt',
    people: 18,
    children: [{ id: 41, name: 'Night shift', head: 'Jun Park', people: 6 }],
  },
];

export interface DemoFolder {
  readonly path: string;
  readonly name: string;
  readonly size: string;
  readonly file?: boolean;
}

export const FOLDERS: readonly DemoFolder[] = [
  { path: 'reports', name: 'Reports', size: '' },
  { path: 'archive', name: 'Archive', size: '' },
  { path: 'readme.md', name: 'readme.md', size: '2 KB', file: true },
];
