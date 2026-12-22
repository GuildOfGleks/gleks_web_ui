import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSkeletonAnimation, GogSkeletonShape, GogSkeletonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSkeletonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonAnimationsExample {
  protected readonly animations: GogSkeletonAnimation[] = ['pulse', 'wave', 'none'];
  protected readonly shapes: GogSkeletonShape[] = ['text', 'circle', 'rect'];
}
