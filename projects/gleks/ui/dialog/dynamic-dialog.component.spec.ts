import { Component, Injectable, InjectionToken, Injector, inject } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { vi } from 'vitest';

import { GogConfirmationDialogComponent } from './confirmation-dialog/confirmation-dialog.component';
import { GogDynamicDialogComponent } from './dynamic-dialog.component';
import { DIALOG_DATA, DIALOG_REF, type DialogRef } from './dialog.tokens';
import { DialogService } from './dialog.service';

@Component({
  standalone: true,
  template: `<input class="first-input" /><button type="button" class="second-button">
      Second
    </button>`,
})
class DialogContentComponent {}

/** Reads what the dialog injects, so the contract a consumer's content depends on is pinned. */
@Component({
  standalone: true,
  template: `<p class="injected">{{ data.label }}</p>`,
})
class InjectingContentComponent {
  readonly data = inject<{ label: string }>(DIALOG_DATA);
  readonly ref = inject<DialogRef>(DIALOG_REF);
}

/** A service only a feature scope provides — what a lazy route's `providers` look like. */
@Injectable()
class FeatureService {
  readonly name = 'feature';
}
const EXTRA = new InjectionToken<string>('EXTRA');

@Component({
  standalone: true,
  template: `<p class="scoped">{{ feature?.name }} / {{ extra }} / {{ data }}</p>`,
})
class ScopedContentComponent {
  readonly feature = inject(FeatureService, { optional: true });
  readonly extra = inject(EXTRA, { optional: true });
  readonly data = inject(DIALOG_DATA);
}

/** No focusable child at all — the focus trap has nowhere to send Tab. */
@Component({ standalone: true, template: `<p class="static-text">Nothing to focus</p>` })
class StaticContentComponent {}

/** Keeps its state in a plain field, as content written without `OnPush` does. */
@Component({ standalone: true, template: `<p class="plain">{{ state }}</p>` })
class PlainFieldContentComponent {
  static last: PlainFieldContentComponent;
  state = 'loading';

  constructor() {
    PlainFieldContentComponent.last = this;
  }
}

describe('GogDynamicDialogComponent', () => {
  let component: GogDynamicDialogComponent;
  let fixture: ComponentFixture<GogDynamicDialogComponent>;
  let dialogService: DialogService;
  let getBoundingClientRectSpy: ReturnType<typeof vi.spyOn>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [GogDynamicDialogComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(GogDynamicDialogComponent);
    component = fixture.componentInstance;
    dialogService = TestBed.inject(DialogService);
    await fixture.whenStable();

    // jsdom never lays elements out, so getBoundingClientRect always reports zero size —
    // the focus-trap's isVisible() check would otherwise treat every element as hidden.
    getBoundingClientRectSpy = vi
      .spyOn(HTMLElement.prototype, 'getBoundingClientRect')
      .mockReturnValue({
        width: 100,
        height: 20,
        top: 0,
        left: 0,
        right: 100,
        bottom: 20,
        x: 0,
        y: 0,
        toJSON: () => '',
      } as DOMRect);
  });

  afterEach(() => {
    dialogService.closeAll();
    getBoundingClientRectSpy.mockRestore();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('refreshes content that changes a plain field with no event of its own', async () => {
    dialogService.open({ component: PlainFieldContentComponent });
    fixture.detectChanges();
    await fixture.whenStable();

    // What a request's answer does in an app with zone.js: a pass, and nothing marked dirty.
    PlainFieldContentComponent.last.state = 'loaded';
    fixture.changeDetectorRef.detectChanges();

    expect(fixture.nativeElement.querySelector('.plain').textContent).toBe('loaded');
  });

  // The audit that produced docs/hardening-21.5.0.md found the focus trap covered and the
  // ARIA contract not covered at all — which is the half a screen-reader user actually meets.
  describe('the ARIA contract', () => {
    it('marks the panel as a modal dialog labelled by its own title', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'My dialog' });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      const title = fixture.nativeElement.querySelector('.gog-dialog__title') as HTMLElement;

      expect(panel.getAttribute('role')).toBe('dialog');
      expect(panel.getAttribute('aria-modal')).toBe('true');
      expect(panel.getAttribute('aria-labelledby')).toBe(title.id);
      expect(title.id).toBeTruthy();
    });

    it('drops aria-modal for a non-modal dialog, which does not trap the page', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'Inline', modal: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      expect(panel.getAttribute('aria-modal')).toBeNull();
      expect(panel.getAttribute('role')).toBe('dialog');
    });

    it('honours an explicit role, so an alert dialog announces as one', async () => {
      dialogService.open({
        component: DialogContentComponent,
        title: 'Careful',
        role: 'alertdialog',
      });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      expect(panel.getAttribute('role')).toBe('alertdialog');
    });

    it('leaves aria-labelledby off a titleless dialog rather than pointing at nothing', async () => {
      dialogService.open({ component: DialogContentComponent });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      expect(panel.getAttribute('aria-labelledby')).toBeNull();
    });

    it('names the panel by ariaLabelledBy, over a title', async () => {
      dialogService.open({
        component: DialogContentComponent,
        title: 'Shown title',
        ariaLabelledBy: 'my-heading',
      });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      expect(panel.getAttribute('aria-labelledby')).toBe('my-heading');
    });

    it('names a confirmation dialog by its own heading through data.titleId', async () => {
      dialogService.open({
        component: GogConfirmationDialogComponent,
        ariaLabelledBy: 'delete-question',
        data: {
          title: 'Delete this file?',
          titleId: 'delete-question',
          description: 'It cannot be restored.',
          confirmText: 'Delete',
          cancelText: 'Keep',
        },
      });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      const heading = document.getElementById(panel.getAttribute('aria-labelledby') ?? '');
      expect(heading?.textContent?.trim()).toBe('Delete this file?');
    });

    it('warns in dev mode about a dialog with neither title nor ariaLabelledBy', () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      dialogService.open({ component: DialogContentComponent });
      expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
      warn.mockClear();
      dialogService.open({ component: DialogContentComponent, ariaLabelledBy: 'x' });
      expect(warn).not.toHaveBeenCalled();
      warn.mockRestore();
    });

    it('gives each open dialog its own title id', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'First' });
      dialogService.open({ component: DialogContentComponent, title: 'Second' });
      fixture.detectChanges();
      await fixture.whenStable();

      const panels = [
        ...fixture.nativeElement.querySelectorAll('.gog-dialog__panel'),
      ] as HTMLElement[];
      const ids = panels.map((panel) => panel.getAttribute('aria-labelledby'));

      expect(ids).toHaveLength(2);
      expect(new Set(ids).size).toBe(2);
    });

    it('names the close button, since its icon carries no text', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'My dialog' });
      fixture.detectChanges();
      await fixture.whenStable();

      const close = fixture.nativeElement.querySelector('.gog-dialog__close') as HTMLElement;
      expect(close.getAttribute('aria-label')).toBeTruthy();
    });
  });

  describe('what the projected component can inject', () => {
    async function scopedText(): Promise<string> {
      fixture.detectChanges();
      await fixture.whenStable();
      return (fixture.nativeElement.querySelector('.scoped') as HTMLElement)
        .textContent!.replace(/\s+/g, ' ')
        .trim();
    }

    it("cannot reach a lazy route's services through the outlet's injector", async () => {
      dialogService.open({ component: ScopedContentComponent, data: 'd' });
      expect(await scopedText()).toBe('/ / d');
    });

    it("takes the opener's injector as its parent, so a feature-scoped service resolves", async () => {
      const featureScope = Injector.create({
        parent: TestBed.inject(Injector),
        providers: [{ provide: FeatureService }],
      });
      dialogService.open({ component: ScopedContentComponent, data: 'd', injector: featureScope });
      expect(await scopedText()).toBe('feature / / d');
    });

    it("adds the caller's providers, but never lets them replace DIALOG_DATA", async () => {
      dialogService.open({
        component: ScopedContentComponent,
        data: 'real',
        providers: [
          { provide: EXTRA, useValue: 'extra' },
          { provide: DIALOG_DATA, useValue: 'forged' },
        ],
      });
      expect(await scopedText()).toBe('/ extra / real');
    });

    it('provides DIALOG_DATA and a DIALOG_REF that closes with a result', async () => {
      const handle = dialogService.open<string>({
        component: InjectingContentComponent,
        data: { label: 'from the caller' },
      });
      fixture.detectChanges();
      await fixture.whenStable();

      const rendered = fixture.nativeElement.querySelector('.injected') as HTMLElement;
      expect(rendered.textContent).toContain('from the caller');

      // Closing through the injected ref is the path a consumer's own content uses.
      const content = fixture.debugElement.query(
        (node) => node.componentInstance instanceof InjectingContentComponent,
      );
      content.componentInstance.ref.close('done');
      fixture.detectChanges();
      await fixture.whenStable();

      await expect(handle.afterClosed).resolves.toBe('done');
      expect(dialogService.dialogs()).toHaveLength(0);
    });
  });

  it('keeps focus on the panel when the dialog has nothing focusable inside it', async () => {
    dialogService.open({ component: StaticContentComponent, closable: false });
    fixture.detectChanges();
    await fixture.whenStable();

    const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
    const focusSpy = vi.spyOn(panel, 'focus');
    const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true });
    const preventDefault = vi.spyOn(event, 'preventDefault');

    panel.dispatchEvent(event);

    expect(preventDefault).toHaveBeenCalled();
    expect(focusSpy).toHaveBeenCalled();
  });

  it('renders the configured component and title when a dialog opens', async () => {
    dialogService.open({ component: DialogContentComponent, title: 'My dialog' });
    fixture.detectChanges();
    await fixture.whenStable();

    expect(fixture.nativeElement.querySelector('.gog-dialog__title')?.textContent).toContain(
      'My dialog',
    );
    expect(fixture.nativeElement.querySelector('.first-input')).toBeTruthy();
  });

  it('auto-focuses the first focusable element in the panel when it opens', async () => {
    // No title/close button here so the panel's only focusables are the projected ones.
    dialogService.open({ component: DialogContentComponent, closable: false });
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();

    expect(document.activeElement).toBe(fixture.nativeElement.querySelector('.first-input'));
  });

  it('resolves afterClosed with the value passed to close()', async () => {
    const ref = dialogService.open<string>({ component: DialogContentComponent });
    fixture.detectChanges();
    await fixture.whenStable();

    ref.close('confirmed');
    fixture.detectChanges();

    await expect(ref.afterClosed).resolves.toBe('confirmed');
  });

  describe('closing', () => {
    it('closes on Escape by default', async () => {
      dialogService.open({ component: DialogContentComponent });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(0);
    });

    it('leaves an Escape a control inside has already handled', async () => {
      dialogService.open({ component: DialogContentComponent });
      fixture.detectChanges();
      await fixture.whenStable();

      // What an open select, multiselect, autocomplete or datepicker does with Escape.
      const body = fixture.nativeElement.querySelector('.gog-dialog__body') as HTMLElement;
      body.addEventListener('keydown', (event) => event.preventDefault());
      body.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
      );
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(1);
    });

    it('does not close on Escape when closable is false', async () => {
      dialogService.open({ component: DialogContentComponent, closable: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(1);
    });

    it('stays open when the page behind a non-modal dialog is pressed', async () => {
      dialogService.open({ component: DialogContentComponent, modal: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.gog-dialog__backdrop') as HTMLElement;
      backdrop.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      backdrop.dispatchEvent(new Event('pointerup', { bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(1);
    });

    it('closes when a press and release both land directly on the backdrop', async () => {
      dialogService.open({ component: DialogContentComponent });
      fixture.detectChanges();
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.gog-dialog__backdrop') as HTMLElement;
      backdrop.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      backdrop.dispatchEvent(new Event('pointerup', { bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(0);
    });

    it('does not close when the press starts on the backdrop but the release lands inside the panel (drag-through)', async () => {
      dialogService.open({ component: DialogContentComponent });
      fixture.detectChanges();
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.gog-dialog__backdrop') as HTMLElement;
      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      backdrop.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      panel.dispatchEvent(new Event('pointerup', { bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(1);
    });

    it('never closes via backdrop when closable is false', async () => {
      dialogService.open({ component: DialogContentComponent, closable: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const backdrop = fixture.nativeElement.querySelector('.gog-dialog__backdrop') as HTMLElement;
      backdrop.dispatchEvent(new Event('pointerdown', { bubbles: true }));
      backdrop.dispatchEvent(new Event('pointerup', { bubbles: true }));
      fixture.detectChanges();

      expect(dialogService.dialogs().length).toBe(1);
    });
  });

  describe('focus trap', () => {
    it('wraps focus from the last focusable element back to the first on Tab', async () => {
      dialogService.open({ component: DialogContentComponent, closable: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      const firstInput = fixture.nativeElement.querySelector('.first-input') as HTMLElement;
      const secondButton = fixture.nativeElement.querySelector('.second-button') as HTMLElement;

      secondButton.focus();
      panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));

      expect(document.activeElement).toBe(firstInput);
    });

    it('wraps focus from the first focusable element back to the last on Shift+Tab', async () => {
      dialogService.open({ component: DialogContentComponent, closable: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      const firstInput = fixture.nativeElement.querySelector('.first-input') as HTMLElement;
      const secondButton = fixture.nativeElement.querySelector('.second-button') as HTMLElement;

      firstInput.focus();
      panel.dispatchEvent(
        new KeyboardEvent('keydown', { key: 'Tab', shiftKey: true, bubbles: true }),
      );

      expect(document.activeElement).toBe(secondButton);
    });

    it('does not trap focus when modal is false', async () => {
      dialogService.open({ component: DialogContentComponent, modal: false });
      fixture.detectChanges();
      await fixture.whenStable();

      const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
      const secondButton = fixture.nativeElement.querySelector('.second-button') as HTMLElement;

      secondButton.focus();
      const event = new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true });
      panel.dispatchEvent(event);

      expect(event.defaultPrevented).toBe(false);
    });
  });

  it('stays open on a backdrop press with closeOnBackdrop off, and still closes on Escape', async () => {
    dialogService.open({
      component: DialogContentComponent,
      title: 'Form',
      height: '200px',
      closeOnBackdrop: false,
    });
    fixture.detectChanges();
    await fixture.whenStable();

    const backdrop = fixture.nativeElement.querySelector('.gog-dialog__backdrop') as HTMLElement;
    const panel = fixture.nativeElement.querySelector('.gog-dialog__panel') as HTMLElement;
    expect(panel.style.height).toBe('200px');
    for (const type of ['pointerdown', 'pointerup']) {
      backdrop.dispatchEvent(new MouseEvent(type, { bubbles: true }));
    }
    expect(dialogService.dialogs()).toHaveLength(1);

    panel.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(dialogService.dialogs()).toHaveLength(0);
  });

  describe('dragging', () => {
    it('moves the dialog when dragging from the header', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'Draggable' });
      fixture.detectChanges();
      await fixture.whenStable();

      const header = fixture.nativeElement.querySelector('.gog-dialog__header') as HTMLElement;
      header.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 10, clientY: 10, button: 0, bubbles: true }),
      );
      document.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 40, clientY: 35, bubbles: true }),
      );

      const dialog = dialogService.dialogs()[0];
      expect(dialog.offsetX).toBe(30);
      expect(dialog.offsetY).toBe(25);

      document.dispatchEvent(new MouseEvent('pointerup', { bubbles: true }));
    });

    it('does not start a drag when the pointer goes down on a header button', async () => {
      dialogService.open({ component: DialogContentComponent, title: 'Draggable' });
      fixture.detectChanges();
      await fixture.whenStable();

      const closeButton = fixture.nativeElement.querySelector('.gog-dialog__close') as HTMLElement;
      closeButton.dispatchEvent(
        new MouseEvent('pointerdown', { clientX: 10, clientY: 10, button: 0, bubbles: true }),
      );
      document.dispatchEvent(
        new MouseEvent('pointermove', { clientX: 40, clientY: 35, bubbles: true }),
      );

      const dialog = dialogService.dialogs()[0];
      expect(dialog.offsetX).toBe(0);
      expect(dialog.offsetY).toBe(0);
    });
  });

  it('opens maximized without a button, and gives the content and the opener the state', async () => {
    const handle = dialogService.open({
      title: 'Report',
      component: InjectingContentComponent,
      data: { label: 'x' },
      maximized: true,
      width: '20rem',
    });
    await fixture.whenStable();
    fixture.detectChanges();
    const root = fixture.nativeElement as HTMLElement;
    const panel = root.querySelector('.gog-dialog__panel') as HTMLElement;
    const header = root.querySelector('.gog-dialog__header') as HTMLElement;
    expect(root.querySelector('.gog-dialog__maximize')).toBeNull();
    expect(handle.maximized()).toBe(true);
    expect(panel.classList).toContain('gog-dialog__panel--maximized');
    expect(header.classList).not.toContain('gog-dialog__header--draggable');

    const move = (type: string, at: number) =>
      new MouseEvent(type, { bubbles: true, clientX: at, clientY: at });
    header.dispatchEvent(move('pointerdown', 0));
    document.dispatchEvent(move('pointermove', 50));
    document.dispatchEvent(move('pointerup', 50));
    expect(dialogService.dialogs()[0].offsetX).toBe(0);

    handle.setMaximized(false);
    fixture.detectChanges();
    expect(panel.style.width).toBe('20rem');
    expect(header.classList).toContain('gog-dialog__header--draggable');
  });
});
