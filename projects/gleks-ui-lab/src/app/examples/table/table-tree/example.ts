import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent } from '@guildofgleks/ui';
import { GogColumn, GogTableComponent } from '@guildofgleks/ui/table';

interface Department {
  id: string;
  name: string;
  head: string;
  people: number;
  children?: Department[];
}

const DEPARTMENTS: readonly Department[] = [
  {
    id: 'eng',
    name: 'Engineering',
    head: 'Ann Archer',
    people: 34,
    children: [
      { id: 'web', name: 'Web', head: 'Ben Baker', people: 12 },
      {
        id: 'back',
        name: 'Backend',
        head: 'Cid Carver',
        people: 22,
        children: [
          { id: 'pay', name: 'Payments', head: 'Dan Dyer', people: 9 },
          { id: 'search', name: 'Search', head: 'Eve Fletcher', people: 13 },
        ],
      },
    ],
  },
  {
    id: 'sales',
    name: 'Sales',
    head: 'Fay Gardener',
    people: 17,
    children: [
      { id: 'north', name: 'North', head: 'Gus Hunter', people: 8 },
      { id: 'south', name: 'South', head: 'Hal Mason', people: 9 },
    ],
  },
  { id: 'support', name: 'Support', head: 'Ida North', people: 6 },
];

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogColumn, GogTableComponent, JsonPipe],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableTreeExample {
  protected readonly departments = DEPARTMENTS;
  protected readonly open = signal<readonly string[]>(['eng']);
  protected readonly selected = signal<Department[]>([]);
}
