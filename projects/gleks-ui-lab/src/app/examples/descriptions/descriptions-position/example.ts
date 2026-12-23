import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogDescriptionComponent, GogDescriptionsComponent } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogDescriptionComponent, GogDescriptionsComponent],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class DescriptionsPositionExample {
  protected readonly person = {
    name: 'Mila Horvat',
    department: 'Finance and administration',
    position: 'Lead accountant',
    hired: '14 March 2019',
    email: 'm.horvat@gleks.example',
    phone: null,
    address: '12 Harbour Street, third floor, Rijeka 51000, Croatia',
  };
}
