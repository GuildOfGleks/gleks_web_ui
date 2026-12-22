import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogRadioGroupComponent, GogRadioOption, GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogRadioGroupComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RadioGroupSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly plans: readonly GogRadioOption[] = [
    { id: 'free', label: 'Free' },
    { id: 'pro', label: 'Pro' },
    { id: 'enterprise', label: 'Enterprise', disabled: true },
  ];
}
