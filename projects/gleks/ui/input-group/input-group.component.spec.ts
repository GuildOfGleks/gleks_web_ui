import { Component, signal } from '@angular/core';
import { type ComponentFixture, TestBed } from '@angular/core/testing';

import { GogButtonComponent } from '@guildofgleks/ui/button';
import { GogInputfieldComponent } from '@guildofgleks/ui/inputfield';
import { GogSelectComponent } from '@guildofgleks/ui/select';
import { GOG_CONFIG, type GogSize, provideGogConfig } from '@guildofgleks/ui/shared';

import { GogInputGroupComponent, GogInputGroupTextDirective } from './input-group.component';

@Component({
  imports: [
    GogButtonComponent,
    GogInputfieldComponent,
    GogInputGroupComponent,
    GogInputGroupTextDirective,
    GogSelectComponent,
  ],
  template: `
    <gog-input-group [ariaLabel]="name()" [size]="size()">
      <gog-select ariaLabel="Code" [options]="[]" />
      <span gogInputGroupText>kg</span>
      <gog-inputfield ariaLabel="Number" [size]="own()" errorMessage="Required" />
      <gog-button>Check</gog-button>
    </gog-input-group>
    <gog-inputfield class="outside" ariaLabel="Outside" />
  `,
})
class Host {
  readonly name = signal('Phone');
  readonly size = signal<GogSize | undefined>(undefined);
  readonly own = signal<GogSize | undefined>(undefined);
}

describe('GogInputGroupComponent', () => {
  let fixture: ComponentFixture<Host>;
  let root: HTMLElement;

  async function create(configured?: GogSize) {
    TestBed.configureTestingModule({
      providers: configured ? [provideGogConfig({ control: { size: configured } })] : [],
    });
    fixture = TestBed.createComponent(Host);
    root = fixture.nativeElement;
    await fixture.whenStable();
  }
  const group = () => root.querySelector<HTMLElement>('gog-input-group')!;
  const has = (selector: string) => root.querySelector(selector) !== null;

  it('is a group only where it has a name', async () => {
    await create();
    expect(group().getAttribute('role')).toBe('group');
    expect(group().getAttribute('aria-label')).toBe('Phone');
    fixture.componentInstance.name.set('');
    await fixture.whenStable();
    expect(group().hasAttribute('role')).toBe(false);
    expect(group().hasAttribute('aria-label')).toBe(false);
  });

  it('gives its size to what is inside, as it changes, and to nothing outside', async () => {
    await create();
    expect(group().classList).toContain('gog-input-group--md');
    fixture.componentInstance.size.set('sm');
    await fixture.whenStable();
    expect(group().classList).toContain('gog-input-group--sm');
    expect(has('gog-input-group .gog-select--sm')).toBe(true);
    expect(has('gog-input-group .gog-input-wrapper--sm')).toBe(true);
    expect(has('gog-input-group .gog-btn--sm')).toBe(true);
    expect(has('.outside .gog-input-wrapper--sm')).toBe(false);
  });

  it('leaves a control its own size', async () => {
    await create();
    fixture.componentInstance.size.set('sm');
    fixture.componentInstance.own.set('lg');
    await fixture.whenStable();
    expect(has('gog-input-group .gog-input-wrapper--lg')).toBe(true);
    expect(has('gog-input-group .gog-select--sm')).toBe(true);
  });

  it('keeps the app’s configured size until it has one', async () => {
    await create('lg');
    expect(group().classList).toContain('gog-input-group--lg');
    expect(has('gog-input-group .gog-input-wrapper--lg')).toBe(true);
    fixture.componentInstance.size.set('xsm');
    await fixture.whenStable();
    expect(has('gog-input-group .gog-input-wrapper--xsm')).toBe(true);
    expect(has('.outside .gog-input-wrapper--lg')).toBe(true);
  });

  it('passes the rest of the configuration through', () => {
    TestBed.configureTestingModule({
      providers: [
        { provide: GOG_CONFIG, useValue: { control: { errorDisplay: 'auto' }, labels: {} } },
      ],
    });
    const bare = TestBed.createComponent(GogInputGroupComponent);
    const inner = bare.debugElement.injector.get(GOG_CONFIG);
    expect(inner.control?.errorDisplay).toBe('auto');
    expect(inner.labels).toEqual({});
  });
});
