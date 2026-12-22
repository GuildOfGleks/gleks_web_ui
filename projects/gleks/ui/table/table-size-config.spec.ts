import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GOG_CONFIG, type GogGlobalConfig, type GogSize } from '@guildofgleks/ui/shared';

import { GogColumn } from './column';
import { GogTableComponent } from './table.component';

@Component({
  imports: [GogTableComponent, GogColumn],
  template: `
    <gog-table [value]="rows" [pageSize]="2" [size]="size()" ariaLabel="Rows">
      <gog-column field="name" header="Name" />
    </gog-table>
  `,
})
class TableHostComponent {
  readonly size = input<GogSize | undefined>(undefined);
  readonly rows = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];
}

async function render(config: GogGlobalConfig, size?: GogSize): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    imports: [TableHostComponent],
    providers: [{ provide: GOG_CONFIG, useValue: config }],
  });
  const fixture = TestBed.createComponent(TableHostComponent);
  if (size) fixture.componentRef.setInput('size', size);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('gog-table — GOG_CONFIG.table.size and paginator.size', () => {
  it("defaults to 'lg' rows and an 'sm' paginator", async () => {
    const el = await render({});
    expect(el.querySelector('[class*="gog-table--"]:not(.gog-table--in-frame)')).toBeNull();
    expect(el.querySelector('gog-paginator .gog-btn--sm')).not.toBeNull();
  });

  it('takes the row density from the config', async () => {
    const el = await render({ table: { size: 'sm' } });
    expect(el.querySelector('.gog-table--sm')).not.toBeNull();
  });

  it('lets the instance win over the config', async () => {
    const el = await render({ table: { size: 'sm' } }, 'md');
    expect(el.querySelector('.gog-table--md')).not.toBeNull();
    expect(el.querySelector('.gog-table--sm')).toBeNull();
  });

  it('sizes its own pagination from paginator.size, not table.size', async () => {
    const el = await render({ table: { size: 'sm' }, paginator: { size: 'md' } });
    expect(el.querySelector('gog-paginator .gog-btn--md')).not.toBeNull();
    expect(el.querySelector('gog-paginator .gog-btn--sm')).toBeNull();
  });

  it('is not reached by control.size', async () => {
    const el = await render({ control: { size: 'sm' } });
    expect(el.querySelector('.gog-table--sm')).toBeNull();
  });
});
