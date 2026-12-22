import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogChipComponent, provideGogConfig } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogChipComponent],
  // Usually in app.config.ts; here on the component, so it reaches only its own chips.
  providers: [provideGogConfig({ ripple: { enabled: true } })],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChipConfigExample {}
