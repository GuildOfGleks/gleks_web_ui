import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import {
  GogButtonComponent,
  GogPanelFooterDirective,
  GogPanelHeaderDirective,
  GogPanelComponent,
} from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [
    GogButtonComponent,
    GogPanelFooterDirective,
    GogPanelHeaderDirective,
    GogPanelComponent,
  ],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PanelLoadingExample {
  protected readonly loading = signal(true);

  protected toggle(): void {
    this.loading.update((value) => !value);
  }
}
