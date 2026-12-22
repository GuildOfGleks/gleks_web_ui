import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogMaskDirective } from '@guildofgleks/ui';
import { FormControl, ReactiveFormsModule } from '@angular/forms';

@Component({
  selector: 'app-example',
  imports: [GogMaskDirective, ReactiveFormsModule],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskOverviewExample {
  protected readonly phone = new FormControl('380501234567', { nonNullable: true });
}
