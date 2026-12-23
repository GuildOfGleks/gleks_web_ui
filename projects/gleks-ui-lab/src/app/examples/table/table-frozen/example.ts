import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogColumn, GogTableComponent } from '@guildofgleks/ui/table';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

@Component({
  selector: 'app-example',
  imports: [GogColumn, GogTableComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TableFrozenExample {
  protected readonly months = MONTHS;
  protected readonly clients = ['Atlas Ltd', 'Borealis', 'Cedar & Co', 'Delta Print', 'Ember'].map(
    (client, row) => {
      const orders = MONTHS.map((_, month) => 12 + ((row * 17 + month * 11) % 40));
      return {
        id: row,
        client,
        ...Object.fromEntries(MONTHS.map((month, i) => [month, orders[i]])),
        total: orders.reduce((sum, count) => sum + count, 0),
      };
    },
  );
}
