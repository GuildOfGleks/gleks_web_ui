import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTimelineComponent, type GogIconName, type GogSeverity } from '@guildofgleks/ui';

interface TimelineEvent {
  readonly title: string;
  readonly variant?: GogSeverity;
  readonly icon?: GogIconName;
}

@Component({
  selector: 'app-example',
  imports: [GogTimelineComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimelineVariantsExample {
  protected readonly events: readonly TimelineEvent[] = [
    { title: 'Accent, the default' },
    { title: 'Success, a dot', variant: 'success' },
    { title: 'Success, an icon', variant: 'success', icon: 'check' },
    { title: 'Danger', variant: 'danger', icon: 'close' },
    { title: 'Warning', variant: 'warning', icon: 'warning' },
    { title: 'Info', variant: 'info', icon: 'info' },
  ];
}
