import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogCheckboxComponent, GogSelectComponent } from '@guildofgleks/ui';
import { GogColumn, GogColumnFilterDirective, GogTableComponent } from '@guildofgleks/ui/table';

interface Order {
  id: number;
  client: string;
  city: string;
  status: string;
  total: number;
}

const ORDERS: readonly Order[] = [
  { id: 1041, client: 'Atlas Ltd', city: 'Kyiv', status: 'Paid', total: 1240 },
  { id: 1042, client: 'Borealis', city: 'Lviv', status: 'New', total: 310 },
  { id: 1043, client: 'Cedar & Co', city: 'Odesa', status: 'Overdue', total: 980 },
  { id: 1044, client: 'Delta Print', city: 'Kyiv', status: 'Paid', total: 75 },
  { id: 1045, client: 'Ember', city: 'Dnipro', status: 'New', total: 2100 },
  { id: 1046, client: 'Fjord Travel', city: 'Lviv', status: 'Overdue', total: 460 },
];

@Component({
  selector: 'app-example',
  imports: [
    GogCheckboxComponent,
    GogColumn,
    GogColumnFilterDirective,
    GogSelectComponent,
    GogTableComponent,
    JsonPipe,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableColumnFiltersExample {
  protected readonly orders = ORDERS;
  protected readonly statuses = ['New', 'Paid', 'Overdue'];
  protected readonly shown = signal(true);
  protected readonly filters = signal<Record<string, unknown>>({});
}
