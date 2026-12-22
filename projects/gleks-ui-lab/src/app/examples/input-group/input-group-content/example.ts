import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogAutocompleteComponent,
  GogButtonComponent,
  GogButtonDirective,
  GogIconComponent,
  GogInputGroupComponent,
  GogInputGroupTextDirective,
  GogInputfieldComponent,
  GogMultiselectComponent,
  GogNumberfieldComponent,
} from '@guildofgleks/ui';
import { GogDatepickerComponent } from '@guildofgleks/ui/datepicker';

@Component({
  selector: 'app-example',
  imports: [
    GogAutocompleteComponent,
    GogButtonComponent,
    GogButtonDirective,
    GogDatepickerComponent,
    GogIconComponent,
    GogInputGroupComponent,
    GogInputGroupTextDirective,
    GogInputfieldComponent,
    GogMultiselectComponent,
    GogNumberfieldComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class InputGroupContentExample {
  protected readonly codes = ['+380', '+49', '+1'];
}
