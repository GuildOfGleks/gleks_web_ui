import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import {
  GogContextMenuComponent,
  GogContextMenuContentDirective,
  GogContextMenuTriggerDirective,
} from './context-menu.component';

@Component({
  imports: [
    GogContextMenuComponent,
    GogContextMenuContentDirective,
    GogContextMenuTriggerDirective,
  ],
  template: `
    <div [gogContextMenu]="outer" [gogContextMenuResolve]="outerOf">
      <svg class="icon" data-name="row"><path d="M0 0" /></svg>
      <div [gogContextMenu]="inner" [gogContextMenuResolve]="innerOf">
        <button id="item" data-item type="button">item</button>
        <button id="gap" type="button">gap</button>
      </div>
    </div>
    <gog-context-menu #outer (gogOpened)="opened.push('outer')">
      <ng-template gogContextMenuContent>outer</ng-template>
    </gog-context-menu>
    <gog-context-menu #inner (gogOpened)="opened.push('inner')">
      <ng-template gogContextMenuContent>inner</ng-template>
    </gog-context-menu>
  `,
})
class Host {
  readonly opened: string[] = [];
  readonly targets: HTMLElement[] = [];
  readonly outerOf = (target: HTMLElement) => {
    this.targets.push(target);
    return 'outer';
  };
  readonly innerOf = (target: HTMLElement) => (target.closest('[data-item]') ? 'inner' : null);
}

describe('[gogContextMenu] inside another', () => {
  const create = async () => {
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    return { host: fixture.componentInstance, root, stable: () => fixture.whenStable() };
  };
  const rightClick = (el: Element) =>
    el.dispatchEvent(
      new MouseEvent('contextmenu', {
        bubbles: true,
        cancelable: true,
        button: 2,
        clientX: 5,
        clientY: 5,
      }),
    );

  it('opens the inner menu alone, and the outer where the inner has none', async () => {
    const { host, root, stable } = await create();
    rightClick(root.querySelector('#item')!);
    await stable();
    expect(host.opened).toEqual(['inner']);
    rightClick(root.querySelector('#gap')!);
    await stable();
    expect(host.opened).toEqual(['inner', 'outer']);
  });

  it('does the same for the menu key and for a long press', async () => {
    const { host, root, stable } = await create();
    const item = root.querySelector('#item')!;
    item.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ContextMenu', bubbles: true, cancelable: true }),
    );
    await stable();
    expect(host.opened).toEqual(['inner']);

    vi.useFakeTimers();
    const press = new MouseEvent('pointerdown', { bubbles: true, clientX: 5, clientY: 5 });
    for (const [key, value] of Object.entries({
      pointerId: 1,
      pointerType: 'touch',
      isPrimary: true,
    }))
      Object.defineProperty(press, key, { value });
    item.dispatchEvent(press);
    vi.advanceTimersByTime(600);
    vi.useRealTimers();
    await stable();
    expect(host.opened).toEqual(['inner', 'inner']);
  });

  it('gives the resolver the element around an icon, not the whole region', async () => {
    const { host, root } = await create();
    const wrapper = document.createElement('span');
    const icon = root.querySelector('.icon')!;
    icon.replaceWith(wrapper);
    wrapper.append(icon);
    rightClick(icon.querySelector('path')!);
    expect(host.targets).toEqual([wrapper]);
  });
});
