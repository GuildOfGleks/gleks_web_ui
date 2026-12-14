import { TestBed } from '@angular/core/testing';

import { GOG_CONFIG, type GogGlobalConfig, type GogSize } from '@guildofgleks/ui/shared';

import { GogPaginatorComponent } from './paginator.component';

async function render(config: GogGlobalConfig, size?: GogSize): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    imports: [GogPaginatorComponent],
    providers: [{ provide: GOG_CONFIG, useValue: config }],
  });
  const fixture = TestBed.createComponent(GogPaginatorComponent);
  fixture.componentRef.setInput('totalPages', 3);
  if (size) fixture.componentRef.setInput('size', size);
  await fixture.whenStable();
  return fixture.nativeElement as HTMLElement;
}

describe('gog-paginator — GOG_CONFIG.paginator.size', () => {
  it("defaults to 'sm'", async () => {
    expect((await render({})).querySelector('.gog-btn--sm')).not.toBeNull();
  });

  it('takes the size from the config', async () => {
    const el = await render({ paginator: { size: 'lg' } });
    expect(el.querySelector('.gog-btn--lg')).not.toBeNull();
    expect(el.querySelector('.gog-btn--sm')).toBeNull();
  });

  it('lets the instance win over the config', async () => {
    const el = await render({ paginator: { size: 'lg' } }, 'md');
    expect(el.querySelector('.gog-btn--md')).not.toBeNull();
    expect(el.querySelector('.gog-btn--lg')).toBeNull();
  });

  it('is not reached by control.size', async () => {
    const el = await render({ control: { size: 'lg' } });
    expect(el.querySelector('.gog-btn--lg')).toBeNull();
  });
});
