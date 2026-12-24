#!/usr/bin/env node
/**
 * The consumer install check: the packed tarball, installed into a clean Angular app outside the
 * repository, built, prerendered and opened in a browser — the package the way a consumer gets it.
 *
 * **Why it exists.** `ui-showcase` resolves `@guildofgleks/ui` through a tsconfig path alias onto
 * `dist/gleks/ui`, so it never goes through `node_modules`, the `exports` map, `.npmignore`,
 * `peerDependencies` or the tarball's file list, and specs compile from source. A change that is
 * wrong only in how the package *ships* passes all of them. When this is required, and when it is
 * not, is in `.github/instructions/gleks-ui-library.instructions.md`, "The consumer install check".
 *
 * What it does, and fails on:
 *
 *   1. `npm run build:lib`, then `npm pack` of `dist/gleks/ui` into a scratch directory in the OS
 *      temp dir — never inside the repo, where the root tsconfig's `paths` would hijack resolution.
 *   2. **Against the last published version**, packed from the registry:
 *        - a file the new tarball no longer has fails, unless `--accept-removed-files`;
 *        - an export an entry point no longer has fails unless the top (in-progress) entry of
 *          `CHANGELOG.md` names it — a removal nobody announced is the one that breaks consumers.
 *   3. A fresh SSR app from the workspace's own Angular CLI version (`ng new --ssr`), the tarball
 *      installed with `npm install`, and the package's own `ng-add` schematic run on it — which
 *      must put the baseline stylesheet into `angular.json`.
 *   4. One page per public entry point, from `SMOKE` below, the root one eager and every other one
 *      behind `loadComponent`; `provideGogConfig` sets marker labels once, in the root. The
 *      per-component subpaths (`/button`, `/select`, … — docs/component-entry-points.md) get no page
 *      each: one generated page, `/subpaths`, imports a value from every one of them and the same
 *      name from the root, and must render that all of them are the same object. A subpath with
 *      no value export to test that way fails the check.
 *   5. `ng build` with prerendering. An error fails; so does a warning that names the package. Each
 *      secondary entry point's lazy load must be at least its `minLazyBytes` — the 21.13.0 shape
 *      of this bug was a 442-byte chunk that left the whole component in the initial bundle. The
 *      lazy load is the page's own chunk plus the lazy chunks it imports: code two lazy pages share
 *      goes to a chunk of its own, which is still lazy (21.20.0's `/mask` page, 673 bytes alone).
 *   6. The prerendered HTML of each page must carry its expected marker labels, which is what proves
 *      the root's `GOG_CONFIG` reaches components from other entry points (two copies of the token
 *      would render the defaults instead).
 *   7. The app's own SSR server, driven by Playwright through the installed Chrome: every page loaded
 *      directly must hydrate with no console error and no page error; navigating from the first
 *      page to each lazy one must fetch a new script; and each page's `interact` step must pass.
 *
 * Slow on purpose — `ng new` installs a whole app — so it is not a CI step and not something to
 * run per commit. About three to five minutes.
 *
 *   node scripts/check-install.mjs [--keep] [--no-build] [--baseline <version>] [--accept-removed-files]
 *
 * `--keep` leaves the scratch directory in place (it is kept anyway when the check fails).
 */

import { spawn, spawnSync } from 'node:child_process';
import {
  existsSync,
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

import { chromium } from 'playwright';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const distDir = path.join(rootDir, 'dist/gleks/ui');
const PACKAGE = '@guildofgleks/ui';
const APP = 'install-check';

const args = process.argv.slice(2);
const flag = (name) => args.includes(name);
const option = (name) => {
  const i = args.indexOf(name);
  return i === -1 ? undefined : args[i + 1];
};

/** Labels no component ships by default, so finding one in the HTML proves the config reached it. */
const LABELS = {
  total: 'CHECK-TOTAL',
  today: 'CHECK-TODAY',
  closeDialog: 'CHECK-CLOSE',
};

/**
 * One page per public entry point. `imports` are named per module path; `components` is what the
 * template uses (an unused entry in `imports: []` is a compiler warning); `template` is the page;
 * `expectHtml` must appear in its prerendered HTML; `interact` runs against the live page;
 * `notInitial` is text that must be in a lazy chunk and in no initial one, for code loaded by a
 * dynamic import from initial code, which `minLazyBytes` cannot see.
 * Entry points in `INTERNAL` are not public and get no page.
 */
const INTERNAL = new Set([
  `${PACKAGE}/shared`,
  `${PACKAGE}/shared/date`,
  `${PACKAGE}/shared/dropdown`,
  `${PACKAGE}/shared/glyphs`,
  `${PACKAGE}/shared/tree`,
  `${PACKAGE}/shared/virtual`,
]);
const SMOKE = {
  [PACKAGE]: {
    // `ButtonComponent` is the deprecated alias of `GogButtonComponent` (until 22.0.0): a
    // consumer's compiler must still resolve it to the component through the published typings.
    imports: { [PACKAGE]: ['ButtonComponent', 'GogIconComponent'] },
    components: ['ButtonComponent', 'GogIconComponent'],
    template: `<gog-button>Root</gog-button><gog-icon name="check" />`,
    expectHtml: [],
  },
  [`${PACKAGE}/table`]: {
    imports: { [`${PACKAGE}/table`]: ['GogColumn', 'GogTableComponent'] },
    components: ['GogColumn', 'GogTableComponent'],
    fields: `protected readonly rows = [{ name: 'a' }, { name: 'b' }, { name: 'c' }];`,
    template: `<gog-table [value]="rows" [showTotal]="true" [pageSize]="2">
      <gog-column field="name" header="Name" />
    </gog-table>`,
    expectHtml: [LABELS.total],
    minLazyBytes: 2048,
  },
  [`${PACKAGE}/datepicker`]: {
    imports: { [`${PACKAGE}/datepicker`]: ['GogCalendarComponent', 'GogDatepickerComponent'] },
    components: ['GogCalendarComponent', 'GogDatepickerComponent'],
    template: `<gog-calendar /><gog-datepicker label="When" />`,
    expectHtml: [LABELS.today],
    minLazyBytes: 2048,
  },
  [`${PACKAGE}/dialog`]: {
    imports: {
      [PACKAGE]: ['GogButtonComponent'],
      // `DialogComponent` is the deprecated alias, kept here on purpose beside the root page's
      // `ButtonComponent`: one alias through the root's `export *`, one through a subpath's
      // named re-export, both resolved by a consumer's AOT compiler from the published typings.
      [`${PACKAGE}/dialog`]: ['GogConfirmationDialogComponent', 'DialogComponent', 'DialogService'],
    },
    components: ['GogButtonComponent', 'DialogComponent'],
    inject: `private readonly dialogs = inject(DialogService);`,
    fields: `protected open(): void {
    this.dialogs.open({
      title: 'Check',
      component: GogConfirmationDialogComponent,
      data: { title: 'Check', description: 'Opened from the dialog entry point.', confirmText: 'Yes' },
    });
  }`,
    template: `<gog-button id="open" (gogClick)="open()">Open</gog-button><gog-dynamic-dialog />`,
    expectHtml: [],
    minLazyBytes: 1024,
    async interact(page) {
      await page.click('#open button, #open');
      await page.waitForSelector(`[aria-label="${LABELS.closeDialog}"]`, { timeout: 5000 });
    },
  },
  // It renders through the outlet of another entry point: one `DialogService` has to reach both.
  [`${PACKAGE}/drawer`]: {
    imports: {
      [PACKAGE]: ['GogButtonComponent'],
      [`${PACKAGE}/dialog`]: ['GogDynamicDialogComponent'],
      [`${PACKAGE}/drawer`]: ['GogDrawerComponent'],
    },
    components: ['GogButtonComponent', 'GogDynamicDialogComponent', 'GogDrawerComponent'],
    fields: `protected isOpen = false;`,
    template: `<gog-button id="open" (gogClick)="isOpen = true">Open</gog-button>
      <gog-drawer [(open)]="isOpen" title="Check"><p>Drawer</p></gog-drawer><gog-dynamic-dialog />`,
    expectHtml: [],
    minLazyBytes: 1024,
    async interact(page) {
      await page.click('#open button, #open');
      await page.waitForSelector('[data-side="end"] [role="dialog"]', { timeout: 5000 });
      await page.click(`[aria-label="${LABELS.closeDialog}"]`);
      await page.waitForSelector('[role="dialog"]', { state: 'detached', timeout: 5000 });
    },
  },
  // The root does not export these names, so the generated `/subpaths` page cannot compare them.
  [`${PACKAGE}/primeng-compat`]: {
    imports: {
      [PACKAGE]: ['GogButtonComponent', 'GogToastContainerComponent'],
      [`${PACKAGE}/primeng-compat`]: ['MessageService'],
    },
    components: ['GogButtonComponent', 'GogToastContainerComponent'],
    inject: `private readonly messages = inject(MessageService);`,
    fields: `protected add(): void {
    this.messages.add({ severity: 'success', summary: 'Compat', detail: 'Shown', sticky: true });
  }`,
    template: `<gog-button id="add" (gogClick)="add()">Add</gog-button><gog-toast-container />`,
    expectHtml: [],
    async interact(page) {
      await page.click('#add button, #add');
      await page.waitForSelector('.gog-toast__title', { timeout: 5000 });
    },
  },
  // A fixed week in a fixed zone: the page is prerendered at build time and hydrated later, so a
  // scheduler drawn around "now" in the machine's zone would hydrate a different week.
  [`${PACKAGE}/scheduler`]: {
    imports: { [`${PACKAGE}/scheduler`]: ['GogSchedulerComponent'] },
    components: ['GogSchedulerComponent'],
    fields: `protected readonly day = new Date(Date.UTC(2026, 0, 14, 12));
  protected readonly events = [
    { title: 'Check event', start: new Date(Date.UTC(2026, 0, 14, 9)), end: new Date(Date.UTC(2026, 0, 14, 10)) },
  ];`,
    template: `<gog-scheduler view="week" timeZone="UTC" [date]="day" [events]="events" />`,
    expectHtml: [LABELS.today, 'Check event'],
    minLazyBytes: 2048,
    async interact(page) {
      await page.click('.gog-scheduler__event');
      await page.waitForSelector('.gog-scheduler__event:focus', { timeout: 5000 });
    },
  },
  // Fixed dates; "today" is drawn after hydration only, so the prerendered page never goes stale.
  [`${PACKAGE}/gantt`]: {
    imports: { [`${PACKAGE}/gantt`]: ['GogGanttComponent', 'GogGanttColumnComponent'] },
    components: ['GogGanttComponent', 'GogGanttColumnComponent'],
    fields: `protected readonly tasks = [
    { id: 1, title: 'Check parent' },
    { id: 2, parent: 1, title: 'Check task', start: '2026-01-12', end: '2026-01-16', lead: 'Check lead' },
  ];`,
    template: `<gog-gantt ariaLabel="Plan" [tasks]="tasks"><gog-gantt-column field="lead" header="Lead" /></gog-gantt>`,
    expectHtml: ['Check task', 'Check lead', 'January 2026'],
    minLazyBytes: 2048,
    async interact(page) {
      await page.click('.gog-gantt__toggle');
      await page.waitForFunction(() => document.querySelectorAll('.gog-gantt__row').length === 1, {
        timeout: 5000,
      });
    },
  },
  [`${PACKAGE}/chart`]: {
    imports: { [`${PACKAGE}/chart`]: ['GogChartComponent', 'GogChartSeriesComponent'] },
    components: ['GogChartComponent', 'GogChartSeriesComponent'],
    fields: `protected readonly rows = [{ name: 'Check row', count: 1234 }, { name: 'Check other', count: 7 }];`,
    template: `<gog-chart ariaLabel="Check chart" [data]="rows"><gog-chart-series value="count" label="Count" /></gog-chart>`,
    expectHtml: ['Check row', '1,234', 'gog-chart-bars__bar'],
    minLazyBytes: 2048,
    async interact(page) {
      await page.focus('.gog-chart__plot');
      await page.waitForSelector('.gog-chart__tooltip', { timeout: 5000 });
    },
  },
  // The engine is the app's own dependency, and its worker a file the app serves: both come from the
  // package's `pdf-viewer` schematic, run on the app before the build.
  [`${PACKAGE}/pdf-viewer`]: {
    imports: { [`${PACKAGE}/pdf-viewer`]: ['GogPdfViewerComponent'] },
    components: ['GogPdfViewerComponent'],
    fields: `protected readonly file = new TextEncoder().encode(${JSON.stringify(smokePdf())});`,
    template: `<gog-pdf-viewer ariaLabel="Check document" [src]="file" />`,
    expectHtml: ['Check document', 'gog-pdf-viewer__toolbar'],
    minLazyBytes: 2048,
    notInitial: ['Setting up fake worker failed'],
    async interact(page) {
      await page.waitForSelector('.gog-pdf-viewer-page__canvas', { timeout: 10000 });
      await page.click('.gog-pdf-viewer__count');
      await page.click('[aria-label="Search the document"]');
      await page.type('[role="search"] input', 'RENT');
      await page.waitForSelector('.gog-pdf-viewer-page__match--current', { timeout: 5000 });
    },
  },
  // A built-in no library component renders comes from `/shared/glyphs`, loaded by `gog-icon` with a
  // dynamic import (docs/icon-entry-point.md). The page imports only `/icon`: the glyph must still
  // be in the prerendered HTML (the server waits for the chunk), survive hydration with no console
  // error, and the glyph's markup must sit in a lazy chunk and in no initial one. The page's own
  // chunk is tiny and says nothing: the catalogue is imported from `gog-icon`, which is initial.
  [`${PACKAGE}/icons`]: {
    imports: { [`${PACKAGE}/icon`]: ['GogIconComponent'] },
    components: ['GogIconComponent'],
    template: `<gog-icon id="lazy-glyph" name="home" /><gog-icon name="check" />`,
    expectHtml: ['lucide-house', 'lucide-check'],
    notInitial: ['lucide-house'],
    async interact(page) {
      await page.waitForSelector('#lazy-glyph svg.lucide-house', { timeout: 5000 });
    },
  },
  // The directive on a native input and the field's own mask, typed into after hydration: the
  // engine, the controller and the field's import of `/mask` all have to arrive in the lazy chunk.
  [`${PACKAGE}/mask`]: {
    imports: {
      [`${PACKAGE}/mask`]: ['GogMaskDirective', 'formatMask'],
      [`${PACKAGE}/inputfield`]: ['GogInputfieldComponent'],
    },
    components: ['GogMaskDirective', 'GogInputfieldComponent'],
    fields: `protected readonly formatted = formatMask('380501234567', '+00 (000) 000-00-00');`,
    template: `<p>{{ formatted }}</p>
    <input id="native" aria-label="Phone" gogMask="+00 (000) 000-00-00" />
    <gog-inputfield id="field" label="Code" mask="000-000" />`,
    expectHtml: ['+38 (050) 123-45-67'],
    minLazyBytes: 1024,
    async interact(page) {
      await page.type('#native', '380501234567');
      await page.type('#field input', '123456');
      const values = await page.evaluate(() => [
        document.querySelector('#native').value,
        document.querySelector('#field input').value,
      ]);
      if (values[0] !== '+38 (050) 123-45-67' || values[1] !== '123-456') {
        throw new Error(`masked values after typing: ${JSON.stringify(values)}`);
      }
    },
  },
};

/** One page with the text "Check rent". */
function smokePdf() {
  const text = 'BT /F1 24 Tf 40 100 Td (Check rent) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Count 1 /Kids [5 0 R] >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 300 200] /Contents 4 0 R /Resources << /Font << /F1 3 0 R >> >> >>',
  ];
  let file = '%PDF-1.7\n';
  const starts = objects.map((body, i) => {
    const start = file.length;
    file += `${i + 1} 0 obj\n${body}\nendobj\n`;
    return `${String(start).padStart(10, '0')} 00000 n \n`;
  });
  const table = file.length;
  const size = objects.length + 1;
  file += `xref\n0 ${size}\n0000000000 65535 f \n${starts.join('')}`;
  return `${file}trailer << /Size ${size} /Root 1 0 R >>\nstartxref\n${table}\n%%EOF`;
}

const problems = [];
const notes = [];
const step = (text) => console.log(`\n▸ ${text}`);

function run(command, commandArgs, { cwd = rootDir, timeoutMs = 600_000, allowFail = false } = {}) {
  // One command string rather than an argument array: `npm`/`npx` are `.cmd` shims on Windows and
  // need a shell, and Node deprecates handing an array to a shell (DEP0190) because it does not
  // quote. Nothing here passes an argument with a space except a path, which is quoted below.
  const line = [command, ...commandArgs.map((a) => (/\s/.test(a) ? `"${a}"` : a))].join(' ');
  const result = spawnSync(line, {
    cwd,
    encoding: 'utf8',
    shell: true,
    timeout: timeoutMs,
    maxBuffer: 64 * 1024 * 1024,
    env: { ...process.env, NG_CLI_ANALYTICS: 'false', CI: 'true' },
  });
  const strip = (text) => (text ?? '').replace(/\x1b\[[0-9;]*m/g, '');
  const output = `${strip(result.stdout)}${strip(result.stderr)}`;
  if (result.status !== 0 && !allowFail) {
    throw new Error(
      `${command} ${commandArgs.join(' ')} exited ${result.status}\n${output.slice(-4000)}`,
    );
  }
  // `stdout` on its own as well: `npm pack` prints the file name there and its notices on stderr.
  return { status: result.status, output, stdout: strip(result.stdout) };
}

/** Every entry in a `.tgz`, name → contents, with npm's `package/` prefix removed. */
function readTarball(file) {
  const data = gunzipSync(readFileSync(file));
  const entries = new Map();
  let offset = 0;
  let paxPath = null;
  while (offset + 512 <= data.length) {
    const header = data.subarray(offset, offset + 512);
    if (header.every((byte) => byte === 0)) break;
    const field = (start, length) =>
      header
        .subarray(start, start + length)
        .toString('utf8')
        .replace(/\0.*$/s, '');
    const size = parseInt(field(124, 12).trim() || '0', 8);
    const type = field(156, 1);
    const prefix = field(345, 155);
    const body = data.subarray(offset + 512, offset + 512 + size);
    if (type === 'x') {
      const match = body.toString('utf8').match(/\d+ path=([^\n]*)\n/);
      paxPath = match ? match[1] : null;
    } else if (type === '0' || type === '') {
      const name = paxPath ?? (prefix ? `${prefix}/${field(0, 100)}` : field(0, 100));
      entries.set(name.replace(/^package\//, ''), Buffer.from(body));
      paxPath = null;
    }
    offset += 512 + Math.ceil(size / 512) * 512;
  }
  return entries;
}

/** Public entry points of a packed package: module path → the text of its bundled `.d.ts`. */
function entryPoints(entries) {
  const manifest = JSON.parse(entries.get('package.json').toString('utf8'));
  const found = new Map();
  for (const [key, target] of Object.entries(manifest.exports ?? {})) {
    if (!target?.types) continue;
    const specifier = key === '.' ? PACKAGE : `${PACKAGE}/${key.slice(2)}`;
    const types = entries.get(target.types.replace(/^\.\//, ''));
    found.set(specifier, types ? types.toString('utf8') : '');
  }
  return found;
}

/**
 * Every name an entry point exports, following its `export * from '<package path>'` lines into the
 * other entry points: since the root became nothing but those lines, its own `.d.ts` names nothing
 * (docs/component-entry-points.md), and reading it alone reported every root export as removed.
 */
function resolvedNames(specifier, apis, seen = new Set()) {
  if (seen.has(specifier)) return new Set();
  seen.add(specifier);
  const dts = apis.get(specifier) ?? '';
  const names = exportedNames(dts);
  for (const match of dts.matchAll(/^export\s+\*\s+from\s+'([^']+)'/gm)) {
    for (const name of resolvedNames(match[1], apis, seen)) names.add(name);
  }
  return names;
}

/** Every name a bundled `.d.ts` exports, values and types alike. */
function exportedNames(dts) {
  const names = new Set();
  for (const match of dts.matchAll(/^export\s+(?:type\s+)?\{([^}]*)\}/gm)) {
    for (const raw of match[1].split(',')) {
      const name = raw
        .trim()
        .replace(/^type\s+/, '')
        .split(/\s+as\s+/)
        .pop()
        ?.trim();
      if (name) names.add(name);
    }
  }
  return names;
}

/** The generated page's key: not an entry point, a page covering the per-component subpaths. */
const SUBPATHS = `${PACKAGE}/subpaths`;

/**
 * One page for every public entry point without a hand-written `SMOKE` page — the per-component
 * subpaths. From each it imports one value (a component, directive, service, function or
 * constant: a `.d.ts` export list does not say which names are values, so the pick is by spelling,
 * and a wrong pick fails the app's own build), imports the same name from the root, and renders
 * how many of the pairs are the same object. Equal means the subpath resolves through the
 * `exports` map and the root's `export *` reaches that one declaration rather than a second copy.
 */
function subpathsPage(specifiers, apis) {
  if (specifiers.length === 0) return null;
  const isValue = (name) =>
    /(Component|Directive|Service)$/.test(name) || /^[a-z]/.test(name) || /^[A-Z_]+$/.test(name);
  const imports = {};
  const rootNames = [];
  const pairs = [];
  specifiers.forEach((specifier, i) => {
    const name = [...exportedNames(apis.get(specifier) ?? '')].sort().find(isValue);
    // No value to compare: left out here, so the [no-smoke-page] check names it.
    if (!name) return;
    imports[specifier] = [`${name} as s${i}`];
    rootNames.push(`${name} as r${i}`);
    pairs.push(`[s${i}, r${i}]`);
  });
  imports[PACKAGE] = rootNames;
  const marker = `subpaths identical: ${pairs.length}/${pairs.length}`;
  return {
    imports,
    components: [],
    fields: `protected readonly same = ([${pairs.join(', ')}] as unknown[][]).filter(([a, b]) => a === b).length;`,
    template: `<p>subpaths identical: {{ same }}/${pairs.length}</p>`,
    expectHtml: [marker],
    expectProblem: (html) =>
      `[subpaths] the generated page did not render "${marker}" — ` +
      `${html.match(/subpaths identical: \d+\/\d+/)?.[0] ?? 'no count at all'}: a subpath and the root ` +
      `export different objects for one name, or a subpath did not resolve`,
  };
}

function topChangelogEntry() {
  const changelog = readFileSync(path.join(rootDir, 'projects/gleks/ui/CHANGELOG.md'), 'utf8');
  const start = changelog.indexOf('\n## [');
  const next = changelog.indexOf('\n## [', start + 1);
  return changelog.slice(start, next === -1 ? undefined : next);
}

function compareWithBaseline(scratch, newEntries) {
  const baseline = option('--baseline') ?? run('npm', ['view', PACKAGE, 'version']).stdout.trim();
  step(`Comparing with the published ${PACKAGE}@${baseline}`);
  // Its own directory, and this is not tidiness: until the version is bumped the local tarball has
  // the published one's file name, and packing the baseline beside it silently replaced it — the
  // first run of this check installed the published package and reported on that instead.
  const baselineDir = path.join(scratch, 'baseline');
  mkdirSync(baselineDir, { recursive: true });
  const packed = run('npm', ['pack', `${PACKAGE}@${baseline}`, '--pack-destination', baselineDir], {
    cwd: baselineDir,
  });
  const baselineFile = path.join(baselineDir, packed.stdout.trim().split(/\r?\n/).pop());
  const oldEntries = readTarball(baselineFile);

  const removedFiles = [...oldEntries.keys()].filter((name) => !newEntries.has(name));
  const addedFiles = [...newEntries.keys()].filter((name) => !oldEntries.has(name));
  notes.push(
    `files: ${oldEntries.size} in ${baseline}, ${newEntries.size} now (+${addedFiles.length} / -${removedFiles.length})`,
  );
  if (removedFiles.length > 0 && !flag('--accept-removed-files')) {
    problems.push(
      `[removed-files] ${removedFiles.length} file(s) the published ${baseline} has and this tarball does not:\n` +
        removedFiles.map((f) => `      ${f}`).join('\n') +
        `\n      if every one is intended, re-run with --accept-removed-files`,
    );
  }

  const changelog = topChangelogEntry();
  const oldApi = entryPoints(oldEntries);
  const newApi = entryPoints(newEntries);
  for (const specifier of oldApi.keys()) {
    // An internal entry point is not API: what moves between `shared` and its nested units breaks
    // nobody who keeps to the public paths.
    if (INTERNAL.has(specifier)) continue;
    const before = resolvedNames(specifier, oldApi);
    const after = resolvedNames(specifier, newApi);
    const removed = [...before].filter((name) => !after.has(name));
    const added = [...after].filter((name) => !before.has(name));
    if (removed.length || added.length) {
      notes.push(
        `${specifier}: +${added.length} / -${removed.length} export(s)${removed.length ? ` (removed: ${removed.join(', ')})` : ''}`,
      );
    }
    const unannounced = removed.filter((name) => !changelog.includes(name));
    if (unannounced.length > 0) {
      problems.push(
        `[unannounced-removal] ${specifier} no longer exports ${unannounced.join(', ')}\n` +
          `      and the top CHANGELOG.md entry does not name them — a consumer's build breaks on this`,
      );
    }
  }
  for (const specifier of newApi.keys()) {
    if (!oldApi.has(specifier)) notes.push(`${specifier}: new entry point`);
  }
}

function writeApp(appDir, specifiers) {
  const src = path.join(appDir, 'src/app');
  const pages = [];
  for (const specifier of specifiers) {
    const smoke = SMOKE[specifier];
    const slug = specifier === PACKAGE ? 'root' : specifier.slice(PACKAGE.length + 1);
    const className = `Page${slug.replace(/(?:^|-)(.)/g, (_, letter) => letter.toUpperCase())}`;
    const importLines = Object.entries(smoke.imports)
      .map(([from, names]) => `import { ${names.join(', ')} } from '${from}';`)
      .join('\n');
    writeFileSync(
      path.join(src, `ep-${slug}.ts`),
      `import { Component${smoke.inject ? ', inject' : ''} } from '@angular/core';
${importLines}

@Component({
  selector: 'app-ep-${slug}',
  imports: [${smoke.components.join(', ')}],
  template: \`${smoke.template}\`,
})
export class ${className} {
  ${smoke.inject ?? ''}
  ${smoke.fields ?? ''}
}
`,
    );
    pages.push({ specifier, slug, className, smoke });
  }

  const routes = pages
    .map((p) =>
      p.specifier === PACKAGE
        ? `  { path: '', loadComponent: () => import('./ep-root').then((m) => m.${p.className}) },`
        : `  { path: '${p.slug}', loadComponent: () => import('./ep-${p.slug}').then((m) => m.${p.className}) },`,
    )
    .join('\n');
  writeFileSync(
    path.join(src, 'app.routes.ts'),
    `import { Routes } from '@angular/router';\n\nexport const routes: Routes = [\n${routes}\n];\n`,
  );
  writeFileSync(
    path.join(src, 'app.ts'),
    `import { Component } from '@angular/core';
import { RouterLink, RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterLink, RouterOutlet],
  template: \`<nav>${pages.map((p) => `<a id="nav-${p.slug}" routerLink="/${p.specifier === PACKAGE ? '' : p.slug}">${p.slug}</a>`).join(' ')}</nav><router-outlet />\`,
})
export class App {}
`,
  );
  writeFileSync(
    path.join(src, 'app.config.ts'),
    `import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideClientHydration, withEventReplay } from '@angular/platform-browser';
import { provideGogConfig } from '${PACKAGE}';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideClientHydration(withEventReplay()),
    provideGogConfig({ labels: ${JSON.stringify(LABELS)} }),
  ],
};
`,
  );
  for (const leftover of ['app.html', 'app.css', 'app.spec.ts'])
    rmSync(path.join(src, leftover), { force: true });
  return pages;
}

/**
 * The browser build's lazy chunks, estimated transfer bytes each: `byName` for the named ones
 * (`ep-mask`), `byFile` for every one, the unnamed shared chunks included.
 */
function lazyChunkSizes(buildOutput) {
  const byName = new Map();
  const byFile = new Map();
  const lazy = (buildOutput.split('Lazy chunk files')[1] ?? '').split(/\r?\n\r?\n/)[0];
  for (const line of lazy.split(/\r?\n/)) {
    const match = line.match(/^(\S+\.js)\s+\|\s+(\S+)\s+\|[^|]*\|\s+([\d.]+)\s+(bytes|kB|MB)/);
    if (!match) continue;
    const factor = { bytes: 1, kB: 1000, MB: 1_000_000 }[match[4]];
    const bytes = Math.round(parseFloat(match[3]) * factor);
    byFile.set(match[1], { name: match[2], bytes });
    if (match[2] !== '-') byName.set(match[2], match[1]);
  }
  return { byName, byFile };
}

/**
 * What navigating to a lazy page loads that the initial bundle did not: its own chunk plus every
 * lazy chunk it imports statically, transitively. A page's own chunk alone undercounts whenever
 * the bundler moves code two lazy pages share into a chunk of its own — still lazy, and still
 * fetched by that navigation. Initial chunks are not in `byFile`, so they are never counted.
 */
function lazyWeight(browserDir, file, byFile) {
  return [...staticLazyChunks(browserDir, file, byFile)].reduce(
    (sum, name) => sum + byFile.get(name).bytes,
    0,
  );
}

/** `file` and every lazy chunk it imports statically, `import './x'` for side effects included. */
function staticLazyChunks(browserDir, file, byFile) {
  const seen = new Set();
  const visit = (name) => {
    if (seen.has(name) || !byFile.has(name)) return;
    seen.add(name);
    const source = readFileSync(path.join(browserDir, name), 'utf8');
    for (const [, imported] of source.matchAll(/(?:from|import)\s*"\.\/(chunk-[\w-]+\.js)"/g))
      visit(imported);
  };
  visit(file);
  return seen;
}

async function waitForServer(url, timeoutMs = 30_000) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    try {
      const response = await fetch(url);
      if (response.ok) return;
    } catch {
      // not up yet
    }
    await new Promise((resolve) => setTimeout(resolve, 300));
  }
  throw new Error(`the app's SSR server did not answer at ${url}`);
}

async function checkInBrowser(appDir, pages) {
  const port = 4700 + Math.floor(Math.random() * 200);
  const base = `http://localhost:${port}`;
  const server = spawn(process.execPath, [path.join(appDir, `dist/${APP}/server/server.mjs`)], {
    cwd: appDir,
    env: { ...process.env, PORT: String(port) },
    stdio: 'ignore',
  });
  const browser = await chromium.launch({ channel: 'chrome' });
  try {
    await waitForServer(`${base}/`);
    for (const page of pages) {
      const route = page.specifier === PACKAGE ? '/' : `/${page.slug}`;
      const context = await browser.newContext();
      const tab = await context.newPage();
      const errors = [];
      tab.on('console', (msg) => {
        if (msg.type() === 'error') errors.push(msg.text());
      });
      tab.on('pageerror', (error) => errors.push(error.message));

      await tab.goto(`${base}${route}`, { waitUntil: 'networkidle' });
      const hydrated = await tab.evaluate(() => document.querySelector('[ng-version]') !== null);
      if (!hydrated) problems.push(`[browser] ${route} did not bootstrap (no [ng-version])`);
      if (page.smoke.interact) {
        try {
          await page.smoke.interact(tab);
        } catch (error) {
          problems.push(`[browser] ${route} interaction failed: ${error.message.split('\n')[0]}`);
        }
      }

      if (page.specifier !== PACKAGE) {
        await tab.goto(`${base}/`, { waitUntil: 'networkidle' });
        const scripts = [];
        tab.on('request', (request) => {
          if (request.url().endsWith('.js')) scripts.push(request.url());
        });
        await tab.click(`#nav-${page.slug}`);
        await tab.waitForLoadState('networkidle');
        if (scripts.length === 0) {
          problems.push(
            `[not-lazy] navigating to ${route} fetched no script — its code is already in the initial bundle`,
          );
        }
      }

      if (errors.length > 0) {
        problems.push(
          `[browser] ${route} logged ${errors.length} error(s):\n` +
            errors.map((e) => `      ${e.slice(0, 200)}`).join('\n'),
        );
      }
      await context.close();
    }
  } finally {
    await browser.close();
    server.kill();
  }
}

async function main() {
  const scratch = mkdtempSync(path.join(os.tmpdir(), 'gog-install-check-'));
  console.log(`Scratch directory: ${scratch}`);
  let keep = flag('--keep');

  try {
    if (!flag('--no-build')) {
      step('Building the library');
      run('npm', ['run', 'build:lib'], { timeoutMs: 300_000 });
    }

    step('Packing dist/gleks/ui');
    const localDir = path.join(scratch, 'local');
    mkdirSync(localDir, { recursive: true });
    const packed = run('npm', ['pack', '--pack-destination', localDir], { cwd: distDir });
    const tarball = path.join(localDir, packed.stdout.trim().split(/\r?\n/).pop());
    const newEntries = readTarball(tarball);
    notes.push(`tarball: ${path.basename(tarball)}, ${newEntries.size} file(s)`);

    compareWithBaseline(scratch, newEntries);

    const newApis = entryPoints(newEntries);
    let specifiers = [...newApis.keys()].filter((s) => !INTERNAL.has(s));
    const subpaths = subpathsPage(
      specifiers.filter((s) => !SMOKE[s]),
      newApis,
    );
    if (subpaths) {
      SMOKE[SUBPATHS] = subpaths;
      specifiers = [...specifiers, SUBPATHS];
    }
    const generated = new Set(subpaths ? Object.keys(subpaths.imports) : []);
    const missing = specifiers.filter((s) => !SMOKE[s] && !generated.has(s));
    if (missing.length > 0) {
      problems.push(
        `[no-smoke-page] ${missing.join(', ')} ${missing.length === 1 ? 'is a public entry point' : 'are public entry points'} ` +
          `with no page in scripts/check-install.mjs's SMOKE — add one, or list it in INTERNAL`,
      );
    }
    const covered = specifiers.filter((s) => SMOKE[s]);

    const cliVersion = JSON.parse(
      readFileSync(path.join(rootDir, 'node_modules/@angular/cli/package.json'), 'utf8'),
    ).version;
    step(
      `Generating a clean SSR app with @angular/cli@${cliVersion} (installs dependencies — the slow part)`,
    );
    run(
      'npx',
      [
        '-y',
        `@angular/cli@${cliVersion}`,
        'new',
        APP,
        '--ssr',
        '--defaults',
        '--skip-git',
        '--style=css',
        '--skip-tests',
        '--zoneless',
      ],
      {
        cwd: scratch,
        timeoutMs: 600_000,
      },
    );
    const appDir = path.join(scratch, APP);

    step('Installing the tarball and running its ng-add schematic');
    run('npm', ['install', tarball], { cwd: appDir, timeoutMs: 300_000 });
    run('npx', ['ng', 'generate', `${PACKAGE}:ng-add`], { cwd: appDir, timeoutMs: 120_000 });
    const workspace = JSON.parse(readFileSync(path.join(appDir, 'angular.json'), 'utf8'));
    const styles = workspace.projects[APP].architect.build.options.styles ?? [];
    if (!styles.includes(`node_modules/${PACKAGE}/styles/index.css`)) {
      problems.push(
        `[ng-add] the schematic did not add the baseline stylesheet to angular.json (styles: ${JSON.stringify(styles)})`,
      );
    }

    step("Running the package's pdf-viewer schematic, which installs the engine");
    run('npx', ['ng', 'generate', `${PACKAGE}:pdf-viewer`], { cwd: appDir, timeoutMs: 300_000 });
    const withEngine = JSON.parse(readFileSync(path.join(appDir, 'angular.json'), 'utf8'));
    const assets = withEngine.projects[APP].architect.build.options.assets ?? [];
    if (!assets.some((asset) => asset.glob === 'pdf.worker.min.mjs')) {
      problems.push(
        `[pdf-viewer] the schematic did not add the worker to angular.json (assets: ${JSON.stringify(assets)})`,
      );
    }
    if (!existsSync(path.join(appDir, 'node_modules/pdfjs-dist/package.json'))) {
      problems.push('[pdf-viewer] the schematic did not install pdfjs-dist');
    }

    const pages = writeApp(appDir, covered);

    step('Building and prerendering the app');
    // `--verbose`, because the CLI lists only the 15 largest lazy chunks otherwise ("...and 3 more
    // lazy chunks files"), and a small page past the 15th looked like a page with no lazy chunk.
    const build = run('npx', ['ng', 'build', '--verbose'], {
      cwd: appDir,
      timeoutMs: 600_000,
      allowFail: true,
    });
    writeFileSync(path.join(scratch, 'build.log'), build.output);
    if (build.status !== 0) {
      problems.push(
        `[build] ng build exited ${build.status}:\n${build.output
          .split('\n')
          .filter((l) => /ERROR|error TS/.test(l))
          .slice(0, 10)
          .join('\n')}`,
      );
      throw new Error('build failed');
    }
    for (const line of build.output.split(/\r?\n/)) {
      if (/\[WARNING\]/.test(line) && line.includes(PACKAGE))
        problems.push(`[build-warning] ${line.trim()}`);
    }
    const initial = build.output.match(/Initial total\s+\|\s+\S+ \S+\s+\|\s+([\d.]+ \S+)/);
    if (initial) notes.push(`initial bundle, estimated transfer: ${initial[1]}`);

    const lazy = lazyChunkSizes(build.output);
    const browserDir = path.join(appDir, `dist/${APP}/browser`);
    for (const page of pages) {
      if (page.specifier === PACKAGE) continue;
      const file = lazy.byName.get(`ep-${page.slug}`);
      const bytes = file === undefined ? undefined : lazyWeight(browserDir, file, lazy.byFile);
      notes.push(`lazy load for ${page.specifier}: ${bytes ?? '?'} bytes`);
      if (bytes === undefined) {
        problems.push(`[not-lazy] no lazy chunk named ep-${page.slug} in the build output`);
      }
      // Code a page loads with a dynamic import from the *initial* bundle is not in the page's
      // chunk graph at all, so its weight cannot prove it lazy. `notInitial` names text that must
      // be in some lazy chunk and in no initial one.
      // The first page is a lazy route too, so what its chunk imports statically is in the first load
      // although the CLI lists it as lazy. The whole icon catalogue was, from 21.21.0 to 21.23.1.
      const firstLoad = staticLazyChunks(browserDir, lazy.byName.get('ep-root'), lazy.byFile);
      for (const marker of page.smoke.notInitial ?? []) {
        const js = readdirSync(browserDir).filter((name) => name.endsWith('.js'));
        const inInitial = js.filter(
          (name) =>
            (!lazy.byFile.has(name) || firstLoad.has(name)) &&
            readFileSync(path.join(browserDir, name), 'utf8').includes(marker),
        );
        const inLazy = js.some(
          (name) =>
            lazy.byFile.has(name) &&
            !firstLoad.has(name) &&
            readFileSync(path.join(browserDir, name), 'utf8').includes(marker),
        );
        if (inInitial.length > 0) {
          problems.push(
            `[not-lazy] "${marker}" (${page.specifier}) is in the first load: ${inInitial.join(', ')}`,
          );
        } else if (!inLazy) {
          problems.push(
            `[not-lazy] "${marker}" (${page.specifier}) is in no chunk of the build at all`,
          );
        }
      }
      if (bytes !== undefined && page.smoke.minLazyBytes && bytes < page.smoke.minLazyBytes) {
        problems.push(
          `[not-lazy] ${page.specifier}'s lazy chunks come to ${bytes} bytes, under ${page.smoke.minLazyBytes} — ` +
            `its code landed in the initial bundle (a root that re-exports it drags it there)`,
        );
      }
    }

    step('Checking the prerendered HTML');
    for (const page of pages) {
      const htmlFile = path.join(
        appDir,
        `dist/${APP}/browser`,
        page.specifier === PACKAGE ? '' : page.slug,
        'index.html',
      );
      if (!existsSync(htmlFile)) {
        problems.push(`[prerender] no prerendered page for ${page.specifier} (${htmlFile})`);
        continue;
      }
      const html = readFileSync(htmlFile, 'utf8');
      for (const expected of page.smoke.expectHtml) {
        if (!html.includes(expected)) {
          problems.push(
            page.smoke.expectProblem?.(html) ??
              `[config] ${page.specifier}'s prerendered page lacks "${expected}" — the root's GOG_CONFIG did not reach it`,
          );
        }
      }
    }

    step('Loading every page in Chrome');
    await checkInBrowser(appDir, pages);
  } catch (error) {
    if (problems.length === 0) problems.push(`[run] ${error.message}`);
  } finally {
    console.log('');
    for (const note of notes) console.log(`  · ${note}`);
    if (problems.length > 0) keep = true;
    if (!keep) rmSync(scratch, { recursive: true, force: true });
  }

  if (problems.length > 0) {
    console.error('\nConsumer install check FAILED\n');
    for (const problem of problems) console.error(`  ${problem}\n`);
    console.error(`Scratch directory kept: ${scratch}`);
    process.exit(1);
  }
  console.log(
    `\nConsumer install check passed — the packed tarball installs, builds, prerenders and hydrates in a clean app.${keep ? `\nScratch directory kept: ${scratch}` : ''}`,
  );
}

main();
