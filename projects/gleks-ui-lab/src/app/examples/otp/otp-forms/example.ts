import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogOtpComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogOtpComponent, ReactiveFormsModule],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OtpFormsExample {
  protected readonly code = new FormControl('', Validators.required);
}
