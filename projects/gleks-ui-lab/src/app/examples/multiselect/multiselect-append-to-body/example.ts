import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogMultiselectComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogMultiselectComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class MultiselectAppendToBodyExample {
  protected readonly countries = Array.from({ length: 20 }, (_, i) => ({
    id: `country-${i + 1}`,
    name: `Country ${i + 1}`,
  }));
}
