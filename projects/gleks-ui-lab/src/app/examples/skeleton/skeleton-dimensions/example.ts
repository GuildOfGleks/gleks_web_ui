import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogSkeletonComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogSkeletonComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SkeletonDimensionsExample {}
