import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogIconComponent,
  GogTagComponent,
  type GogSeverity,
  type GogSize,
  type GogTagVariant,
} from '@guildofgleks/ui';
import {
  GogGanttBarDirective,
  GogGanttCellDirective,
  GogGanttColumnComponent,
  GogGanttComponent,
  GogGanttTooltipDirective,
  type GogGanttChange,
  type GogGanttLinkType,
  type GogGanttPlace,
  type GogGanttZoom,
} from '@guildofgleks/ui/gantt';

import { DocPage } from '../../doc/doc-page';
import { DocSection } from '../../doc/doc-section';

/** The app's own field names, read through the accessors. */
interface Work {
  readonly id: number;
  readonly parentId?: number;
  readonly name: string;
  readonly from?: string;
  readonly to?: string;
  readonly done?: number;
  readonly lead?: string;
  readonly status: 'Done' | 'In progress' | 'Late' | 'Planned';
  readonly milestone?: boolean;
  readonly fixed?: boolean;
}

interface Relation {
  readonly before: number;
  readonly after: number;
  readonly kind?: GogGanttLinkType;
}

const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

const VARIANTS: Readonly<Record<Work['status'], GogSeverity>> = {
  Done: 'success',
  'In progress': 'accent',
  Late: 'danger',
  Planned: 'warning',
};

@Component({
  selector: 'app-gantt-page',
  imports: [
    DocPage,
    DocSection,
    GogGanttBarDirective,
    GogGanttCellDirective,
    GogGanttColumnComponent,
    GogGanttComponent,
    GogGanttTooltipDirective,
    GogIconComponent,
    GogTagComponent,
  ],
  templateUrl: './gantt-page.html',
  styleUrl: './gantt-page.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GanttPage {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly zoom = signal<GogGanttZoom>('week');
  protected readonly loading = signal(true);
  protected readonly pressed = signal('');
  protected readonly pressedLink = signal('');

  protected readonly plan: readonly Work[] = [
    { id: 1, name: 'Discovery', status: 'Done', lead: 'Mila Horvat' },
    {
      id: 2,
      parentId: 1,
      name: 'Interviews with the warehouse',
      from: '2026-12-01',
      to: '2026-12-09',
      done: 100,
      lead: 'Mila Horvat',
      status: 'Done',
    },
    {
      id: 3,
      parentId: 1,
      name: 'Survey of the old system',
      from: '2026-12-07',
      to: '2026-12-15',
      done: 100,
      lead: 'Jonas Weber',
      status: 'Done',
    },
    { id: 4, name: 'Design', status: 'In progress', lead: 'Ana Costa' },
    {
      id: 5,
      parentId: 4,
      name: 'Screens',
      from: '2026-12-14',
      to: '2026-12-29',
      done: 60,
      lead: 'Ana Costa',
      status: 'In progress',
    },
    {
      id: 6,
      parentId: 4,
      name: 'Data model, with everything the import of the old records needs',
      from: '2026-12-16',
      to: '2026-12-21',
      done: 80,
      lead: 'Jonas Weber',
      status: 'Late',
    },
    {
      id: 7,
      parentId: 4,
      name: 'Design approved',
      from: '2026-12-30',
      status: 'Planned',
      milestone: true,
      fixed: true,
    },
    { id: 8, name: 'Build', status: 'Planned', lead: 'Omar Said' },
    { id: 9, parentId: 8, name: 'Import', status: 'Planned', lead: 'Omar Said' },
    {
      id: 10,
      parentId: 9,
      name: 'Customers',
      from: '2027-01-04',
      to: '2027-01-15',
      done: 0,
      lead: 'Omar Said',
      status: 'Planned',
    },
    {
      id: 11,
      parentId: 9,
      name: 'Orders',
      from: '2027-01-11',
      to: '2027-01-29',
      done: 0,
      lead: 'Omar Said',
      status: 'Planned',
    },
    {
      id: 12,
      parentId: 8,
      name: 'Screens',
      from: '2027-01-11',
      to: '2027-02-19',
      lead: 'Ana Costa',
      status: 'Planned',
    },
    { id: 13, name: 'Training', status: 'Planned', lead: 'Mila Horvat' },
  ];
  protected readonly links: readonly Relation[] = [
    { before: 2, after: 3, kind: 'SS' },
    { before: 3, after: 5 },
    { before: 3, after: 6 },
    { before: 6, after: 5, kind: 'FF' },
    { before: 5, after: 7 },
    { before: 7, after: 10 },
    { before: 7, after: 12 },
    { before: 10, after: 11, kind: 'SS' },
  ];
  protected readonly answer = signal('');
  protected readonly editable = signal(this.plan);
  protected readonly editableLinks = signal(this.links);
  protected readonly startsOnWorkday = ({ start }: GogGanttPlace<Work>): boolean =>
    start.getUTCDay() % 6 !== 0;

  /** Stands in for the server: slow, and with a mind of its own. */
  protected readonly save = async (change: GogGanttChange<Work, Relation>): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    switch (change.change) {
      case 'move':
      case 'resize': {
        const [from, to] = [dayOf(change.start), dayOf(change.end)];
        if (to > '2027-02-28') throw new Error('The budget ends in February');
        this.patch(change.task, { from, to });
        break;
      }
      case 'progress':
        this.patch(change.task, { done: change.progress });
        break;
      case 'link': {
        const link = { before: change.from.id, after: change.to.id, kind: change.type };
        this.editableLinks.update((links) => [...links, link]);
        break;
      }
      case 'unlink':
        this.editableLinks.update((links) => links.filter((link) => link !== change.link));
    }
    this.answer.set(`${change.change}: done`);
  };

  private patch(work: Work, values: Partial<Work>): void {
    this.editable.update((plan) =>
      plan.map((other) => (other.id === work.id ? { ...other, ...values } : other)),
    );
  }

  protected readonly variantOf = (work: Work): GogSeverity => VARIANTS[work.status];

  /** A tag has no accent. */
  protected readonly tagOf = (work: Work): GogTagVariant => {
    const variant = VARIANTS[work.status];
    return variant === 'accent' ? 'info' : variant;
  };

  /** Colours an administrator chose, and not the theme. */
  protected readonly coloured = [
    {
      id: 1,
      title: 'Pale',
      start: '2026-12-21',
      end: '2027-01-08',
      progress: 40,
      color: '#fef9c3',
    },
    {
      id: 2,
      title: 'Dark',
      start: '2026-12-28',
      end: '2027-01-15',
      progress: 40,
      color: '#0f172a',
    },
    {
      id: 3,
      title: 'Bright',
      start: '2027-01-04',
      end: '2027-01-22',
      progress: 40,
      color: '#d946ef',
    },
  ];

  protected readonly many = Array.from({ length: 2000 }, (_, id) => {
    const start = Date.UTC(2026, 11, 1) + Math.floor(id / 4) * 86_400_000;
    return id % 10 === 0
      ? { id, title: `Stage ${id / 10 + 1}` }
      : {
          id,
          parent: id - (id % 10),
          title: `Task ${id}`,
          start: dayOf(new Date(start + (id % 10) * 3 * 86_400_000)),
          end: dayOf(new Date(start + ((id % 10) * 3 + 4) * 86_400_000)),
          progress: (id * 7) % 101,
        };
  });
  protected readonly manyLinks = this.many
    .filter(({ id }) => id % 10 > 0 && id % 10 < 9)
    .map(({ id }) => ({ from: id, to: id + 1 }));

  protected readonly single = this.plan.slice(1, 3);
}
