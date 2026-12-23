import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTimelineComponent, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg'];
  protected readonly events = [
    { title: 'Order placed', date: '2026-12-21T08:12:00Z', description: 'Three items' },
    { title: 'Sent', date: '2026-12-23T07:30:00Z' },
  ];
}
