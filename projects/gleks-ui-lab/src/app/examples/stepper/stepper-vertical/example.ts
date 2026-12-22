import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogStepperComponent, type GogStep } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogStepperComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StepperVerticalExample {
  protected readonly steps: readonly GogStep[] = [
    { label: 'Account', description: 'Done', state: 'complete' },
    { label: 'Card', description: 'Declined', state: 'error' },
    { label: 'Address', description: 'Current' },
    { label: 'Newsletter', optional: true },
    { label: 'Gift wrap', disabled: true },
    { label: 'Review' },
  ];
}
