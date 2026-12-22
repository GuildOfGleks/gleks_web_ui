import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogButtonDirective, GogMaskDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [JsonPipe, ReactiveFormsModule, GogButtonDirective, GogMaskDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MaskFormsExample {
  protected readonly raw = new FormControl('38050', {
    nonNullable: true,
    validators: Validators.required,
  });
  protected readonly formatted = new FormControl('+38 (050', {
    nonNullable: true,
    validators: Validators.required,
  });

  protected fill(): void {
    this.raw.setValue('380501234567');
    this.formatted.setValue('+38 (050) 123-45-67');
  }
}
