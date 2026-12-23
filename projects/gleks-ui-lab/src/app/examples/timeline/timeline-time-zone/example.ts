import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTimelineComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineTimeZoneExample {
  protected readonly events = [
    { title: 'Backup started', date: '2026-12-22T14:30:00Z' },
    { title: 'Backup finished', date: '2026-12-22T23:30:00Z' },
  ];
}
