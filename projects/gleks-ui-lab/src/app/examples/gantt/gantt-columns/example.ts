import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTagComponent, type GogSeverity } from '@guildofgleks/ui';
import {
  GogGanttCellDirective,
  GogGanttColumnComponent,
  GogGanttComponent,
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
  imports: [GogGanttCellDirective, GogGanttColumnComponent, GogGanttComponent, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GanttColumnsExample {
  protected readonly tasks = TASKS;
  protected readonly variantOf = (task: Task): GogSeverity =>
    task.status === 'Done' ? 'success' : task.status === 'Late' ? 'danger' : 'accent';
}
