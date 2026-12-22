import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonComponent, type GogPaginateEvent, GogPaginatorComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonComponent, GogPaginatorComponent, JsonPipe],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginatorPaginateExample {
  protected readonly page = signal(1);
  protected readonly last = signal<GogPaginateEvent | null>(null);
}
