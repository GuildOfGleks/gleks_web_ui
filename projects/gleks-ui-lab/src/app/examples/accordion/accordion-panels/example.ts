import { ChangeDetectionStrategy, Component } from '@angular/core';
import {
  GogAccordionComponent,
  GogAccordionContentDirective,
  GogAccordionHeaderDirective,
  GogAccordionPanelComponent,
  GogCheckboxComponent,
  GogInputfieldComponent,
  GogTagComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogAccordionComponent,
    GogAccordionContentDirective,
    GogAccordionHeaderDirective,
    GogAccordionPanelComponent,
    GogCheckboxComponent,
    GogInputfieldComponent,
    GogTagComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionPanelsExample {}
