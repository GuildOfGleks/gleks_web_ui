import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTextareaComponent, provideGogConfig } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTextareaComponent],
  // Usually in app.config.ts; here on the component, so it reaches only its own fields.
  providers: [
    provideGogConfig({
      control: { size: 'lg', clearable: true },
      floatLabel: { variant: 'over' },
      textarea: { resize: 'none' },
    }),
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TextareaConfigExample {}
