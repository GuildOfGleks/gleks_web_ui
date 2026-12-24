import { Component, Injector, runInInjectionContext } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogIconComponent } from './icon.component';
import { CORE_ICON_DEFS, GOG_ICONS, provideGogIcons } from '@guildofgleks/ui/shared';
import { ICON_DEFS } from '@guildofgleks/ui/icons';
import { GLYPHS } from '@guildofgleks/ui/shared/glyphs';

import { catalogue, resetCatalogue } from './icon-catalogue';

const CART = '<svg viewBox="0 0 24 24" data-icon="cart"><path d="M1 1" /></svg>';
const STAR = '<svg viewBox="0 0 24 24" data-icon="star"><path d="M2 2" /></svg>';

describe('GogIconComponent', () => {
  let fixture: ComponentFixture<GogIconComponent>;

  const svg = () => fixture.nativeElement.querySelector('svg') as SVGElement | null;

  async function create(providers: unknown[] = []) {
    TestBed.resetTestingModule();
    await TestBed.configureTestingModule({
      imports: [GogIconComponent],
      providers: providers as never[],
    }).compileComponents();

    fixture = TestBed.createComponent(GogIconComponent);
    return fixture;
  }

  beforeEach(async () => {
    await create();
    await fixture.whenStable();
  });

  it('renders a built-in icon', async () => {
    fixture.componentRef.setInput('name', 'check');
    await fixture.whenStable();

    expect(svg()).toBeTruthy();
    expect(svg()?.querySelector('path')).toBeTruthy();
  });

  describe('two sets: core eager, the rest from @guildofgleks/ui/shared/glyphs', () => {
    beforeEach(() => resetCatalogue());

    it('draws a core glyph on the first render, without loading the catalogue', () => {
      const f = TestBed.createComponent(GogIconComponent);
      f.componentRef.setInput('name', 'chevron-down');
      f.detectChanges();

      expect(f.nativeElement.querySelector('svg')).toBeTruthy();
      expect(catalogue()).toBeNull();
    });

    it('draws a catalogue glyph once the chunk arrives, and whenStable waits for it', async () => {
      const f = TestBed.createComponent(GogIconComponent);
      f.componentRef.setInput('name', 'home');
      f.detectChanges();
      expect(f.nativeElement.querySelector('svg')).toBeNull();

      await f.whenStable();

      expect(f.nativeElement.querySelector('svg')).toBeTruthy();
      expect(catalogue()).not.toBeNull();
    });

    it('loads the same glyphs that ICON_DEFS exports', () => {
      expect(GLYPHS).toEqual(ICON_DEFS);
    });

    it('splits the 142 glyphs into the two sets with nothing lost', () => {
      const core = Object.keys(CORE_ICON_DEFS);
      expect(core.length).toBeGreaterThan(0);
      for (const name of core) {
        expect(ICON_DEFS[name as keyof typeof ICON_DEFS], name).toBe(
          CORE_ICON_DEFS[name as keyof typeof CORE_ICON_DEFS],
        );
      }
      expect(Object.keys(ICON_DEFS).length).toBe(142);
    });
  });

  describe('registry', () => {
    it('renders an icon registered through provideGogIcons', async () => {
      await create([provideGogIcons({ cart: CART })]);
      fixture.componentRef.setInput('name', 'cart');
      await fixture.whenStable();

      expect(svg()?.getAttribute('data-icon')).toBe('cart');
    });

    it('lets a registered name override a built-in of the same name', async () => {
      await create([provideGogIcons({ check: STAR })]);
      fixture.componentRef.setInput('name', 'check');
      await fixture.whenStable();

      expect(svg()?.getAttribute('data-icon')).toBe('star');
    });

    it('keeps the built-ins available alongside registered ones', async () => {
      await create([provideGogIcons({ cart: CART })]);
      fixture.componentRef.setInput('name', 'close');
      await fixture.whenStable();

      expect(svg()).toBeTruthy();
      expect(svg()?.getAttribute('data-icon')).toBeNull();
    });

    it('merges a nested registration onto the parent set instead of replacing it', () => {
      // The same layering `provideGogConfig` does: a lazy feature registers what only it needs
      // and the app-wide set stays reachable inside it.
      const parent = Injector.create({ providers: [provideGogIcons({ cart: CART })] as never[] });
      const child = Injector.create({
        parent,
        providers: [provideGogIcons({ star: STAR })] as never[],
      });

      const icons = runInInjectionContext(child, () => child.get(GOG_ICONS));

      expect(icons['star']).toBe(STAR);
      expect(icons['cart']).toBe(CART);
    });
  });

  describe('unknown name', () => {
    it('renders nothing and does not throw', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      fixture.componentRef.setInput('name', 'definitely-not-an-icon');

      await expect(fixture.whenStable()).resolves.not.toThrow();
      expect(svg()).toBeNull();

      warn.mockRestore();
    });

    it('warns once per name, not once per instance', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
      const name = `missing-${Math.random().toString(36).slice(2)}`;

      fixture.componentRef.setInput('name', name);
      await fixture.whenStable();

      const second = TestBed.createComponent(GogIconComponent);
      second.componentRef.setInput('name', name);
      await second.whenStable();

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0][0]).toContain(name);
      warn.mockRestore();
    });
  });

  describe('template input', () => {
    /** The per-instance escape hatch, kept for one-offs — see `provideGogIcons`'s doc comment. */
    @Component({
      imports: [GogIconComponent],
      template: `
        <ng-template #custom><span class="from-template">x</span></ng-template>
        <gog-icon name="check" [template]="custom" />
      `,
    })
    class TemplateHost {}

    it('wins over the name', async () => {
      const host = TestBed.createComponent(TemplateHost);
      await host.whenStable();
      host.detectChanges();

      expect(host.nativeElement.querySelector('.from-template')).toBeTruthy();
      expect(host.nativeElement.querySelector('svg')).toBeNull();
    });
  });

  describe('accessibility', () => {
    it('is aria-hidden by default, since an icon usually repeats its label', async () => {
      await fixture.whenStable();

      expect(fixture.nativeElement.getAttribute('aria-hidden')).toBe('true');
      expect(fixture.nativeElement.getAttribute('aria-label')).toBeNull();
      expect(fixture.nativeElement.getAttribute('role')).toBeNull();
    });

    it('exposes a name once ariaHidden is off', async () => {
      fixture.componentRef.setInput('ariaHidden', false);
      fixture.componentRef.setInput('name', 'check');
      fixture.componentRef.setInput('title', 'Done');
      await fixture.whenStable();

      expect(fixture.nativeElement.getAttribute('aria-hidden')).toBeNull();
      expect(fixture.nativeElement.getAttribute('aria-label')).toBe('Done');
      // A name on an element with no role is prohibited by ARIA 1.2 — it would be a generic.
      expect(fixture.nativeElement.getAttribute('role')).toBe('img');
    });

    it('falls back to the icon name when no title is given', async () => {
      fixture.componentRef.setInput('ariaHidden', false);
      fixture.componentRef.setInput('name', 'check');
      await fixture.whenStable();

      expect(fixture.nativeElement.getAttribute('aria-label')).toBe('check');
    });
  });

  describe('the shipped set', () => {
    const names = Object.keys(ICON_DEFS) as (keyof typeof ICON_DEFS)[];

    it('renders every built-in without falling through to the unknown-name path', async () => {
      // Catches a name added to `GogBuiltinIconName` with empty or malformed markup: the union
      // makes `ICON_DEFS` exhaustive at compile time, but not non-empty.
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

      for (const name of names) {
        const f = TestBed.createComponent(GogIconComponent);
        f.componentRef.setInput('name', name);
        await f.whenStable();

        const rendered = f.nativeElement.querySelector('svg') as SVGElement | null;
        expect(rendered, `no <svg> rendered for "${name}"`).toBeTruthy();
        expect(rendered?.children.length, `"${name}" has no shapes`).toBeGreaterThan(0);
      }

      expect(warn, 'a built-in fell through to the missing-icon warning').not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('draws every glyph on the same 24×24 grid, so they line up at any size', () => {
      for (const name of names) {
        expect(ICON_DEFS[name], name).toContain('viewBox="0 0 24 24"');
      }
    });

    it('inherits colour, so an icon takes the colour of whatever it sits in', () => {
      for (const name of names) {
        expect(ICON_DEFS[name], name).toContain('currentColor');
      }
    });

    it('carries no hardcoded size that would beat the --gog-icon-size token', () => {
      // The stylesheet drives width/height; the width/height attributes are only a fallback for
      // an icon rendered outside the component, and must stay at the grid size.
      for (const name of names) {
        expect(ICON_DEFS[name], name).toContain('width="24"');
        expect(ICON_DEFS[name], name).toContain('height="24"');
      }
    });
  });
});
