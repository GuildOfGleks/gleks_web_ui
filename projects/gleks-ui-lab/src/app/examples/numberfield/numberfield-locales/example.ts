import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogNumberfieldComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogNumberfieldComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class NumberfieldLocalesExample {
  protected readonly locales = ['en-US', 'uk-UA', 'de-DE', 'fr-CH', 'en-IN', 'ar-EG'];
}
