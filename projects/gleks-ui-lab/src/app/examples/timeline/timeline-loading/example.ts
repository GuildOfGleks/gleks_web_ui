import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogTimelineComponent, GogToggleComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent, GogToggleComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineLoadingExample {
  protected readonly loading = signal(true);
  protected readonly events = [
    { title: 'Order placed', date: '2026-12-21T08:12:00Z' },
    { title: 'Payment received', date: '2026-12-21T08:13:00Z' },
    { title: 'Sent', date: '2026-12-23T07:30:00Z' },
  ];
}
