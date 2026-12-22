import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogTreeSelectComponent } from '@guildofgleks/ui';

interface Department {
  id: number;
  name: string;
  people: number;
  disabled?: boolean;
  children?: Department[];
}

@Component({
  selector: 'app-example',
  imports: [GogTreeSelectComponent, JsonPipe],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TreeSelectOverviewExample {
  protected readonly departments: readonly Department[] = [
    {
      id: 1,
      name: 'Engineering',
      people: 42,
      children: [
        { id: 11, name: 'Frontend', people: 14 },
        {
          id: 12,
          name: 'Backend',
          people: 20,
          children: [
            { id: 121, name: 'Payments', people: 8 },
            { id: 122, name: 'Search', people: 12 },
          ],
        },
        { id: 13, name: 'Mobile (closed)', people: 0, disabled: true },
      ],
    },
    {
      id: 2,
      name: 'Sales',
      people: 17,
      children: [
        { id: 21, name: 'North', people: 9 },
        { id: 22, name: 'South', people: 8 },
      ],
    },
    { id: 3, name: 'Support', people: 6 },
  ];
  protected readonly department = signal<number | null>(122);
}
