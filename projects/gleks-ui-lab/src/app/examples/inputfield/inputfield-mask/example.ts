import { ChangeDetectionStrategy, Component } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogInputfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [JsonPipe, ReactiveFormsModule, GogInputfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputfieldMaskExample {
  protected readonly phone = new FormControl('38050', {
    nonNullable: true,
    validators: Validators.required,
  });
}
