import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonToggleGroupComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonToggleGroupComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonToggleOverviewExample {
  protected readonly views = [
    { id: 'list', name: 'List' },
    { id: 'grid', name: 'Grid' },
    { id: 'calendar', name: 'Calendar' },
    { id: 'timeline', name: 'Timeline', disabled: true },
  ];
  protected readonly view = signal<string | null>('list');
}
