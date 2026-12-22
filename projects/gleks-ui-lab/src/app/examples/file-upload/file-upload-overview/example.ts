import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogFileUploadComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogFileUploadComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FileUploadOverviewExample {}
