import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDividerComponent, GogDividerVariant } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDividerComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DividerVariantsExample {
  protected readonly variants: GogDividerVariant[] = ['solid', 'dashed', 'dotted'];
}
