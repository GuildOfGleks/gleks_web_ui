import { Component, input } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { GOG_CONFIG, type GogGlobalConfig, type GogSize } from '@guildofgleks/ui/shared';

import { GogAccordionComponent } from './accordion.component';

@Component({
  imports: [GogAccordionComponent],
  template: `<gog-accordion [items]="items" [size]="size()" />`,
})
class AccordionHostComponent {
  readonly size = input<GogSize | undefined>(undefined);
  readonly items = [{ id: 1, title: 'First' }];
}

async function render(config: GogGlobalConfig, size?: GogSize): Promise<HTMLElement> {
  TestBed.configureTestingModule({
    imports: [AccordionHostComponent],
    providers: [{ provide: GOG_CONFIG, useValue: config }],
  });
  const fixture = TestBed.createComponent(AccordionHostComponent);
  if (size) fixture.componentRef.setInput('size', size);
  await fixture.whenStable();
  return fixture.nativeElement.querySelector('.gog-accordion') as HTMLElement;
}

describe('gog-accordion — GOG_CONFIG.accordion.size', () => {
  it("defaults to 'lg', which has no modifier class", async () => {
    const el = await render({});
    expect([...el.classList].some((c) => c.startsWith('gog-accordion--'))).toBe(false);
  });

  it('takes the size from the config', async () => {
    expect((await render({ accordion: { size: 'sm' } })).classList).toContain('gog-accordion--sm');
  });

  it('lets the instance win over the config', async () => {
    const el = await render({ accordion: { size: 'sm' } }, 'md');
    expect(el.classList).toContain('gog-accordion--md');
    expect(el.classList).not.toContain('gog-accordion--sm');
  });

  it('is not reached by control.size', async () => {
    expect((await render({ control: { size: 'sm' } })).classList).not.toContain(
      'gog-accordion--sm',
    );
  });
});
