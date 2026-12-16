import { Component, signal, Type } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { GogAccordionPanelComponent } from './accordion-panel.component';
import { GogAccordionComponent, type GogAccordionToggleEvent } from './accordion.component';
import {
  GogAccordionChevronDirective,
  GogAccordionContentDirective,
  GogAccordionHeaderDirective,
} from './accordion-slots';

const IMPORTS = [
  GogAccordionComponent,
  GogAccordionPanelComponent,
  GogAccordionHeaderDirective,
  GogAccordionChevronDirective,
  GogAccordionContentDirective,
];

async function render<T>(
  type: Type<T>,
): Promise<{ fixture: ComponentFixture<T>; host: HTMLElement }> {
  const fixture = TestBed.createComponent(type);
  await fixture.whenStable();
  return { fixture, host: fixture.nativeElement as HTMLElement };
}

const headers = (host: HTMLElement) =>
  Array.from(host.querySelectorAll<HTMLButtonElement>('.gog-accordion__header'));
const expanded = (host: HTMLElement) =>
  headers(host).map((header) => header.getAttribute('aria-expanded') === 'true');

@Component({
  imports: IMPORTS,
  template: `
    <gog-accordion
      [(openId)]="openId"
      [(openIds)]="openIds"
      [multi]="multi()"
      [expandFirst]="expandFirst()"
      [loading]="loading()"
      (gogToggle)="toggled = $event"
    >
      <gog-accordion-panel id="anchor" class="mine" panelId="a" title="First">
        <span class="body-a">A body</span>
      </gog-accordion-panel>
      @if (showSecond()) {
        <gog-accordion-panel panelId="b" title="Second" [disabled]="secondDisabled()">
          B body
        </gog-accordion-panel>
      }
      <gog-accordion-panel panelId="c" title="Third">C body</gog-accordion-panel>
    </gog-accordion>
  `,
})
class PanelsHost {
  readonly openId = signal<string | number | null>(null);
  readonly openIds = signal<ReadonlySet<string | number>>(new Set());
  readonly multi = signal(false);
  readonly expandFirst = signal(false);
  readonly loading = signal(false);
  readonly showSecond = signal(true);
  readonly secondDisabled = signal(false);
  toggled: GogAccordionToggleEvent | null = null;
}

describe('gog-accordion-panel', () => {
  it('renders title and body, and is the row element itself', async () => {
    const { host } = await render(PanelsHost);
    expect(headers(host).map((header) => header.textContent?.trim())).toEqual([
      'First',
      'Second',
      'Third',
    ]);
    const panel = host.querySelector('gog-accordion-panel') as HTMLElement;
    expect(panel.className).toContain('gog-accordion__item');
    expect(panel.parentElement?.classList.contains('gog-accordion')).toBe(true);
    expect(panel.querySelector('.gog-accordion__body .body-a')?.textContent).toBe('A body');
  });

  it("keeps the consumer's id and class, and drops the native title tooltip", async () => {
    const { host } = await render(PanelsHost);
    const panel = host.querySelector('#anchor') as HTMLElement;
    expect(panel.classList.contains('mine')).toBe(true);
    expect(panel.hasAttribute('title')).toBe(false);
  });

  it('wires header and body to each other', async () => {
    const { host } = await render(PanelsHost);
    const [header] = headers(host);
    const body = host.querySelector('.gog-accordion__body') as HTMLElement;
    expect(header.getAttribute('aria-controls')).toBe(body.id);
    expect(body.getAttribute('aria-labelledby')).toBe(header.id);
    expect(body.hasAttribute('inert')).toBe(true);
  });

  it('opens one at a time and emits the panel as an item', async () => {
    const { fixture, host } = await render(PanelsHost);
    headers(host)[0].click();
    headers(host)[2].click();
    await fixture.whenStable();
    expect(expanded(host)).toEqual([false, false, true]);
    expect(fixture.componentInstance.toggled).toEqual({
      item: { id: 'c', title: 'Third', disabled: false },
      open: true,
    });
  });

  it('does not open a disabled panel', async () => {
    const { fixture, host } = await render(PanelsHost);
    fixture.componentInstance.secondDisabled.set(true);
    await fixture.whenStable();
    expect(headers(host)[1].disabled).toBe(true);
    headers(host)[1].click();
    await fixture.whenStable();
    expect(expanded(host)).toEqual([false, false, false]);
  });

  it('keeps document order when a panel arrives later', async () => {
    const { fixture, host } = await render(PanelsHost);
    fixture.componentInstance.showSecond.set(false);
    await fixture.whenStable();
    expect(headers(host)).toHaveLength(2);
    fixture.componentInstance.showSecond.set(true);
    await fixture.whenStable();
    expect(headers(host)[1].textContent?.trim()).toBe('Second');
  });

  it('expandFirst opens the first panel', async () => {
    const fixture = TestBed.createComponent(PanelsHost);
    fixture.componentInstance.expandFirst.set(true);
    await fixture.whenStable();
    expect(expanded(fixture.nativeElement)).toEqual([true, false, false]);
    expect(fixture.componentInstance.openId()).toBe('a');
  });

  it('shows one skeleton row per panel while loading, and the panels after', async () => {
    const { fixture, host } = await render(PanelsHost);
    fixture.componentInstance.showSecond.set(false);
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(host.querySelectorAll('.gog-accordion__item--skeleton')).toHaveLength(2);
    expect(host.querySelector('gog-accordion-panel')).toBeNull();
    fixture.componentInstance.loading.set(false);
    await fixture.whenStable();
    expect(host.querySelectorAll('gog-accordion-panel')).toHaveLength(2);
  });

  it('works with no panelId', async () => {
    @Component({
      imports: IMPORTS,
      template: `
        <gog-accordion>
          <gog-accordion-panel title="One">1</gog-accordion-panel>
          <gog-accordion-panel title="Two">2</gog-accordion-panel>
        </gog-accordion>
      `,
    })
    class NoIds {}
    const { fixture, host } = await render(NoIds);
    headers(host)[1].click();
    await fixture.whenStable();
    expect(expanded(host)).toEqual([false, true]);
  });
});

describe('gog-accordion openId', () => {
  it('opens the bound section and follows a press', async () => {
    const fixture = TestBed.createComponent(PanelsHost);
    const app = fixture.componentInstance;
    const host = fixture.nativeElement as HTMLElement;
    app.openId.set('b');
    await fixture.whenStable();
    expect(expanded(host)).toEqual([false, true, false]);
    expect([...app.openIds()]).toEqual(['b']);

    headers(host)[0].click();
    expect(app.openId()).toBe('a');
    headers(host)[0].click();
    expect(app.openId()).toBeNull();
  });

  it('closes everything when set to null', async () => {
    const { fixture, host } = await render(PanelsHost);
    fixture.componentInstance.openId.set('c');
    await fixture.whenStable();
    fixture.componentInstance.openId.set(null);
    await fixture.whenStable();
    expect(expanded(host)).toEqual([false, false, false]);
  });

  it('follows openIds, and leaves a multi set alone', async () => {
    const { fixture, host } = await render(PanelsHost);
    const app = fixture.componentInstance;
    app.multi.set(true);
    app.openIds.set(new Set(['a', 'c']));
    await fixture.whenStable();
    expect(app.openId()).toBe('a');
    expect(expanded(host)).toEqual([true, false, true]);

    headers(host)[0].click();
    await fixture.whenStable();
    expect(app.openId()).toBe('c');
    expect(expanded(host)).toEqual([false, false, true]);
  });
});

describe('gog-accordion-panel slots', () => {
  @Component({
    imports: IMPORTS,
    template: `
      <gog-accordion>
        <ng-template gogAccordionHeader let-item>shared {{ item.title }}</ng-template>
        <ng-template gogAccordionChevron let-open="open">{{ open ? '-' : '+' }}</ng-template>
        <gog-accordion-panel title="One">1</gog-accordion-panel>
        <gog-accordion-panel panelId="two" title="Two">
          <ng-template gogAccordionHeader let-item let-open="open"
            >own {{ item.id }} {{ open }}</ng-template
          >
          <ng-template gogAccordionContent let-item>
            <span class="lazy">{{ item.title }}</span>
          </ng-template>
        </gog-accordion-panel>
      </gog-accordion>
    `,
  })
  class SlotsHost {}

  const text = (header: HTMLElement) =>
    header.querySelector('.gog-accordion__header-content')?.textContent?.trim();

  it("uses the accordion's header and chevron, and lets a panel's own win", async () => {
    const { host } = await render(SlotsHost);
    expect(headers(host).map(text)).toEqual(['shared One', 'own two false']);
    expect(
      Array.from(host.querySelectorAll('.gog-accordion__chevron')).map((c) =>
        c.textContent?.trim(),
      ),
    ).toEqual(['+', '+']);
  });

  it('builds a gogAccordionContent body on first open and keeps it', async () => {
    const { fixture, host } = await render(SlotsHost);
    expect(host.querySelector('.lazy')).toBeNull();
    headers(host)[1].click();
    await fixture.whenStable();
    const built = host.querySelector('.lazy');
    expect(built?.textContent).toBe('Two');
    headers(host)[1].click();
    await fixture.whenStable();
    expect(host.querySelector('.lazy')).toBe(built);
  });
});

describe('nested accordions', () => {
  @Component({
    imports: IMPORTS,
    template: `
      <gog-accordion class="outer" [expandFirst]="true">
        <gog-accordion-panel panelId="a" title="Outer A">
          <gog-accordion class="inner">
            <ng-template gogAccordionHeader let-item>inner {{ item.title }}</ng-template>
            <ng-template gogAccordionChevron>x</ng-template>
            <gog-accordion-panel panelId="a" title="A">in</gog-accordion-panel>
            <gog-accordion-panel panelId="b" title="B">in</gog-accordion-panel>
          </gog-accordion>
        </gog-accordion-panel>
        <gog-accordion-panel panelId="b" title="Outer B">b</gog-accordion-panel>
      </gog-accordion>
    `,
  })
  class NestedHost {}

  it('keeps templates and open state apart', async () => {
    const { host } = await render(NestedHost);
    expect(
      headers(host).map((h) =>
        h.querySelector('.gog-accordion__header-content')?.textContent?.trim(),
      ),
    ).toEqual(['Outer A', 'inner A', 'inner B', 'Outer B']);
    expect(expanded(host)).toEqual([true, false, false, false]);
  });

  it('moves focus with the arrows inside one accordion only', async () => {
    const { host } = await render(NestedHost);
    const [outerA, innerA, innerB, outerB] = headers(host);
    const press = (target: HTMLElement) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    outerA.focus();
    press(outerA);
    expect(document.activeElement).toBe(outerB);
    innerA.focus();
    press(innerA);
    expect(document.activeElement).toBe(innerB);
  });

  it("does not let items take a nested accordion's header", async () => {
    @Component({
      imports: IMPORTS,
      template: `
        <gog-accordion [items]="items">
          <ng-template gogAccordionContent>
            <gog-accordion [items]="items">
              <ng-template gogAccordionHeader>inner</ng-template>
            </gog-accordion>
          </ng-template>
        </gog-accordion>
      `,
    })
    class NestedItems {
      readonly items = [{ id: 1, title: 'Outer' }];
    }
    const { host } = await render(NestedItems);
    expect(headers(host).map((h) => h.textContent?.trim())).toEqual(['Outer', 'inner']);
  });
});
