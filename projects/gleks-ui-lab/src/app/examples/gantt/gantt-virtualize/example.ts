import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogGanttComponent } from '@guildofgleks/ui/gantt';

const DAY = 86_400_000;
const dayOf = (time: number): string => new Date(time).toISOString().slice(0, 10);

@Component({
  selector: 'app-example',
  imports: [GogGanttComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class GanttVirtualizeExample {
  protected readonly tasks = Array.from({ length: 2000 }, (_, id) => {
    const first = Date.UTC(2026, 11, 1) + (Math.floor(id / 4) + (id % 10) * 3) * DAY;
    return id % 10 === 0
      ? { id, title: `Stage ${id / 10 + 1}` }
      : {
          id,
          parent: id - (id % 10),
          title: `Task ${id}`,
          start: dayOf(first),
          end: dayOf(first + 4 * DAY),
          progress: (id * 7) % 101,
        };
  });
}
