import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogAccordionComponent,
  GogAccordionPanelComponent,
  GogButtonComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogAccordionComponent, GogAccordionPanelComponent, GogButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AccordionStepsExample {
  protected readonly step = signal<string | number | null>('contact');
}
