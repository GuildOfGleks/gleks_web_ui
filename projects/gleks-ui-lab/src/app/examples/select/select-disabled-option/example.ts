import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogSelectComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSelectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SelectDisabledOptionExample {
  /** `disabled` is the default optionDisabled path, so no binding is needed. */
  protected readonly plans = [
    { id: 'free', name: 'Free' },
    { id: 'pro', name: 'Pro' },
    { id: 'enterprise', name: 'Enterprise (contact sales)', disabled: true },
  ];
  protected readonly plan = signal<string | null>('free');
}
