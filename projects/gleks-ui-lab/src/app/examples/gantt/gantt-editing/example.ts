import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogGanttComponent,
  type GogGanttChange,
  type GogGanttLinkType,
  type GogGanttPlace,
} from '@guildofgleks/ui/gantt';

interface Task {
  readonly id: number;
  readonly parent?: number;
  readonly title: string;
  readonly start?: string;
  readonly end?: string;
  readonly progress?: number;
  readonly milestone?: boolean;
  readonly lead?: string;
  readonly status?: 'Done' | 'In progress' | 'Late' | 'Planned';
}

interface Link {
  readonly from: number;
  readonly to: number;
  readonly type?: GogGanttLinkType;
}

const dayOf = (date: Date): string => date.toISOString().slice(0, 10);

const TASKS: readonly Task[] = [
  { id: 1, title: 'Discovery', status: 'Done', lead: 'Mila Horvat' },
  {
    id: 2,
    parent: 1,
    title: 'Interviews',
    start: '2026-12-01',
    end: '2026-12-09',
    progress: 100,
    status: 'Done',
    lead: 'Mila Horvat',
  },
  {
    id: 3,
    parent: 1,
    title: 'Survey of the old system',
    start: '2026-12-07',
    end: '2026-12-15',
    progress: 100,
    status: 'Done',
    lead: 'Jonas Weber',
  },
  { id: 4, title: 'Design', status: 'In progress', lead: 'Ana Costa' },
  {
    id: 5,
    parent: 4,
    title: 'Screens',
    start: '2026-12-14',
    end: '2026-12-29',
    progress: 60,
    status: 'In progress',
    lead: 'Ana Costa',
  },
  {
    id: 6,
    parent: 4,
    title: 'Data model',
    start: '2026-12-16',
    end: '2026-12-21',
    progress: 80,
    status: 'Late',
    lead: 'Jonas Weber',
  },
  { id: 7, parent: 4, title: 'Design approved', start: '2026-12-30', milestone: true },
  {
    id: 8,
    title: 'Import',
    start: '2027-01-04',
    end: '2027-01-22',
    progress: 0,
    status: 'Planned',
    lead: 'Omar Said',
  },
  { id: 9, title: 'Training', status: 'Planned', lead: 'Mila Horvat' },
];

@Component({
  selector: 'app-example',
  imports: [GogGanttComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GanttEditingExample {
  protected readonly tasks = signal(TASKS);
  protected readonly links = signal<readonly Link[]>([
    { from: 3, to: 5 },
    { from: 5, to: 7 },
  ]);
  protected readonly answer = signal('none yet');
  protected readonly startsOnWorkday = ({ start }: GogGanttPlace<Task>): boolean =>
    start.getUTCDay() % 6 !== 0;

  /** Stands in for the server, which takes a second and refuses what ends after January. */
  protected readonly save = async (change: GogGanttChange<Task, Link>): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 1000));
    switch (change.change) {
      case 'move':
      case 'resize': {
        const [start, end] = [dayOf(change.start), dayOf(change.end)];
        if (end > '2027-01-31') throw new Error('The budget ends in January');
        this.patch(change.task, { start, end });
        break;
      }
      case 'progress':
        this.patch(change.task, { progress: change.progress });
        break;
      case 'link': {
        const link = { from: change.from.id, to: change.to.id, type: change.type };
        this.links.update((links) => [...links, link]);
        break;
      }
      case 'unlink':
        this.links.update((links) => links.filter((link) => link !== change.link));
    }
    this.answer.set(`${change.change}: saved`);
  };

  private patch(task: Task, values: Partial<Task>): void {
    this.tasks.update((tasks) =>
      tasks.map((other) => (other.id === task.id ? { ...other, ...values } : other)),
    );
  }
}
