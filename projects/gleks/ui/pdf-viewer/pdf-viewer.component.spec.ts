import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { provideGogConfig } from '@guildofgleks/ui/shared';

import { PDF_ENGINE, type PdfEngine, provideGogPdfViewer, reasonOf } from './pdf-engine';
import type { GogPdfZoom } from './pdf-layout';
import { type GogPdfSource, GogPdfViewerComponent } from './pdf-viewer.component';

@Component({
  imports: [GogPdfViewerComponent],
  template: `<gog-pdf-viewer
    ariaLabel="Contract"
    [src]="src()"
    [hideTools]="hideTools()"
    [(page)]="page"
    [(zoom)]="zoom"
    [(rotation)]="rotation"
    (gogLoad)="loaded.push($event)"
    (gogError)="errors.push($event)"
  />`,
})
class Host {
  readonly src = signal<GogPdfSource | null>('files/contract.pdf');
  readonly hideTools = signal(false);
  readonly page = signal(1);
  readonly zoom = signal<GogPdfZoom>('width');
  readonly rotation = signal(0);
  readonly loaded: number[] = [];
  readonly errors: string[] = [];
}

const named = (name: string, message = name): Error => Object.assign(new Error(message), { name });

/** An engine that opens a document of `pages` pages, the third on its side, and draws nothing. */
function fakeEngine({
  pages = 5,
  version = '4.10.38',
  fail = null as Error | null,
  password = '',
}) {
  const asked: Record<string, unknown>[] = [];
  const destroyed: number[] = [];
  const page = (number: number) => ({
    rotate: 0,
    getViewport: ({ scale }: { scale: number }) => ({
      width: (number === 3 ? 842 : 595) * scale,
      height: (number === 3 ? 595 : 842) * scale,
    }),
    getTextContent: () =>
      Promise.resolve({ items: [{ str: `Page ${number}: the rent`, hasEOL: true }], lang: 'en' }),
  });
  const document = {
    numPages: pages,
    getPage: (number: number) => Promise.resolve(page(number)),
    getData: () => Promise.resolve(new Uint8Array([1])),
    getDestination: () => Promise.resolve([3]),
    getPageIndex: () => Promise.resolve(2),
  };
  class TextLayer {
    readonly textDivs: HTMLElement[] = [];
    constructor(
      private readonly given: {
        textContentSource: { items: { str: string }[] };
        container: HTMLElement;
      },
    ) {}
    render(): Promise<void> {
      for (const { str } of this.given.textContentSource.items) {
        const span = globalThis.document.createElement('span');
        span.textContent = str;
        this.textDivs.push(span);
        this.given.container.append(span);
      }
      return Promise.resolve();
    }
  }
  const engine = {
    version,
    TextLayer,
    GlobalWorkerOptions: { workerSrc: '' },
    getDocument: (options: Record<string, unknown>) => {
      asked.push(options);
      const task = {
        onPassword: null as ((give: (text: string) => void, reason: number) => void) | null,
        destroy: () => Promise.resolve(void destroyed.push(asked.length)),
        promise: new Promise((resolve, reject) => {
          if (fail) return reject(fail);
          if (!password) return resolve(document);
          const ask = (reason: number): void =>
            task.onPassword?.((text) => (text === password ? resolve(document) : ask(2)), reason);
          setTimeout(() => ask(1));
        }),
      };
      return task;
    },
  };
  return { engine: engine as unknown as PdfEngine, asked, destroyed };
}

async function render(options: Parameters<typeof fakeEngine>[0] = {}, providers: unknown[] = []) {
  const fake = fakeEngine(options);
  TestBed.configureTestingModule({
    providers: [
      { provide: PDF_ENGINE, useValue: () => Promise.resolve(fake.engine) },
      ...(providers as []),
    ],
  });
  const fixture = TestBed.createComponent(Host);
  const settle = async (): Promise<void> => {
    for (let i = 0; i < 4; i++) {
      await new Promise((resolve) => setTimeout(resolve, 5));
      await fixture.whenStable();
    }
  };
  await settle();
  const root = fixture.nativeElement as HTMLElement;
  const button = (name: string): HTMLButtonElement =>
    root.querySelector<HTMLButtonElement>(`button[aria-label="${name}"]`)!;
  return { ...fake, host: fixture.componentInstance, root, settle, button };
}

describe('GogPdfViewerComponent', () => {
  // The fake pages have nothing to draw, and jsdom has no canvas.
  beforeEach(() => void vi.spyOn(console, 'error').mockImplementation(() => undefined));
  afterEach(() => vi.restoreAllMocks());

  it('opens an address: a box for every page, each of its own size and with a name', async () => {
    const { host, root, asked } = await render();
    const pages = Array.from(root.querySelectorAll<HTMLElement>('gog-pdf-viewer-page'));

    expect(asked[0]['url']).toBe(new URL('files/contract.pdf', document.baseURI).href);
    expect(host.loaded).toEqual([5]);
    expect(pages).toHaveLength(5);
    expect(pages[2].getAttribute('aria-label')).toBe('Page 3 of 5');
    expect(parseFloat(pages[0].style.width)).toBeCloseTo(595 * (96 / 72), 0);
    expect(parseFloat(pages[2].style.width)).toBeCloseTo(842 * (96 / 72), 0);
  });

  it('never lets the file evaluate anything', async () => {
    const { asked } = await render();
    expect(asked[0]).toMatchObject({ isEvalSupported: false, enableXfa: false });
  });

  it('gives the engine a copy of the bytes', async () => {
    const { host, asked, settle } = await render();
    const bytes = new Uint8Array([37, 80, 68, 70]);
    host.src.set(bytes);
    await settle();

    expect(asked[1]['data']).toEqual(bytes);
    expect(asked[1]['data']).not.toBe(bytes);
  });

  it('closes a document when another one comes, and starts it from the first page', async () => {
    const { host, destroyed, settle, button } = await render();
    button('Next page').click();
    await settle();
    expect(host.page()).toBe(2);

    host.src.set('files/other.pdf');
    await settle();
    expect(destroyed).toHaveLength(1);
    expect(host.loaded).toEqual([5, 5]);
  });

  it('moves by the buttons, stops at the ends, and puts a wrong page right', async () => {
    const { host, settle, button } = await render();
    expect(button('Previous page').disabled).toBe(true);

    host.page.set(99);
    await settle();
    expect(host.page()).toBe(5);
    expect(button('Next page').disabled).toBe(true);
  });

  it('steps the zoom from what the fit came to', async () => {
    const { host, settle, button } = await render();
    button('Zoom in').click();
    await settle();
    expect(host.zoom()).toBe(1.25);
  });

  it('turns the pages by a quarter, and stays on the page', async () => {
    const { host, root, settle, button } = await render();
    host.page.set(2);
    await settle();
    const size = (): number[] => {
      const { width, height } = root.querySelector<HTMLElement>('gog-pdf-viewer-page')!.style;
      return [parseFloat(width), parseFloat(height)];
    };
    const [width, height] = size();

    button('Turn clockwise').click();
    await settle();
    expect(host.rotation()).toBe(90);
    expect(size()).toEqual([height, width]);
    expect(host.page()).toBe(2);

    host.rotation.set(270);
    await settle();
    button('Turn clockwise').click();
    await settle();
    expect(host.rotation()).toBe(0);
  });

  it('asks for a password until it is right', async () => {
    const { host, root, settle } = await render({ password: 'open' });
    const type = async (text: string): Promise<void> => {
      const field = root.querySelector<HTMLInputElement>('input[type="password"]')!;
      field.value = text;
      field.dispatchEvent(new Event('input'));
      await settle();
      root.querySelector('form')!.dispatchEvent(new Event('submit', { cancelable: true }));
      await settle();
    };

    await type('guess');
    expect(root.textContent).toContain('This password is not right');
    await type('open');
    expect(host.loaded).toEqual([5]);
  });

  it('has the text of the pages near the window, in the language of the file', async () => {
    const { root } = await render();
    const text = root.querySelector<HTMLElement>('.gog-pdf-viewer-page__text')!;
    expect(text.textContent).toBe('Page 1: the rent');
    expect(text.lang).toBe('en');
  });

  it('searches from its own row, by the button or Ctrl+F, and says how it went', async () => {
    const { root, settle, button } = await render();
    const press = new KeyboardEvent('keydown', { code: 'KeyF', ctrlKey: true, cancelable: true });
    root.querySelector('gog-pdf-viewer')!.dispatchEvent(press);
    await settle();
    expect(press.defaultPrevented).toBe(true);

    const field = root.querySelector<HTMLInputElement>('[role="search"] input')!;
    const search = async (text: string): Promise<string | undefined> => {
      field.value = text;
      field.dispatchEvent(new Event('input'));
      field.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
      await settle();
      return root.querySelector('[role="search"] [role="status"]')?.textContent?.trim();
    };
    expect(await search('RENT')).toBe('1 of 5');
    expect(await search('RENT')).toBe('2 of 5');
    expect(await search('deposit')).toBe('No matches');

    button('Close the search').click();
    await settle();
    expect(root.querySelector('[role="search"]')).toBeNull();
  });

  it('leaves Ctrl+F to the browser when it has no tools', async () => {
    const { host, root, settle } = await render();
    host.hideTools.set(true);
    await settle();
    const press = new KeyboardEvent('keydown', { code: 'KeyF', ctrlKey: true, cancelable: true });
    root.querySelector('gog-pdf-viewer')!.dispatchEvent(press);
    expect(press.defaultPrevented).toBe(false);
  });

  it('says why a file was not opened', async () => {
    const { host, root } = await render({ fail: named('MissingPDFException') });
    expect(host.errors).toEqual(['network']);
    expect(root.querySelector('[role="alert"]')?.textContent).toContain('could not be loaded');
  });

  it('refuses an engine it is not written for', async () => {
    const { host, asked } = await render({ version: '6.1.0' });
    expect(host.errors).toEqual(['engine']);
    expect(asked).toHaveLength(0);
  });

  it('takes the engine’s files from where the app serves them, and its words from the config', async () => {
    const { engine, root } = await render({}, [
      provideGogPdfViewer({ assetsUrl: '/static/pdf' }),
      provideGogConfig({ labels: { pdfDownload: 'Herunterladen' } }),
    ]);
    expect(engine.GlobalWorkerOptions.workerSrc).toMatch(/\/static\/pdf\/pdf\.worker\.min\.mjs$/);
    expect(root.querySelector('[aria-label="Herunterladen"]')).toBeTruthy();
  });

  it('is only the pages with hideTools, and an empty frame with no src', async () => {
    const { host, root, settle } = await render();
    host.hideTools.set(true);
    host.src.set(null);
    await settle();

    expect(root.querySelector('.gog-pdf-viewer__toolbar')).toBeNull();
    expect(root.querySelector('gog-pdf-viewer-page')).toBeNull();
    expect(root.querySelector('gog-spinner')).toBeNull();
  });
});

describe('the reason a document did not open', () => {
  it.each([
    [named('InvalidPDFException'), 'broken'],
    [named('UnexpectedResponseException'), 'network'],
    [new TypeError('Failed to fetch'), 'network'],
    [
      new Error('Setting up fake worker failed: "Failed to fetch dynamically imported module".'),
      'engine',
    ],
  ])('%s is %s', (error, reason) => expect(reasonOf(error)).toBe(reason));
});
