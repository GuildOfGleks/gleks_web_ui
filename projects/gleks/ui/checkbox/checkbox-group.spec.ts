import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { vi } from 'vitest';

import { GogCheckboxComponent } from './checkbox.component';

@Component({
  imports: [GogCheckboxComponent, ReactiveFormsModule],
  template: `
    @for (option of options(); track option) {
      <gog-checkbox [label]="'Tag ' + option" [value]="option" [formControl]="tags" />
    }
  `,
})
class GroupHostComponent {
  readonly options = signal<readonly unknown[]>(['a', 'b', 'c']);
  readonly tags = new FormControl<unknown>([] as unknown[]);
}

async function render(): Promise<{
  host: GroupHostComponent;
  boxes: HTMLInputElement[];
  settle: () => Promise<void>;
}> {
  const fixture = TestBed.createComponent(GroupHostComponent);
  await fixture.whenStable();
  const boxes = (): HTMLInputElement[] => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input'),
  ];
  return {
    host: fixture.componentInstance,
    get boxes() {
      return boxes();
    },
    settle: () => fixture.whenStable(),
  };
}

describe('gog-checkbox — group mode ([value] with an array control)', () => {
  it('checks the boxes whose value the control holds', async () => {
    const view = await render();
    view.host.tags.setValue(['b']);
    await view.settle();

    expect(view.boxes.map((box) => box.checked)).toEqual([false, true, false]);
  });

  it('adds and removes its own value, building on what a sibling just wrote', async () => {
    // The trap: a sibling's press is not written back to this accessor, so an instance working
    // from its own last-known array would drop 'a' when 'c' is pressed.
    const view = await render();
    view.boxes[0].click();
    await view.settle();
    view.boxes[2].click();
    await view.settle();
    expect(view.host.tags.value).toEqual(['a', 'c']);

    view.boxes[0].click();
    await view.settle();
    expect(view.host.tags.value).toEqual(['c']);
  });

  it('emits a new array rather than mutating the control’s', async () => {
    const view = await render();
    const before = ['b'];
    view.host.tags.setValue(before);
    await view.settle();

    view.boxes[0].click();
    await view.settle();
    expect(before).toEqual(['b']);
    expect(view.host.tags.value).toEqual(['b', 'a']);
  });

  it('treats a null control as an empty group', async () => {
    const view = await render();
    view.host.tags.setValue(null);
    await view.settle();
    expect(view.boxes.every((box) => !box.checked)).toBe(true);

    view.boxes[1].click();
    await view.settle();
    expect(view.host.tags.value).toEqual(['b']);
  });

  it('matches primitives as strings and objects by identity', async () => {
    const view = await render();
    const first = { id: 1 };
    view.host.options.set([1, first]);
    view.host.tags.setValue(['1', { id: 1 }]);
    await view.settle();

    expect(view.boxes.map((box) => box.checked)).toEqual([true, false]);
  });

  it('warns once in dev mode when the control holds something other than an array', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const view = await render();
    view.host.tags.setValue(true);
    await view.settle();

    expect(view.boxes.every((box) => !box.checked)).toBe(true);
    const ours = warn.mock.calls.filter(([message]) => String(message).includes('[gog-checkbox]'));
    expect(ours.length).toBe(3); // once per checkbox, not once per write
    view.host.tags.setValue(false);
    await view.settle();
    expect(
      warn.mock.calls.filter(([message]) => String(message).includes('[gog-checkbox]')).length,
    ).toBe(3);
    warn.mockRestore();
  });

  it('keeps a checkbox without value binary', async () => {
    @Component({
      imports: [GogCheckboxComponent, ReactiveFormsModule],
      template: `<gog-checkbox label="Agree" [formControl]="agree" />`,
    })
    class BinaryHostComponent {
      readonly agree = new FormControl(false);
    }
    const fixture = TestBed.createComponent(BinaryHostComponent);
    await fixture.whenStable();
    (fixture.nativeElement.querySelector('input') as HTMLInputElement).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.agree.value).toBe(true);
  });
});
