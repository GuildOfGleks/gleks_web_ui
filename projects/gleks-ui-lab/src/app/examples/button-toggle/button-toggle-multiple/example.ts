import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogButtonToggleGroupComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogButtonToggleGroupComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ButtonToggleMultipleExample {
  protected readonly formats = [
    { id: 'bold', name: 'Bold' },
    { id: 'italic', name: 'Italic' },
    { id: 'underline', name: 'Underline' },
  ];
  protected readonly active = signal<string[]>(['bold']);
}
