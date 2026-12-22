import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GOG_CONFIG, type GogGlobalConfig, type GogSize } from '@guildofgleks/ui/shared';

import { GogTableDirective } from './table.directive';

@Component({
  imports: [GogTableDirective],
  template: `
    <table gogTable class="mine" [size]="size()" [striped]="striped()">
      <tbody>
        <tr>
          <th scope="row">Blocked</th>
          <td>No</td>
        </tr>
      </tbody>
    </table>
    <table id="bare" gogTable striped showColumnBorders></table>
    <table id="plain"></table>
  `,
})
class Host {
  readonly size = signal<GogSize | undefined>(undefined);
  readonly striped = signal(false);
}

describe('table[gogTable]', () => {
  let fixture: ComponentFixture<Host>;
  const create = async (config: GogGlobalConfig = {}) => {
    TestBed.configureTestingModule({ providers: [{ provide: GOG_CONFIG, useValue: config }] });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  };
  const classes = (selector: string) =>
    (fixture.nativeElement as HTMLElement).querySelector(selector)!.classList;

  it('adds its classes beside the consumer’s and leaves other tables alone', async () => {
    await create();
    expect([...classes('.mine')].sort()).toEqual([
      'gog-native-table',
      'gog-native-table--lg',
      'mine',
    ]);
    expect(classes('#plain').length).toBe(0);
  });

  it('follows its inputs, and takes the boolean ones as bare attributes', async () => {
    await create();
    fixture.componentInstance.size.set('sm');
    fixture.componentInstance.striped.set(true);
    await fixture.whenStable();

    expect(classes('.mine')).toContain('gog-native-table--sm');
    expect(classes('.mine')).not.toContain('gog-native-table--lg');
    expect(classes('.mine')).toContain('gog-native-table--striped');
    expect(classes('#bare')).toContain('gog-native-table--striped');
    expect(classes('#bare')).toContain('gog-native-table--col-borders');
  });

  it('takes the size from GOG_CONFIG.table, and the instance wins', async () => {
    await create({ table: { size: 'md' }, control: { size: 'xsm' } });
    expect(classes('.mine')).toContain('gog-native-table--md');
    fixture.componentInstance.size.set('slg');
    await fixture.whenStable();
    expect(classes('.mine')).toContain('gog-native-table--slg');
  });
});
