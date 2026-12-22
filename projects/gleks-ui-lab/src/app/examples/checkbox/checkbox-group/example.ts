import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { GogCheckboxComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogCheckboxComponent, JsonPipe, ReactiveFormsModule],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CheckboxGroupExample {
  protected readonly tags = [
    { id: 'news', name: 'News' },
    { id: 'offers', name: 'Offers' },
    { id: 'events', name: 'Events' },
  ];
  protected readonly chosen = new FormControl<string[]>(['news'], { nonNullable: true });
}
