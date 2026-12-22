import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogStepperComponent, type GogStep, type GogSize } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogStepperComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepperSizesExample {
  protected readonly sizes: readonly GogSize[] = ['xsm', 'sm', 'md', 'lg', 'slg'];
  protected readonly steps: readonly GogStep[] = [
    { label: 'Account', state: 'complete' },
    { label: 'Address' },
    { label: 'Review' },
  ];
}
