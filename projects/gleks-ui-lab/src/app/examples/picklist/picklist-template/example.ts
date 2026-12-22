import { ChangeDetectionStrategy, Component } from '@angular/core';
import { GogPicklistComponent, GogPicklistOptionDirective } from '@guildofgleks/ui';

@Component({
  selector: 'app-example',
  imports: [GogPicklistComponent, GogPicklistOptionDirective],
  templateUrl: './example.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PicklistTemplateExample {
  protected readonly users = [
    { id: 1, name: 'Ann Archer', email: 'ann@example.com' },
    { id: 2, name: 'Ben Baker', email: 'ben@example.com' },
    { id: 3, name: 'Cid Carver', email: 'cid@example.com' },
    { id: 4, name: 'Dan Dyer', email: 'dan@example.com', disabled: true },
    { id: 5, name: 'Eve Fletcher', email: 'eve@example.com' },
    { id: 6, name: 'Fay Gardener', email: 'fay@example.com' },
    { id: 7, name: 'Gus Hunter', email: 'gus@example.com' },
    { id: 8, name: 'Hal Mason', email: 'hal@example.com' },
  ];
}
