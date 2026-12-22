import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { GogNumberfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogNumberfieldComponent, ReactiveFormsModule],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldFormsExample {
  protected readonly deposit = new FormControl<number | null>(null, [
    Validators.required,
    Validators.min(100),
  ]);
}
