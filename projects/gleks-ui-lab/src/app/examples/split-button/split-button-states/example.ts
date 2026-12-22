import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMenuComponent, GogMenuItemDirective, GogSplitButtonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SplitButtonStatesExample {
  protected readonly saving = signal(false);

  protected save(): void {
    this.saving.set(true);
    setTimeout(() => this.saving.set(false), 1200);
  }
}
