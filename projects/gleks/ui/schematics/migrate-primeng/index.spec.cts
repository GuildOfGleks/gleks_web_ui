import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { Tree } from '@angular-devkit/schematics';
import { SchematicTestRunner } from '@angular-devkit/schematics/testing';

import { BY_HAND } from './by-hand.cjs';
import { ruleSet } from './rules/index.cjs';
import { ServicePlan } from './services.cjs';

const collectionPath = path.join(__dirname, '../collection.json');
const HTML = '/src/app/a.html';
const TS = '/src/app/a.ts';
const REPORT = '/gog-migration-report.md';

interface Result {
  html: string;
  ts: string;
  report: string;
  tree: Tree;
}

/** A component with a template of its own, importing these from PrimeNG: `Button from button`. */
async function migrate(
  template: string,
  {
    prime = [],
    body = '',
    options = {},
  }: { prime?: string[]; body?: string; options?: object } = {},
): Promise<Result> {
  const names = prime.map((entry) => entry.split(' from ')[0]);
  const tree = Tree.empty();
  tree.create(HTML, template);
  tree.create(
    TS,
    [
      "import { Component } from '@angular/core';",
      ...prime.map((entry) => {
        const [name, from] = entry.split(' from ');
        return `import { ${name} } from 'primeng/${from}';`;
      }),
      '',
      '@Component({',
      "  selector: 'app-a',",
      `  imports: [${names.join(', ')}],`,
      "  templateUrl: './a.html',",
      '})',
      `export class A {${body}}`,
      '',
    ].join('\n'),
  );
  const out = await run(tree, options);
  return {
    html: out.readText(HTML),
    ts: out.readText(TS),
    report: out.exists(REPORT) ? out.readText(REPORT) : '',
    tree: out,
  };
}

const run = (tree: Tree, options: object = {}): Promise<Tree> =>
  new SchematicTestRunner('gleks-ui', collectionPath).runSchematic(
    'migrate-primeng',
    options,
    tree,
  );

const flat = (text: string): string => text.replace(/\s+/g, ' ').replace(/> </g, '><').trim();

// --- The engine ----------------------------------------------------------------------

test('leaves markup without PrimeNG byte for byte', async () => {
  const template = [
    '<!-- a comment -->',
    '<div   class="x"',
    '  *ngIf="a; else b" >',
    '  @if (a && b) { {{ a | date: "x" }} } @else { &nbsp;<br> <img src="x"/> }',
    '  @for (x of xs; track x.id) { <b [title]=x.name>{{x.id}}</b> } @empty { none }',
    '  <svg viewBox="0 0 1 1"><path d="M0 0"/><text x="1">t</text></svg>',
    '  {n, plural, =0 {none} other {<i>many</i>}}',
    '</div>',
    '<ng-template #b>b</ng-template>',
  ].join('\n');
  const { html, report } = await migrate(`${template}\n<p-divider />`);
  assert.equal(html, `${template}\n<gog-divider />`);
  assert.match(report, /Converted 1 elements in 2 files/);
});

test('keeps the line endings a file has', async () => {
  const { html } = await migrate('<p-card header="A">\r\n  <p>b</p>\r\n</p-card>\r\n');
  assert.doesNotMatch(html, /[^\r]\n/);
});

test('changes nothing the second time, comments included', async () => {
  const first = await migrate(
    '<p-button label="Go" (onClick)="go()" />\n<p-tree [value]="nodes" />\n<p-table [value]="a" editMode="row"></p-table>',
    { prime: ['Button from button', 'Tree from tree'] },
  );
  const second = await run(first.tree);
  assert.equal(second.readText(HTML), first.html);
  assert.equal(second.readText(TS), first.ts);
});

test('leaves a template it cannot parse alone', async () => {
  const { html, report } = await migrate('<div><p-button label="a" /></span>');
  assert.equal(html, '<div><p-button label="a" /></span>');
  assert.match(report, /does not parse/);
});

test('runs only the rules it is given', async () => {
  const { html } = await migrate('<p-button label="a" /><p-divider /><p-tree />', {
    options: { components: 'divider' },
  });
  assert.equal(html, '<p-button label="a" /><gog-divider /><p-tree />');
});

test('names the rules there are when asked for another', async () => {
  await assert.rejects(
    migrate('', { options: { components: 'buton' } }),
    /no rule called buton.*button/,
  );
});

test('says what stays PrimeNG, without a comment for what still works', async () => {
  const { html, report } = await migrate('<p-toast /><p-tree />', { options: { path: 'src/app' } });
  assert.match(html, /^<p-toast \/><!-- TODO\(gog-migrate\): gog-tree/);
  assert.match(report, /## Left as PrimeNG[\s\S]*`p-toast`/);
});

// --- The component's class ------------------------------------------------------------

test('swaps the imports for what the template uses now', async () => {
  const { ts } = await migrate('<p-button label="a" /><p-tree />', {
    prime: ['ButtonModule from button', 'Tree from tree'],
  });
  assert.doesNotMatch(ts, /primeng\/button/);
  assert.match(ts, /import { Tree } from 'primeng\/tree';/);
  assert.match(ts, /import { GogButtonComponent } from '@guildofgleks\/ui\/button';/);
  assert.match(ts, /imports: \[Tree, GogButtonComponent\]/);
});

test('keeps a PrimeNG import the class reads, and says so', async () => {
  const { ts, report } = await migrate('<p-tag value="a" />', {
    prime: ['Tag from tag'],
    body: ' s = viewChild(Tag); ',
  });
  assert.match(ts, /import { Tag } from 'primeng\/tag';/);
  assert.match(ts, /imports: \[GogTagComponent\]/);
  assert.match(report, /the class still uses Tag/);
});

test('converts an inline template, and leaves one with escapes', async () => {
  const tree = Tree.empty();
  const source = (template: string): string =>
    `import { Component } from '@angular/core';\n@Component({ selector: 'a', template: ${template} })\nexport class A {}\n`;
  tree.create('/a.ts', source("'<p-divider />'"));
  tree.create('/b.ts', source("'<p-divider title=\"it\\'s\" />'"));
  tree.create('/c.ts', source('`\n  <p-divider />\n`'));
  const out = await run(tree);
  assert.match(
    out.readText('/a.ts'),
    /imports: \[GogDividerComponent\],\n?\s*template: '<gog-divider \/>'/,
  );
  assert.match(out.readText('/b.ts'), /<p-divider/);
  assert.match(out.readText('/c.ts'), /`\n {2}<gog-divider \/>\n`/);
});

test('tells a component that is not standalone what its module needs', async () => {
  const tree = Tree.empty();
  tree.create(
    '/a.ts',
    "import { Component } from '@angular/core';\n@Component({ standalone: false, template: '<p-divider />' })\nexport class A {}\n",
  );
  const out = await run(tree);
  assert.doesNotMatch(out.readText('/a.ts'), /GogDivider/);
  assert.match(out.readText(REPORT), /not standalone: add GogDividerComponent/);
});

// --- Rules ---------------------------------------------------------------------------

test('a button: label and icon become content, severity and look become its own inputs', async () => {
  const { html } = await migrate(
    '<p-button label="Save" icon="pi pi-check" [text]="true" size="small" (onClick)="save()" />',
  );
  assert.equal(
    flat(html),
    '<gog-button variant="ghost" size="sm" (gogClick)="save()"><gog-icon name="check" /> Save</gog-button>',
  );
});

test('a tooltip written with two delays keeps the bound one', async () => {
  const { html } = await migrate('<b pTooltip="a" showDelay="500" [showDelay]="700"></b>');
  assert.equal(html, '<b gogTooltip="a" [gogTooltipShowDelay]="700"></b>');
});

test('a float label goes into its field', async () => {
  const { html } = await migrate(
    '<p-floatlabel variant="on"><input pInputText id="n" [(ngModel)]="n" /><label for="n">Name</label></p-floatlabel>',
  );
  assert.match(html, /^<gog-inputfield /);
  assert.match(html, /label="Name"/);
  assert.match(html, /floatLabel="on"/);
  assert.match(html, /inputId="n"/);
  assert.doesNotMatch(html, /<label|p-floatlabel/);
});

test('an <input> another directive sits on stays native, with its wrapper', async () => {
  const { html } = await migrate(
    '<p-floatlabel><input pInputText id="n" [appMask]="m" /><label for="n">Name</label></p-floatlabel>',
  );
  assert.match(html, /<p-floatlabel>/);
  assert.match(html, /<label for="n">Name<\/label>/);
  assert.match(html, /<input pInputText id="n" \[appMask\]="m" \/>/);
  assert.match(html, /TODO\(gog-migrate\)/);
});

test('a clear icon with a handler stays in its field', async () => {
  const { html } = await migrate(
    '<p-iconfield><input pInputText [(ngModel)]="q" />@if (q) {<p-inputicon class="pi pi-times mine" (click)="clear()" />}</p-iconfield>',
  );
  assert.match(
    html,
    /@if \(q\) {<span class="mine" \(click\)="clear\(\)"><gog-icon name="close" \/><\/span>}/,
  );
});

test('clearing is the change to nothing', async () => {
  const { html } = await migrate(
    '<p-select [options]="o" [(ngModel)]="v" [showClear]="true" (onClear)="reset()" />',
  );
  assert.match(html, /\(ngModelChange\)="\$event \?\? reset\(\)"/);
});

test('a mask has 0 for a digit', async () => {
  const { html } = await migrate('<p-inputmask mask="+380 (99) 99" [(ngModel)]="v" />');
  assert.match(html, /mask="\+38\\0 \(00\) 00"/);
});

test('a dialog that can fill the window', async () => {
  const { html } = await migrate(
    '<p-dialog header="A" [(visible)]="open" [maximizable]="true" maximizeIcon="pi pi-plus" (onMaximize)="big = $event.maximized; resized($event)" />',
  );
  assert.match(html, /<gog-dialog [^>]*\[maximizable\]="true"/);
  assert.match(html, /\(maximizedChange\)="big = \$event; resized\({ maximized: \$event }\)"/);
  assert.doesNotMatch(html, /TODO/);
});

test('a dialog builds its body only while it is open', async () => {
  const { html, report } = await migrate(
    '<p-dialog header="Edit" [(visible)]="open" [modal]="true" (onShow)="load()"><p>a</p></p-dialog>',
    { body: ' open = signal(false); ' },
  );
  assert.match(html, /<gog-dialog \[\(open\)\]="open" title="Edit">\s*@if \(open\(\)\) {/);
  assert.match(html, /no counterpart for \(onShow\)="load\(\)"/);
  assert.match(report, /gog-dynamic-dialog/);
});

test('a dialog keeps its footer under the content', async () => {
  const { html, ts } = await migrate(
    '<p-dialog header="Edit" [(visible)]="open"><p>a</p><ng-template #footer><b>ok</b></ng-template></p-dialog>',
  );
  assert.match(
    html,
    /@if \(open\) {\s*<p>a<\/p>\s*}\s*@if \(open\) {\s*<div gogDialogFooter><b>ok/,
  );
  assert.match(ts, /GogDialogFooterDirective/);
});

test('a drawer, by its name and by its old one', async () => {
  const { html, ts, report } = await migrate(
    '<p-drawer header="Filters" [(visible)]="open" position="right" [style]="{ width: \'30rem\' }"><p>a</p><ng-template #footer><b>ok</b></ng-template></p-drawer>' +
      '<p-sidebar header="Menu" [(visible)]="menu" [dismissible]="false" />',
  );
  assert.match(html, /<gog-drawer [^>]*\[\(open\)\]="open"[^>]*side="end"[^>]*width="30rem"/);
  assert.match(html, /<div gogDrawerFooter><b>ok/);
  assert.match(
    html,
    /<gog-drawer [^>]*\[\(open\)\]="menu"[^>]*side="start"[^>]*\[closeOnBackdrop\]="false"/,
  );
  assert.match(ts, /GogDrawerComponent, GogDrawerFooterDirective.*@guildofgleks\/ui\/drawer/);
  assert.match(report, /gog-dynamic-dialog/);
  assert.doesNotMatch(html, /TODO/);
});

test('a drawer without a close button still closes in the other two ways', async () => {
  const { html } = await migrate(
    '<p-drawer header="A" [(visible)]="open" [closable]="false" [position]="where" />',
  );
  assert.match(html, /\[closable\]="false"/);
  assert.match(html, /\[closeOnBackdrop\]="true"[^>]*\[closeOnEscape\]="true"/);
  assert.match(html, /side takes start, end, top or bottom/);
});

test('a drawer that filled the window or drew its own panel stays', async () => {
  const { html } = await migrate(
    '<p-sidebar [(visible)]="a" [fullScreen]="true" /><p-drawer [(visible)]="b" position="full" /><p-drawer [(visible)]="c"><ng-template #headless>x</ng-template></p-drawer>',
  );
  assert.doesNotMatch(html, /<gog-drawer/);
  assert.equal(html.match(/TODO\(gog-migrate\)/g)?.length, 3);
});

test('a dialog that stayed open on a press beside it still does', async () => {
  const { html } = await migrate(
    '<p-dialog header="A" [(visible)]="open" [modal]="true" [dismissableMask]="false" />',
  );
  assert.match(html, /\[closeOnBackdrop\]="false"/);
});

test('a dialog header that names itself still does', async () => {
  const { html } = await migrate(
    '<p-dialog [(visible)]="open"><ng-template #header let-id="ariaLabelledBy"><h2 [id]="id">A</h2></ng-template></p-dialog>',
  );
  assert.match(
    html,
    /ariaLabelledBy="(dialog-title-\d+)"[\s\S]*@let id = '\1';\s*<h2 \[id\]="id">/,
  );
});

const table = (head: string, body: string, attrs = ''): string =>
  `<p-table [value]="rows"${attrs}><ng-template #header><tr>${head}</tr></ng-template>` +
  `<ng-template #body let-row let-i="rowIndex" let-open="expanded">${body}</ng-template></p-table>`;

test('a table becomes columns, paired cell for cell', async () => {
  const { html, ts } = await migrate(
    table(
      '<th pSortableColumn="name" style="width: 10rem">Name</th><th class="text-right">Total</th>',
      '<tr (click)="pick(row)" [class.old]="row.old"><td>{{ row.name }}</td><td><b>{{ row.total | number }}</b></td></tr>',
    ),
  );
  assert.match(html, /<gog-column field="name" header="Name" sortable width="10rem" \/>/);
  assert.match(
    flat(html),
    /<gog-column field="total" header="Total" align="end"><ng-template gogColumnBody \[gogColumnBodyTypeOf\]="rows" let-row><b>{{ row\.total \| number }}<\/b><\/ng-template><\/gog-column>/,
  );
  assert.match(html, /\(gogRowClick\)="pick\(\$event\.row\)"/);
  assert.match(html, /\[rowClass\]="\(row\) => \(row\.old \? 'old' : ''\)"/);
  assert.match(ts, /import { GogColumn, GogColumnBodyDirective, GogTableComponent }/);
});

test('a frozen column stays frozen', async () => {
  const frozen = (
    head: string,
    body = '<tr><td>{{ row.a }}</td></tr>',
  ): Promise<{ html: string }> => migrate(table(head, body));
  const cases: [string, RegExp][] = [
    ['pFrozenColumn', / frozen \/>/],
    ['pFrozenColumn alignFrozen="left"', / frozen \/>/],
    ['pFrozenColumn alignFrozen="right"', / frozen="end" \/>/],
    ['pFrozenColumn [frozen]="true"', / frozen \/>/],
    ['pFrozenColumn [frozen]="kept"', / \[frozen\]="kept" \/>/],
    [
      'pFrozenColumn alignFrozen="right" [frozen]="kept"',
      / \[frozen\]="\(kept\) \? 'end' : false" \/>/,
    ],
    [
      'pFrozenColumn [alignFrozen]="side"',
      / \[frozen\]="\(side\) === 'right' \? 'end' : 'start'" \/>/,
    ],
  ];
  for (const [attrs, expected] of cases) {
    const { html } = await frozen(`<th ${attrs}>A</th>`);
    assert.match(html, expected, attrs);
    assert.doesNotMatch(html, /pFrozenColumn|alignFrozen|TODO/, attrs);
  }
  assert.doesNotMatch((await frozen('<th pFrozenColumn [frozen]="false">A</th>')).html, /frozen/i);

  // Said on the cell alone.
  const { html } = await frozen(
    '<th>A</th>',
    '<tr><td pFrozenColumn alignFrozen="right">{{ row.a }}</td></tr>',
  );
  assert.match(html, /<gog-column field="a" header="A" frozen="end" \/>/);
});

test('a frozen column that would move is pointed out', async () => {
  const three = async (...attrs: string[]): Promise<string> => {
    const heads = attrs.map((attr, i) => `<th ${attr}>${i}</th>`).join('');
    const cells = attrs.map((_, i) => `<td>{{ row.f${i} }}</td>`).join('');
    return (await migrate(table(heads, `<tr>${cells}</tr>`))).html;
  };
  const right = 'pFrozenColumn alignFrozen="right"';
  assert.doesNotMatch(await three('pFrozenColumn', '', right), /TODO/);
  assert.doesNotMatch(await three('pFrozenColumn', 'pFrozenColumn', ''), /TODO/);
  assert.match(await three('', 'pFrozenColumn', ''), /TODO\(gog-migrate\): .*check the order/);
  assert.match(await three('', right, ''), /TODO\(gog-migrate\): .*check the order/);
});

test('the end of a column resize', async () => {
  const resized = (handler: string): Promise<{ html: string }> =>
    migrate(
      table(
        '<th pResizableColumn>A</th>',
        '<tr><td>{{ row.a }}</td></tr>',
        ` [resizableColumns]="true" (onColResize)="${handler}"`,
      ),
    );
  const { html } = await resized('save()');
  assert.match(html, /\(columnWidthsChange\)="save\(\)"/);
  assert.doesNotMatch(html, /TODO/);

  const { html: read } = await resized('save($event.element)');
  assert.match(read, /TODO\(gog-migrate\): .*columnWidthsChange/);
  assert.doesNotMatch(read, /<gog-table[^>]*columnWidthsChange/);
});

// --- Severity from the class ------------------------------------------------------------

const TAG = '<p-tag [value]="s" [severity]="look(s)" />';

test('a severity the class works out is changed where the class says it', async () => {
  const { html, ts, report } = await migrate(TAG, {
    prime: ['Tag from tag'],
    body: `
  look(s: string): 'success' | 'warn' | 'secondary' | 'info' | undefined {
    switch (s) {
      case 'a': return 'success';
      case 'b':
      case 'c': return s ? "warn" : 'secondary';
    }
    return undefined;
  }
`,
  });
  assert.match(html, /\[variant\]="look\(s\) \?\? 'info'"/);
  assert.doesNotMatch(html, /TODO/);
  assert.match(ts, /look\(s: string\): 'success' \| 'warning' \| 'info' \| undefined {/);
  assert.match(ts, /return s \? "warning" : 'info';/);
  assert.match(report, /look in the class gives/);
});

test('a severity that is never empty needs no other', async () => {
  const { html, ts } = await migrate(TAG, {
    body: " look = (s: string) => { switch (s) { case 'a': return 'warn'; default: return 'danger'; } }; ",
  });
  assert.match(html, /\[variant\]="look\(s\)"/);
  assert.match(ts, /return 'warning'; default: return 'danger'/);
});

test('a severity looked up in an object', async () => {
  const own = await migrate('<p-tag [severity]="on ? looks[s] : \'warn\'" />', {
    body: " readonly looks: Record<'warn' | 'b', string> = { warn: 'warn', b: 'secondary' }; ",
  });
  assert.match(own.html, /\[variant\]="on \? \(looks\[s\] \?\? 'info'\) : 'warning'"/);
  assert.match(own.ts, /Record<'warn' \| 'b', string> = { warn: 'warning', b: 'info' }/);

  const inside = await migrate(TAG, {
    body: " look(s: string) { const map: Record<string, string> = { a: 'warn' }; return map[s] || 'secondary'; } ",
  });
  assert.match(inside.ts, /{ a: 'warning' }; return map\[s\] \|\| 'info'/);
  assert.match(inside.html, /\[variant\]="look\(s\)"/);
});

for (const [why, template, body] of [
  ['the class reads it too', TAG, " look(s: string) { return 'warn'; } x = this.look('a'); "],
  [
    'so does something else in the template',
    `${TAG}<b [title]="look(s)"></b>`,
    " look(s: string) { return 'warn'; } ",
  ],
  ['it calls something', TAG, ' look(s: string) { return other(s); } '],
  ['its type is a name', TAG, " look(s: string): Look { return 'warn'; } "],
  ['it is not in this class', TAG, ''],
]) {
  test(`a severity from the class is left to a person: ${why}`, async () => {
    const { html, ts } = await migrate(template, { body });
    assert.match(html, /TODO\(gog-migrate\): \[variant\] takes/);
    assert.doesNotMatch(ts, /'warning'/);
  });
}

test('two classes on one template: the second is said', async () => {
  const tree = Tree.empty();
  tree.create('/a.html', TAG);
  const body = "{ look(s: string) { return 'warn'; } }";
  const of = (name: string): string =>
    `import { Component } from '@angular/core';\n@Component({ templateUrl: './a.html' })\nexport class ${name} ${body}\n`;
  tree.create('/a.ts', of('A'));
  tree.create('/b.ts', of('B'));
  const out = await run(tree);
  assert.match(out.readText('/a.ts'), /'warning'/);
  assert.match(out.readText('/b.ts'), /'warn'/);
  assert.match(out.readText(REPORT), /change it here too\n {2}- \/b\.ts/);
});

// --- Radio buttons ----------------------------------------------------------------------

test('radio buttons side by side are one group', async () => {
  const { html, ts } = await migrate(
    `<div class="flex gap-2">
  <div class="flex"><p-radiobutton name="k" value="a" [(ngModel)]="kind" inputId="ka" (onClick)="pick($event.value)" /><label for="ka" class="ml-2">It's A</label></div>
  <div class="flex"><p-radiobutton name="k" [value]="2" [(ngModel)]="kind" inputId="kb" [disabled]="busy" (onClick)="pick($event.value)" /><label for="kb">{{ 'b' | translate }}</label></div>
</div>`,
    { prime: ['RadioButton from radiobutton'] },
  );
  assert.equal(
    flat(html),
    `<div class="flex gap-2"><gog-radio-group name="k" [(ngModel)]="kind" [options]="[{ id: 'a', label: 'It\\'s A' }, { id: 2, label: ('b' | translate), disabled: busy }]" (ngModelChange)="pick($event)" orientation="horizontal" /></div>`.replace(
      /\[options\]="([^"]*)"/,
      '[options]="$1"',
    ),
  );
  assert.match(ts, /imports: \[GogRadioGroupComponent\]/);
  assert.doesNotMatch(ts, /primeng/);
});

test('radio buttons beside their labels, all disabled', async () => {
  const { html } = await migrate(
    '<p-radiobutton value="a" formControlName="k" inputId="a" [disabled]="off" /><label for="a">A</label> <p-radiobutton value="b" formControlName="k" inputId="b" [disabled]="off" /><label for="b">B</label>',
  );
  assert.equal(
    flat(html),
    `<gog-radio-group formControlName="k" [disabled]="off" [options]="[{ id: 'a', label: 'A' }, { id: 'b', label: 'B' }]" orientation="horizontal" />`,
  );
});

test('radio buttons whose labels do what they do', async () => {
  const one = (value: number, stop = '$event.stopPropagation()') =>
    `<div class="flex"><p-radio-button inputId="${value}" [value]="${value}" [formControl]="c | as" (click)="$event.stopPropagation()" /><label for="${value}" (click)="${stop}">{{ 'x' }}</label></div>`;
  const { html } = await migrate(one(1) + one(0));
  assert.match(html, /^<gog-radio-group [^>]*\(click\)="\$event\.stopPropagation\(\)"/);
  assert.match((await migrate(one(1) + one(0, 'other()'))).html, /more than text/);
});

test('radio buttons in a loop take its list', async () => {
  const radio =
    '<p-radiobutton [inputId]="o.key" name="k" [value]="o.key" [(ngModel)]="kind" [disabled]="o.locked" /><label [for]="o.key">{{ o.name }}</label>';
  const expected =
    '<gog-radio-group name="k" [(ngModel)]="kind" [options]="kinds()" optionLabel="name" optionValue="key" optionDisabled="locked" />';
  for (const template of [
    `@for (o of kinds(); track o.key) { <div>${radio}</div> }`,
    `<div *ngFor="let o of kinds(); trackBy: by">${radio}</div>`,
    `<ng-container *ngFor="let o of kinds()"><div>${radio}</div></ng-container>`,
  ]) {
    assert.equal(flat((await migrate(template)).html), expected);
  }
});

for (const [why, template] of [
  [
    'do not stand side by side',
    '<div><p-radiobutton value="a" [(ngModel)]="k" /> A</div><hr><div><p-radiobutton value="b" [(ngModel)]="k" /> B</div>',
  ],
  ['no label beside', '<p-radiobutton value="a" [(ngModel)]="k" /><i></i>'],
  [
    'more than text',
    '<p-radiobutton value="a" [(ngModel)]="k" inputId="a" /><label for="a"><img src="x"></label>',
  ],
  [
    'plain fields',
    '@for (o of os; track o) {<div><p-radiobutton [value]="o" [(ngModel)]="k" /> {{ o }}</div>}',
  ],
  ['no ngModel', '<div><p-radiobutton value="a" /> A</div>'],
  ['others are not', '<div><p-radiobutton value="a" [(ngModel)]="k" /> A</div>'],
]) {
  test(`radio buttons left to a person: ${why}`, async () => {
    const { html } = await migrate(template);
    assert.match(html, new RegExp(`TODO\\(gog-migrate\\): .*${why}`));
    assert.equal(html.replace(/<!--.*?-->\s?/g, ''), template);
  });
}

// --- Context menu -----------------------------------------------------------------------

const ROWS =
  '<ng-template #header><tr><th>A</th></tr></ng-template><ng-template #body let-row><tr [pContextMenuRow]="row"><td>{{ row.a }}</td></tr></ng-template>';

test('a context menu of a table draws the model it had', async () => {
  const { html, ts } = await migrate(
    `<p-contextMenu #cm [model]="items" (onHide)="done()" appendTo="body" />
<p-table [value]="rows" [contextMenu]="cm" [(contextMenuSelection)]="picked">${ROWS}</p-table>`,
    {
      prime: ['ContextMenu from contextmenu', 'TableModule from table'],
      body: " picked = signal(null); items = [{ label: 'x' }, { separator: true }]; @ViewChild('cm') cm!: ContextMenu; f(e: MouseEvent) { this.cm.show(e); this.cm.hide(); } ",
    },
  );
  assert.match(
    flat(html),
    /^<gog-context-menu #cm \(gogOpened\)="picked\.set\(\$any\(\$event\)\)" \(gogClosed\)="done\(\)"><ng-template gogContextMenuContent> @for \(item of items; track \$index\) { @if \(item\.separator\) { <gog-divider \/> } @else if \(item\.visible !== false\) { <button gogMenuItem/,
  );
  assert.match(
    html,
    /<gog-table #table [^>]*\[gogContextMenu\]="cm" \[showRowNumbers\]="false" \[gogContextMenuResolve\]="table\.rowOf"/,
  );
  assert.doesNotMatch(html, /TODO/);
  assert.match(ts, /cm!: GogContextMenuComponent;/);
  assert.match(ts, /this\.cm\.open\(e\); this\.cm\.close\(\);/);
  assert.doesNotMatch(ts, /primeng/);
});

test('a context menu of an element, and one opened by a handler', async () => {
  const { html } = await migrate(
    '<img #photo><p-contextmenu [target]="photo" [model]="a" /><p-contextmenu #m [model]="b()" /><i (contextmenu)="m.show($event)"></i><u (contextmenu)="x = 1; m.show($event)"></u>',
    { body: " a = [{ label: 'x', items: [] }]; " },
  );
  assert.match(html, /<img #photo \[gogContextMenu\]="contextMenu">/);
  assert.match(html, /<gog-context-menu #contextMenu>/);
  assert.match(html, /<i \[gogContextMenu\]="m">/);
  assert.match(html, /<u \(contextmenu\)="x = 1; m\.open\(\$event\)">/);
  assert.doesNotMatch(html, /TODO/);
  assert.match(
    html,
    /@if \(item\.items\) {\s*<button gogMenuItem type="button" \[disabled\]="item\.disabled" \[gogMenuTrigger\]="submenu">/,
  );
  assert.match(html, /<gog-menu #submenu [^>]*>\s*@for \(child of item\.items; track \$index\) {/);
  assert.match(html, /@if \(item\.visible !== false\) {/);
});

test('a context menu that something still PrimeNG opens stays', async () => {
  for (const opener of [
    '<p-tree [contextMenu]="cm" />',
    `<p-table editMode="row" [value]="rows" [contextMenu]="cm">${ROWS}</p-table>`,
  ]) {
    const { html } = await migrate(`${opener}<p-contextmenu #cm [model]="items" />`);
    assert.match(html, /stays PrimeNG opens it/);
    assert.match(html, /<p-contextmenu #cm \[model\]="items" \/>/);
    assert.match(html, /\[contextMenu\]="cm"/);
  }
});

test('what a table did with the row its menu opened on', async () => {
  const { html } = await migrate(
    `<p-contextmenu #cm [model]="items" /><p-table [value]="rows" [contextMenu]="cm" (onContextMenuSelect)="a($event.data); b($event)">${ROWS}</p-table>`,
  );
  assert.ok(html.includes('(gogOpened)="a($any($event)); b($any({ data: $event }))"'), html);
});

// --- Pick list --------------------------------------------------------------------------

test('a pick list', async () => {
  const { html, ts } = await migrate(
    `<p-picklist [source]="free" [target]="taken()" sourceHeader="Free" dragdrop filterBy="user.name" [responsive]="true" [sourceStyle]="{ height: '20rem' }" (onMoveToTarget)="save()" (onMoveToSource)="save()" (onMoveAllToSource)="log($event.items)"><ng-template #targetheader>Taken</ng-template><ng-template let-u #item><b>{{ u.user.name }}</b></ng-template></p-picklist>`,
    { prime: ['PickList from picklist'], body: ' taken = signal([]); ' },
  );
  for (const part of [
    '[options]="free"',
    '[optionValue]="null"',
    '[(value)]="taken"',
    'sourceLabel="Free"',
    'targetLabel="Taken"',
    'optionLabel="user.name"',
    'height="20rem"',
    ' filter ',
    ' reorder ',
    '(valueChange)="save()"',
    '<ng-template gogPicklistOption [gogPicklistOptionTypeOf]="free" let-u><b>{{ u.user.name }}</b></ng-template>',
    '"free" has to hold what "taken()" starts with as well, the same objects, or copies with dataKey',
    'no counterpart for (onMoveAllToSource)="log($event.items)"',
  ]) {
    assert.ok(html.includes(part), `${part} in ${html}`);
  }
  assert.doesNotMatch(html, /the search looked in/);
  assert.match(ts, /imports: \[GogPicklistComponent, GogPicklistOptionDirective\]/);
});

const headers = (first: string, second: string, body: string): string =>
  `<p-table #t [value]="rows"><ng-template #header><tr>${first}</tr><tr>${second}</tr></ng-template>` +
  `<ng-template #body let-row let-columns="columns"><tr>${body}</tr></ng-template></p-table>`;

test('a second header row is the filters of the columns', async () => {
  const { html, ts } = await migrate(
    headers(
      '<th rowspan="2"><b>+</b></th><th>A</th><th>B</th>@for (c of cols; track c) {<th>{{ c.t }}</th>}',
      '<th class="px-0" style="text-align: center"><input pInputText type="search" formControlName="a" /></th><th></th>@for (c of cols; track c) {<th><i (click)="f(c)">x</i></th>}',
      '<td><i>x</i></td><td>{{ row.a }}</td><td>{{ row.b }}</td>@for (c of cols; track c) {<td>{{ row[c.k] }}</td>}',
    ),
    { prime: ['TableModule from table', 'InputText from inputtext'] },
  );
  assert.doesNotMatch(html, /p-table|TODO|rowspan/);
  assert.match(
    flat(html),
    /field="a" header="A"> ?<ng-template gogColumnFilter><gog-inputfield [^>]*formControlName="a"[^>]*\/?>/,
  );
  assert.match(html, /<gog-table [^>]*showColumnFilters/);
  assert.match(html, /<gog-column field="b" header="B" \[filterMatch\]="null" \/>/);
  assert.match(html, /<ng-template gogColumnFilter><i \(click\)="f\(c\)">x<\/i><\/ng-template>/);
  assert.equal(html.match(/gogColumnFilter>/g)?.length, 2);
  assert.match(ts, /GogColumnFilterDirective/);
});

test('an empty second header row goes', async () => {
  const { html } = await migrate(headers('<th>A</th>', '', '<td>{{ row.a }}</td>'));
  assert.match(html, /<gog-column field="a" header="A" \/>/);
  assert.doesNotMatch(html, /gogColumnFilter/);
});

test('a second header row that is not one cell a column', async () => {
  const { html } = await migrate(
    headers('<th>A</th><th>B</th>', '<th>x</th>', '<td>{{ row.a }}</td><td>{{ row.b }}</td>'),
  );
  assert.match(html, /second header row does not line up/);
});

test('a field that filters through the table is the one the table draws', async () => {
  const { html, ts } = await migrate(
    headers(
      '<th>A</th><th>B</th><th>C</th>',
      `<th><input class="x" (input)="t.filter($event.target.value, 'a', 'contains')" [value]="t.filters['a']?.value" /></th>` +
        `<th><p-select [options]="o" [ngModel]="t.filterService['b']?.value" (ngModelChange)="t.filter($event, 'b', 'equals')" /></th>` +
        `<th><input placeholder="?" (input)="uk ? t.filter($event.target.value, 'cUk', 'contains') : t.filter($event.target.value, 'c', 'gt')" /></th>`,
      '<td>{{ row.a }}</td><td>{{ row.b }}</td><td>{{ row.c }}</td>',
    ),
    { prime: ['TableModule from table', 'Select from select'] },
  );
  assert.match(html, /<gog-column field="a" header="A" \/>/);
  assert.match(html, /<gog-column field="b" header="B" filterMatch="equals">/);
  assert.match(html, /\[ngModel\]="\$any\(t\.columnFilters\(\)\['b'\] \?\? null\)"/);
  assert.match(html, /\(ngModelChange\)="t\.setColumnFilter\('b', \$event\)"/);
  assert.match(
    html,
    /uk \? t\.setColumnFilter\('cUk', \$event\.target\.value\) : t\.setColumnFilter\('c'/,
  );
  assert.match(html, /TODO\(gog-migrate\): a field filtered with 'gt'/);
  assert.match(ts, /GogColumnFilterDirective/);
});

test('a p-columnFilter in the second row', async () => {
  const { html } = await migrate(
    headers(
      '<th>A</th><th>B</th>',
      '<th><p-columnFilter type="text" field="a" /></th><th><p-columnFilter type="date" field="b" /></th>',
      '<td>{{ row.a }}</td><td>{{ row.b }}</td>',
    ),
  );
  assert.match(html, /<gog-column field="a" header="A" filterMatch="startsWith" \/>/);
  assert.doesNotMatch(html, /<p-columnFilter/);
  assert.match(html, /TODO\(gog-migrate\): a p-columnFilter went/);
});

test('a cell whose text does something keeps its template', async () => {
  const { html } = await migrate(
    table('<th>A</th>', '<tr><td><span (click)="copy(row.a)">{{ row.a }}</span></td></tr>'),
  );
  assert.match(html, /<span \(click\)="copy\(row\.a\)">{{ row\.a }}<\/span>/);
});

test('a cell that opens its row and shows something is a column', async () => {
  const { html } = await migrate(
    table('<th>A</th>', '<tr><td [pRowToggler]="row">@if (row.a) { <b>{{ row.a }}</b> }</td></tr>'),
  );
  assert.match(html, /<gog-column/);
  assert.match(html, /@if \(row\.a\) { <b>{{ row\.a }}<\/b> }/);
});

test('columns in a loop each have a name', async () => {
  const { html } = await migrate(
    table(
      '@for (c of cols; track c.id) {<th>{{ c.title }}</th>}',
      '<tr>@for (c of cols; track c.id) {<td>{{ show(row, c) }}</td>}</tr>',
    ),
  );
  assert.match(html, /@for \(c of cols; track c\.id\) {/);
  assert.match(html, /\[field\]="'column-' \+ \$index" header="{{ c\.title }}"/);
});

for (const [why, template] of [
  ['edited in place', table('<th>A</th>', '<tr><td>{{ row.a }}</td></tr>', ' editMode="row"')],
  ['do not line up', table('<th>A</th>', '<tr><td>a</td><td>b</td></tr>')],
  [
    'some records',
    table('<th>A</th>', '<tr>@if (row.a) {<td>a</td>}</tr>').replace(
      /<ng-template #header>.*?<\/ng-template>/,
      '',
    ),
  ],
  ['spans several', table('<th>A</th>', '<tr><td colspan="2">a</td></tr>')],
  [
    'reads #p from another',
    table('<th>A</th><th>B</th>', '<tr><td><i #p></i></td><td (click)="p.x()">b</td></tr>'),
  ],
]) {
  test(`a table that columns cannot say is left whole: ${why}`, async () => {
    const { html } = await migrate(template);
    assert.ok(html.endsWith(template), html);
    assert.match(html, new RegExp(`^<!-- TODO\\(gog-migrate\\): .*${why}`));
  });
}

test('a pipe cannot go in a function, and is reported', async () => {
  const { html } = await migrate(
    table('<th>A</th>', '<tr [ngClass]="row.a | tone"><td>{{ row.a }}</td></tr>'),
  );
  assert.doesNotMatch(html, /\[rowClass\]/);
  assert.match(html, /a pipe cannot go in one/);
});

// --- Services ------------------------------------------------------------------------

/** An app whose root draws for the services, and a component that uses them. */
function app(root: string, body: string, extra: Record<string, string> = {}): Tree {
  const tree = Tree.empty();
  tree.create('/src/main.ts', 'bootstrapApplication(App, appConfig);\n');
  tree.create(
    '/src/app/app.ts',
    "import { Component } from '@angular/core';\nimport { Toast } from 'primeng/toast';\n\n" +
      "@Component({\n  selector: 'app-root',\n  imports: [Toast],\n  templateUrl: './app.html',\n})\nexport class App {}\n",
  );
  tree.create('/src/app/app.html', root);
  tree.create(
    TS,
    "import { Component, inject } from '@angular/core';\n" +
      "import { ConfirmationService, MessageService, PrimeTemplate } from 'primeng/api';\n" +
      "import { DialogService, DynamicDialogRef as Ref } from 'primeng/dynamicdialog';\n\n" +
      "@Component({ selector: 'app-a', template: '', imports: [PrimeTemplate], providers: [ConfirmationService] })\n" +
      `export class A {\n${body}\n}\n`,
  );
  for (const [path, text] of Object.entries(extra)) tree.create(path, text);
  return tree;
}

const CONFIRM = `  ask(event: Event) {
    this.confirmation.confirm({
      target: event.target as EventTarget,
      message: 'Delete?',
      icon: 'pi pi-trash',
      accept: () => this.remove(),
    });
  }`;

test('services move to primeng-compat, and the root draws for them', async () => {
  const out = await run(
    app(
      '<p-toast position="top-center" />\n<p-confirmDialog></p-confirmDialog>\n<main></main>\n',
      CONFIRM,
    ),
  );
  assert.equal(
    out.readText('/src/app/app.html').trim(),
    '<main></main>\n<gog-toast-container />\n<gog-dynamic-dialog />',
  );
  const root = out.readText('/src/app/app.ts');
  assert.match(root, /imports: \[GogDynamicDialogComponent, GogToastContainerComponent\]/);
  assert.doesNotMatch(root, /primeng/);
  const ts = out.readText(TS);
  assert.match(ts, /import { PrimeTemplate } from 'primeng\/api';/);
  assert.match(
    ts,
    /import { ConfirmationService, DialogService, DynamicDialogRef as Ref, MessageService } from '@guildofgleks\/ui\/primeng-compat';/,
  );
  assert.doesNotMatch(ts, /primeng\/dynamicdialog/);
  // With no p-confirmPopup in the app, PrimeNG never read the target.
  assert.match(ts, /confirm\({\n {6}message: 'Delete\?',\n {6}icon: 'trash',/);
  assert.match(out.readText(REPORT), /it was at top-center/);

  const again = await run(out);
  assert.equal(again.readText(TS), ts);
  assert.equal(again.readText('/src/app/app.ts'), root);
});

test('a target stays where the app has a confirmation popup', async () => {
  const out = await run(app('<p-confirmPopup />', CONFIRM));
  assert.match(out.readText(TS), /target: event\.target/);
});

test('a service whose tag has content of its own stays, whole', async () => {
  const out = await run(
    app(
      '<p-toast />\n<p-confirmDialog><ng-template #message>a</ng-template></p-confirmDialog>',
      CONFIRM,
    ),
  );
  const ts = out.readText(TS);
  assert.match(ts, /import { ConfirmationService, PrimeTemplate } from 'primeng\/api';/);
  assert.match(ts, /icon: 'pi pi-trash'/);
  assert.match(ts, /MessageService } from '@guildofgleks\/ui\/primeng-compat'/);
  assert.match(out.readText('/src/app/app.html'), /<p-confirmDialog>/);
  assert.match(out.readText(REPORT), /content of its own/);
});

test('services do not move for one folder', async () => {
  const tree = app('<p-toast />', CONFIRM);
  const before = tree.readText(TS);
  const out = await run(tree, { path: 'src/app' });
  assert.equal(out.readText(TS), before);
  assert.equal(out.readText('/src/app/app.html'), '<p-toast />');
});

test('files without a component move too, specs included', async () => {
  const source =
    "import { MessageService } from 'primeng/api';\nexport const x = MessageService;\n";
  const out = await run(
    app('<p-toast />', '', { '/src/app/x.ts': source, '/src/app/x.spec.ts': source }),
  );
  for (const path of ['/src/app/x.ts', '/src/app/x.spec.ts']) {
    assert.match(out.readText(path), /from '@guildofgleks\/ui\/primeng-compat'/);
  }
});

test('carousel', async () => {
  const { html, ts, report } = await migrate(
    `<p-carousel [value]="images" [numVisible]="1" [numScroll]="1" [circular]="true">
      <ng-template #item let-img><img [src]="img.url" (click)="show(img)" /></ng-template>
    </p-carousel>`,
    { prime: ['CarouselModule from carousel'] },
  );
  assert.equal(
    flat(html),
    '<gog-carousel [items]="images" loop><ng-template gogCarouselItem [gogCarouselItemTypeOf]="images" let-img><img [src]="img.url" (click)="show(img)" /></ng-template></gog-carousel>',
  );
  assert.match(ts, /imports: \[GogCarouselComponent, GogCarouselItemDirective\]/);
  assert.match(ts, /from '@guildofgleks\/ui\/carousel'/);
  assert.doesNotMatch(ts, /primeng/);
  assert.match(report, /ariaLabel/);
});

test('carousel: the rest of its inputs, and what has no counterpart', async () => {
  const { html } = await migrate(
    `<p-carousel [value]="rooms" [numVisible]="3" [numScroll]="3" [(page)]="at" (onPage)="moved($event.page)" [circular]="round" [autoplayInterval]="3000" [showIndicators]="many" [showNavigators]="false" [responsiveOptions]="sizes" orientation="vertical" aria-label="Rooms"><ng-template pTemplate="header">a</ng-template><ng-template pTemplate="item" let-room>{{ room.name }}</ng-template></p-carousel>`,
  );
  for (const part of [
    '[itemsPerView]="3"',
    '[(activeIndex)]="at"',
    '(activeIndexChange)="moved($event)"',
    '[loop]="round"',
    '[autoplayInterval]="3000"',
    `[indicator]="many ? 'dots' : 'none'"`,
    '[showArrows]="false"',
    'ariaLabel="Rooms"',
    '>{{ room.name }}</ng-template>',
  ]) {
    assert.ok(html.includes(part), `${part} in ${html}`);
  }
  for (const todo of [/numScroll/, /vertical/, /responsiveOptions/, /"header" template/]) {
    assert.match(html, todo);
  }
});

test('timeline', async () => {
  const { html, ts, report } = await migrate(
    `<p-timeline [value]="history" align="left" styleClass="w">
      <ng-template #marker let-e><i class="x">{{ e.by }}</i></ng-template>
      <ng-template pTemplate="content" let-e>{{ e.status }}</ng-template>
    </p-timeline>`,
    { prime: ['TimelineModule from timeline'] },
  );
  assert.equal(
    flat(html),
    '<gog-timeline [events]="history" class="w"><ng-template gogTimelineMarker [gogTimelineMarkerTypeOf]="history" let-e><i class="x">{{ e.by }}</i></ng-template><ng-template gogTimelineEvent [gogTimelineEventTypeOf]="history" let-e>{{ e.status }}</ng-template></gog-timeline>',
  );
  assert.match(ts, /GogTimelineComponent/);
  assert.match(ts, /GogTimelineEventDirective/);
  assert.match(ts, /GogTimelineMarkerDirective/);
  assert.match(ts, /from '@guildofgleks\/ui\/timeline'/);
  assert.doesNotMatch(ts, /primeng/);
  assert.match(report, /eventDate/);
});

test('timeline: what has no counterpart', async () => {
  const { html } = await migrate(
    `<p-timeline [value]="a" align="alternate"><ng-template #opposite let-e>{{ e.date }}</ng-template><ng-template #content let-e>{{ e.status }}</ng-template></p-timeline><p-timeline [value]="b" layout="horizontal"><ng-template #content let-e>{{ e }}</ng-template></p-timeline>`,
  );
  assert.match(html, /align="alternate"/);
  assert.match(html, /timePosition="beside"/);
  assert.match(html, /{{ e\.date }}/);
  assert.match(html, /<p-timeline [^>]*layout="horizontal"/);
  assert.match(html, /vertical only/);
});

test('splitter', async () => {
  const { html, ts } = await migrate(
    `<p-splitter [panelSizes]="[25, 75]" [minSizes]="[10, 0]" layout="vertical" [gutterSize]="4" styleClass="h" (onResizeEnd)="save($event.sizes)">
      <ng-template #panel><b>a</b></ng-template>
      <ng-template pTemplate><p-splitter><ng-template #panel>b</ng-template><ng-template #panel>c</ng-template></p-splitter></ng-template>
    </p-splitter>`,
    { prime: ['Splitter from splitter'] },
  );
  assert.equal(
    flat(html),
    '<gog-splitter [sizes]="[25, 75]" orientation="vertical" class="h" (sizesChange)="save($event)"><gog-splitter-pane minSize="10%"><b>a</b></gog-splitter-pane><gog-splitter-pane><gog-splitter><gog-splitter-pane>b</gog-splitter-pane><gog-splitter-pane>c</gog-splitter-pane></gog-splitter></gog-splitter-pane></gog-splitter>',
  );
  assert.match(ts, /imports: \[GogSplitterComponent, GogSplitterPaneComponent\]/);
  assert.doesNotMatch(ts, /primeng/);
});

test('splitter: what it cannot say stays or is said', async () => {
  const { html } = await migrate(
    `<p-splitter [minSizes]="least" stateKey="s"><ng-template #panel>a</ng-template></p-splitter><p-splitter><b>x</b></p-splitter>`,
  );
  assert.match(html, /minSizes was least/);
  assert.match(html, /no counterpart for stateKey/);
  assert.match(html, /<p-splitter><b>x<\/b><\/p-splitter>/);
});

const STEPPER = (attrs: string, first: string): string =>
  `<p-stepper ${attrs}><p-step-list><p-step [value]="1">Who</p-step><p-step [value]="2" [disabled]="busy">{{ title }}</p-step></p-step-list><p-step-panels><p-step-panel [value]="1"><ng-template #content let-go="activateCallback">${first}</ng-template></p-step-panel><p-step-panel [value]="2" class="k"><ng-template #content>two</ng-template></p-step-panel></p-step-panels></p-stepper>`;

test('stepper: the steps as data, the panels after it', async () => {
  const { html, ts } = await migrate(
    STEPPER(
      '[value]="1" class="wide" *ngIf="ready"',
      '<p-button label="Next" (onClick)="save(); go(2)" />',
    ),
    { prime: ['StepperModule from stepper', 'Button from button'] },
  );
  assert.equal(
    flat(html),
    `<div class="wide" *ngIf="ready"><gog-stepper #stepper [steps]="[{ label: 'Who' }, { label: (title), disabled: busy }]" [linear]="false" /><div [hidden]="stepper.activeIndex() !== 0"><gog-button (gogClick)="save(); stepper.activeIndex.set(1)">Next</gog-button></div><div [hidden]="stepper.activeIndex() !== 1" class="k">two</div></div>`,
  );
  assert.match(ts, /GogStepperComponent/);
  assert.doesNotMatch(ts, /primeng/);
});

test('stepper: a bound value, a linear one, and one that stays', async () => {
  const bound = await migrate(STEPPER('[(value)]="at" linear', 'one'));
  assert.ok(bound.html.includes('[activeIndex]="[1, 2].indexOf(at)"'), bound.html);
  assert.ok(bound.html.includes('(activeIndexChange)="at = [1, 2][$event]"'), bound.html);
  assert.doesNotMatch(bound.html, /linear/);
  assert.match(bound.report, /complete/);
  const two = await migrate(STEPPER('', 'a') + STEPPER('', 'b'));
  assert.match(two.html, /#stepper /);
  assert.match(two.html, /stepper2\.activeIndex\(\) !== 0/);
  for (const first of ['<app-x [next]="go" />', '{{ go }}', '<b (click)="later(go)"></b>']) {
    const { html } = await migrate(STEPPER('', first));
    assert.match(html, /TODO.*activateCallback/);
    assert.ok(html.includes(`let-go="activateCallback">${first}<`), html);
  }
  const item = '<p-stepper><p-step-item [value]="1"><p-step>a</p-step></p-step-item></p-stepper>';
  assert.ok((await migrate(item)).html.endsWith(item));
});

test('breadcrumb with an item template, and without one', async () => {
  const { html, ts } = await migrate(
    `<p-breadcrumb [model]="trail" [home]="home"><ng-template #item let-crumb><a [routerLink]="crumb.route">{{ crumb.label }}</a></ng-template></p-breadcrumb>`,
    { prime: ['Breadcrumb from breadcrumb'] },
  );
  const crumb =
    '<ng-container *gogBreadcrumb><a [routerLink]="crumb.route">{{ crumb.label }}</a></ng-container>';
  assert.equal(
    flat(html),
    `<gog-breadcrumbs> @if (home; as crumb) { ${crumb} } @for (crumb of trail; track $index) { ${crumb} } </gog-breadcrumbs>`,
  );
  assert.match(ts, /GogBreadcrumbDirective/);
  const plain = await migrate('<p-breadcrumb [model]="trail" />');
  assert.match(plain.html, /TODO.*routerLink/);
  assert.match(plain.html, /<p-breadcrumb \[model\]="trail" \/>/);
});

test('toggle button', async () => {
  const { html, ts } = await migrate(
    `<p-toggleButton [(ngModel)]="mine" onLabel="Mine" offLabel="All" onIcon="pi pi-check" offIcon="pi pi-times" (onChange)="load($event.checked)" />`,
    { prime: ['ToggleButton from togglebutton'] },
  );
  assert.equal(
    flat(html),
    `<gog-button (gogClick)="mine = !mine; load(mine)" [ariaPressed]="mine" [variant]="mine ? 'primary' : 'outline'">@if (mine) {<gog-icon name="check" />} @else {<gog-icon name="close" />} @if (mine) {Mine} @else {All}</gog-button>`,
  );
  assert.doesNotMatch(ts, /primeng/);
  const signal = await migrate('<p-togglebutton [(ngModel)]="on" />', {
    body: 'on = signal(false);',
  });
  assert.match(signal.html, /\(gogClick\)="on\.set\(!on\(\)\)"/);
  assert.match(signal.html, /@if \(on\(\)\) \{Yes\} @else \{No\}/);
  const oneWay = await migrate('<p-togglebutton [ngModel]="a.b" (ngModelChange)="set($event)" />');
  assert.match(oneWay.html, /\(gogClick\)="set\(!a\.b\)"/);
  const form = '<p-togglebutton formControlName="x" />';
  assert.ok((await migrate(form)).html.endsWith(form));
});

// --- What a class holds ---------------------------------------------------------------

test('a popover keeps what opens and closes it', async () => {
  const { html, ts } = await migrate(
    [
      '<p-button label="a" (onClick)="pop.toggle($event)" />',
      '<a (click)="load(); pop.toggle($event)">b</a>',
      '<p-popover #pop appendTo="body" (onHide)="left()"><b (click)="pop.hide()">c</b></p-popover>',
    ].join('\n'),
    {
      prime: ['Popover from popover', 'Button from button'],
      body: [
        '',
        "  @ViewChild('pop') pop?: Popover;",
        '  shut(other: Popover, event: Event): void {',
        '    this.pop?.hide();',
        '    other.show(event, this.at);',
        '    other.toggle(event, event.currentTarget);',
        '  }',
        '',
      ].join('\n'),
    },
  );
  assert.match(html, /<gog-button \[gogPopoverTrigger\]="pop">a/);
  assert.match(html, /\(click\)="load\(\); pop\.toggle\(\$event\)"/);
  assert.match(html, /<gog-popover #pop \(gogClosed\)="left\(\)"><b \(click\)="pop\.close\(\)">/);
  assert.match(ts, /pop\?: GogPopoverComponent;/);
  assert.match(ts, /other: GogPopoverComponent, event/);
  assert.match(ts, /this\.pop\?\.close\(\);/);
  assert.match(ts, /other\.open\(this\.at\);/);
  assert.match(ts, /other\.toggle\(event\);/);
  assert.doesNotMatch(ts, /primeng/);
});

test('a paginator asks for rows once, in the words its handler knows', async () => {
  const { html, ts } = await migrate(
    '<p-paginator #pager [first]="0" [rows]="size" [rowsPerPageOptions]="[10, 50]" (onPageChange)="load($event)" />' +
      '<p-paginator [first]="from" [rows]="20" (onPageChange)="from = $event.first; at = $event.page" />',
    {
      prime: ['PaginatorModule from paginator', 'Paginator from paginator'],
      body: [
        '',
        "  pager = viewChild<Paginator>('pager');",
        '  search(): void {',
        '    if ((this.pager()?.currentPage() ?? 0) === 0) this.load({ rows: this.pager()!.rows });',
        '    else this.pager()?.changePage(0);',
        '  }',
        '',
      ].join('\n'),
    },
  );
  assert.match(
    html,
    /<gog-paginator #pager \[pageSizeOptions\]="\[10, 50\]" \[pageSize\]="size" showPageSizeSelect \(gogPaginate\)="load\(\{ first: \$event\.first, rows: \$event\.pageSize, page: \$event\.page - 1 \}\)"/,
  );
  assert.match(html, /\[page\]="from \/ 20 \+ 1"/);
  assert.match(html, /from = \$event\.first; at = \(\$event\.page - 1\)/);
  assert.match(ts, /viewChild<GogPaginatorComponent>\('pager'\)/);
  assert.match(ts, /if \(\(\(\(this\.pager\(\)\?\.page\(\) \?\? 1\) - 1\)\) === 0\)/);
  assert.match(ts, /rows: this\.pager\(\)!\.pageSize\(\)/);
  assert.match(ts, /this\.pager\(\)\?\.goTo\(1\)/);
});

test('a table the class holds has the type of what is there, and only then', async () => {
  const body = [
    '',
    "  @ViewChild('t') table!: Table;",
    '  find(text: string): void {',
    "    this.table.filterGlobal(text, 'contains');",
    '    this.table.clear();',
    '    this.table.exportCSV();',
    '  }',
    '',
  ].join('\n');
  const prime = ['TableModule from table', 'Table from table'];
  const rows =
    '<ng-template #header><tr><th>A</th></tr></ng-template><ng-template #body let-r><tr><td>{{ r.a }}</td></tr></ng-template>';
  const moved = await migrate(`<p-table #t [value]="v">${rows}</p-table>`, { prime, body });
  assert.match(moved.ts, /table!: GogTableComponent<any>;/);
  assert.match(moved.ts, /this\.table\.filter\.set\(text\)/);
  // Not a member there is: the compiler has to say it.
  assert.match(moved.ts, /this\.table\.reset\(\);\s+this\.table\.exportCSV\(\)/);
  assert.doesNotMatch(moved.ts, /primeng/);

  const stuck = await migrate(`<p-table #t editMode="row" [value]="v">${rows}</p-table>`, {
    prime,
    body,
  });
  assert.match(stuck.ts, /table!: Table;/);
  assert.match(stuck.ts, /this\.table\.filterGlobal\(text, 'contains'\)/);
});

test('an <input> a class held as an element is held as the field', async () => {
  const { html, ts } = await migrate(
    '<input pInputText #box /><b (click)="go(box.value); box.value = \'\'">{{ box.value }}</b>',
    {
      prime: ['InputText from inputtext'],
      body: [
        '',
        "  @ViewChild('box') box!: ElementRef<HTMLInputElement>;",
        '  go(): void {',
        '    this.box.nativeElement.focus();',
        '    this.say(this.box?.nativeElement?.value);',
        '  }',
        '',
      ].join('\n'),
    },
  );
  assert.match(html, /go\(box\.value\(\)\); box\.value\.set\(''\)"/);
  assert.match(html, /{{ box\.value\(\) }}/);
  assert.match(ts, /box!: GogInputfieldComponent;/);
  assert.match(ts, /this\.box\.focus\(\);/);
  assert.match(ts, /this\.say\(this\.box\?\.value\(\)\);/);
});

test('a select shows the chosen option with its template', async () => {
  const { html, ts } = await migrate(
    '<p-select [options]="o" optionLabel="n"><ng-template #selectedItem let-x><b>{{ x.n }}</b></ng-template></p-select>',
    { prime: ['Select from select'] },
  );
  assert.match(
    html,
    /<ng-template gogDropdownValue \[gogDropdownValueTypeOf\]="o" let-x><b>{{ x\.n }}<\/b><\/ng-template>/,
  );
  assert.match(ts, /GogDropdownValueDirective/);
});

test('a module imports what the components it declares use', async () => {
  const tree = Tree.empty();
  tree.create(
    TS,
    "import { Component } from '@angular/core';\n@Component({ standalone: false, template: '<p-divider />' })\nexport class A {}\n",
  );
  tree.create(
    '/src/app/a.module.ts',
    "import { NgModule } from '@angular/core';\nimport { A } from './a';\n@NgModule({ declarations: [A], imports: [X] })\nexport class M {}\n",
  );
  const out = await run(tree);
  const module = out.readText('/src/app/a.module.ts');
  assert.match(module, /imports: \[X, GogDividerComponent\]/);
  assert.match(module, /import { GogDividerComponent } from '@guildofgleks\/ui\/divider';/);
  assert.doesNotMatch(out.readText(REPORT), /not standalone/);
});

test('names what still looks for the markup of PrimeNG', async () => {
  const tree = Tree.empty();
  tree.create(
    TS,
    "import { Component } from '@angular/core';\n@Component({ imports: [], template: '<p-popover /><p-dialog header=\"a\" [(visible)]=\"v\" />' })\nexport class A { x = document.querySelector('.p-dialog .p-dialog-header'); y = '.p-2'; }\n",
  );
  const directive = (selector: string, body = ''): string =>
    `import { Directive } from '@angular/core';\n${body}@Directive({ selector: '${selector}' })\nexport class D {}\n`;
  tree.create('/src/app/b.ts', directive('p-popover[appB], [appC]'));
  tree.create(
    '/src/app/c.ts',
    directive('p-dialog[appD]', "import { ConfirmDialog } from 'primeng/confirmdialog';\n"),
  );
  tree.create('/src/a.scss', '// .p-old\n:host ::ng-deep .p-dialog { .p-2 { color: red } }');
  const out = await run(tree);
  const report = out.readText(REPORT);
  assert.match(out.readText('/src/app/b.ts'), /selector: 'gog-popover\[appB\], \[appC\]'/);
  assert.match(out.readText('/src/app/c.ts'), /selector: 'p-dialog\[appD\]'/);
  assert.match(report, /`p-dialog\[appD\]`: the directive looks for an element/);
  assert.match(report, /`\.p-dialog, \.p-dialog-header`: a class of PrimeNG's markup/);
  assert.match(report, /- \/src\/a\.scss: \.p-dialog\n/);
});

test("an autocomplete's button, footer, key and panel events", async () => {
  const { html, ts, report } = await migrate(
    '<p-autocomplete [suggestions]="o" dataKey="id" [dropdown]="true" (onShow)="load()"><ng-template #footer><b>f</b></ng-template></p-autocomplete>',
  );
  assert.match(html, /dataKey="id"/);
  assert.match(html, /\[showDropdownButton\]="true"/);
  assert.match(html, /\(gogOpened\)="load\(\)"/);
  assert.match(html, /<ng-template gogAutocompleteFooter><b>f<\/b><\/ng-template>/);
  assert.match(ts, /GogAutocompleteFooterDirective/);
  assert.match(report, /its button ran the search too/);
});

test("an autocomplete's search handler takes what the search passes", async () => {
  const { html, ts } = await migrate(
    '<p-autocomplete [suggestions]="o" (completeMethod)="find($event)" />',
    {
      prime: ['AutoComplete from autocomplete', 'AutoCompleteCompleteEvent from autocomplete'],
      body: ' find(event: AutoCompleteCompleteEvent): void { this.q = event.query; } ',
    },
  );
  assert.match(html, /\(gogSearch\)="find\(\{ query: \$event \}\)"/);
  assert.match(ts, /find\(event: \{ query: string \}\)/);
  assert.doesNotMatch(ts, /primeng/);
});

// Run from the workspace root, as `npm run test:schematics` does.
const guide = readFileSync('projects/gleks/ui/PRIMENG.md', 'utf8');

test('PRIMENG.md names every tag there is a rule or a reason for', () => {
  const tags = new Set([...Object.keys(BY_HAND), ...ruleSet([], {} as ServicePlan).tags.keys()]);
  // Parts of what the page names: `p-accordion` and its panels.
  const parts = new Set(['p-accordionpanel']);
  const missing = [...tags].filter((tag) => !parts.has(tag) && !guide.includes(`\`${tag}\``));
  assert.deepEqual(missing, []);
});

test('PRIMENG.md names only tokens there are', () => {
  const css = readFileSync('projects/gleks/ui/src/styles/theme.css', 'utf8');
  const named = [...new Set(guide.match(/--gog-[a-z0-9-]+/g))];
  assert.ok(named.length > 50);
  assert.deepEqual(
    named.filter((token) => !css.includes(`  ${token}:`)),
    [],
  );
});
