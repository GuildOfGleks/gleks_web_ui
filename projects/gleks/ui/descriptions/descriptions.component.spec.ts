import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideGogConfig } from '@guildofgleks/ui/config';

import { GogDescriptionComponent } from './description.component';
import { GogDescriptionsComponent } from './descriptions.component';

@Component({
  imports: [GogDescriptionComponent, GogDescriptionsComponent],
  template: `
    <gog-descriptions
      [columns]="columns()"
      [loading]="loading()"
      [emptyText]="emptyText()"
      [ariaLabel]="ariaLabel()"
    >
      <gog-description label="Department" [value]="department()" />
      @if (more()) {
        <gog-description label="Leave" [value]="0" />
      }
      <gog-description label="Status" [value]="status()"><b>Tag</b></gog-description>
      <gog-description label="Manager" wide><a href="#">Mila</a></gog-description>
    </gog-descriptions>
  `,
})
class Host {
  readonly columns = signal(1);
  readonly loading = signal(false);
  readonly emptyText = signal('');
  readonly ariaLabel = signal('');
  readonly more = signal(false);
  readonly department = signal<string | null | undefined>('Finance');
  readonly status = signal<string | undefined>('active');
}

describe('GogDescriptionsComponent', () => {
  let fixture: ComponentFixture<Host>;
  const root = (): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector('gog-descriptions')!;
  const labels = (): string[] =>
    [...root().querySelectorAll('dt')].map((dt) => dt.textContent!.trim());
  const value = (index: number): HTMLElement => root().querySelectorAll('dd')[index];
  const text = (index: number): string => value(index).textContent!.replace(/\s+/g, ' ').trim();

  async function create(providers: unknown[] = []): Promise<void> {
    TestBed.configureTestingModule({
      providers: [provideZonelessChangeDetection(), ...(providers as [])],
    });
    fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
  }

  it('draws a <dl> that holds only what a <dl> may hold', async () => {
    await create();
    const list = root().querySelector('dl')!;
    expect([...list.children].map(({ tagName }) => tagName)).toEqual(['DIV', 'DIV', 'DIV']);
    for (const item of Array.from(list.children)) {
      expect([...item.children].map(({ tagName }) => tagName)).toEqual(['DT', 'DD']);
    }
    expect(root().querySelector('gog-description')).toBeNull();
  });

  it('draws the text, or the content in place of it', async () => {
    await create();
    expect(labels()).toEqual(['Department', 'Status', 'Manager']);
    expect(text(0)).toBe('Finance');
    expect(value(1).querySelector('b')).not.toBeNull();
    expect(text(1)).toBe('Tag');
    expect(value(2).querySelector('a')).not.toBeNull();
  });

  it('keeps the order of the page when a field comes late', async () => {
    await create();
    fixture.componentInstance.more.set(true);
    await fixture.whenStable();
    expect(labels()).toEqual(['Department', 'Leave', 'Status', 'Manager']);
  });

  it('draws 0, which is a value', async () => {
    await create();
    fixture.componentInstance.more.set(true);
    await fixture.whenStable();
    expect(text(1)).toBe('0');
  });

  it.each([null, undefined, '', '  '])('draws a dash and says it for %j', async (missing) => {
    await create();
    fixture.componentInstance.department.set(missing);
    await fixture.whenStable();
    expect(value(0).querySelector('[aria-hidden=true]')!.textContent).toBe('—');
    expect(value(0).querySelector('.gog-visually-hidden')!.textContent).toBe('Not specified');
  });

  it('draws no content for a missing value, and draws it when there is one again', async () => {
    await create();
    fixture.componentInstance.status.set(undefined);
    await fixture.whenStable();
    expect(value(1).querySelector('b')).toBeNull();
    expect(text(1)).toContain('Not specified');
    fixture.componentInstance.status.set('active');
    await fixture.whenStable();
    expect(value(1).querySelector('b')).not.toBeNull();
  });

  it('takes the words from the config', async () => {
    await create([provideGogConfig({ labels: { notSpecified: 'Keine Angabe' } })]);
    fixture.componentInstance.department.set(null);
    await fixture.whenStable();
    expect(value(0).querySelector('.gog-visually-hidden')!.textContent).toBe('Keine Angabe');
  });

  it('reads an emptyText of the app’s own as it is', async () => {
    await create();
    fixture.componentInstance.department.set(null);
    fixture.componentInstance.emptyText.set('Not assigned');
    await fixture.whenStable();
    expect(text(0)).toBe('Not assigned');
    expect(value(0).querySelector('[aria-hidden]')).toBeNull();
  });

  it('keeps the labels while loading, with a placeholder for each value', async () => {
    await create();
    fixture.componentInstance.loading.set(true);
    await fixture.whenStable();
    expect(root().getAttribute('aria-busy')).toBe('true');
    expect(labels()).toEqual(['Department', 'Status', 'Manager']);
    expect(root().querySelectorAll('dd gog-skeleton')).toHaveLength(3);
    expect(text(0)).toBe('');
  });

  it('gives the row to a wide field', async () => {
    await create();
    const wide = [...root().querySelectorAll('.gog-descriptions__item')].map((item) =>
      item.classList.contains('gog-descriptions__item--wide'),
    );
    expect(wide).toEqual([false, false, true]);
  });

  it.each([
    [3, '3'],
    [2.6, '2'],
    [0, '1'],
    [NaN, '1'],
  ])('reads columns=%s as %s', async (columns, expected) => {
    await create();
    fixture.componentInstance.columns.set(columns);
    await fixture.whenStable();
    expect(root().style.getPropertyValue('--columns')).toBe(expected);
  });

  it('is a named group only with a name', async () => {
    await create();
    expect(root().hasAttribute('role')).toBe(false);
    fixture.componentInstance.ariaLabel.set('Employee');
    await fixture.whenStable();
    expect(root().getAttribute('role')).toBe('group');
    expect(root().getAttribute('aria-label')).toBe('Employee');
  });
});
