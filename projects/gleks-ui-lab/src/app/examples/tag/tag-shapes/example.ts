import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogTagIconDirective, GogIconComponent, GogTagComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogTagIconDirective, GogIconComponent, GogTagComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TagShapesExample {
  protected readonly shapes = ['rounded', 'pill'] as const;
}
