import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDescriptionComponent, GogDescriptionsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDescriptionComponent, GogDescriptionsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsEmptyExample {}
