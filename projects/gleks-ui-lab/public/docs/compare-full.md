# Full Technical Comparison

_The short version is [Compare with Material and PrimeNG](/general/compare). This page has every number behind it, the
command that produced it, and what the number does not say._

**In one paragraph:** Angular Material is the lightest of the three by a little, and the most mature. PrimeNG has the most
components. This library takes the least code to write, adds no other package to your app, and is restyled with plain
CSS variables.

## Measured on

|                                      |                                                       |
| ------------------------------------ | ----------------------------------------------------- |
| Date                                 | 2026-12-23, all three                                 |
| Angular                              | 21.2, for all three                                   |
| `@guildofgleks/ui`                   | 21.23.0                                               |
| `@angular/material` / `@angular/cdk` | 21.2.14                                               |
| `primeng`                            | 21.1.10, with `@primeuix/themes` 2.0.3                |
| Tools                                | Angular CLI 21.2, `esbuild` 0.28.1, Node 24.21.0      |
| Compression                          | `node:zlib` `gzipSync`, level 9, unless it says other |

**Everything here is for Angular 21.** Each library is the latest version that an Angular 21 app can install. Material 22 and
PrimeNG 22 need Angular 22. PrimeNG 21 is under the MIT license; PrimeNG 22 is under the PrimeUI License, which is free only
for small organizations and for non-commercial use.

1 KB is 1024 bytes. The Angular CLI prints kB of 1000 bytes, and where a figure is the CLI's own, it is written kB.

## The short version

|                                           | Guild of Gleks UI       | Angular Material            | PrimeNG                    |
| ----------------------------------------- | ----------------------- | --------------------------- | -------------------------- |
| Four components in a real app, JavaScript | 88.9 KB                 | 96.8 KB                     | 183.1 KB                   |
| …and the stylesheet                       | 19.8 KB                 | 1.2 KB                      | 0, it is in the JavaScript |
| **…together, gzipped**                    | **108.7 KB**            | **98.0 KB**                 | **183.1 KB**               |
| Lines of template for the same page       | **8**                   | 25                          | 18                         |
| Packages it adds to an Angular app        | **0**                   | 3                           | 8                          |
| Documented components                     | 60                      | ~35                         | 90+                        |
| Theming                                   | CSS variables, no build | Sass mixins, or a ready CSS | a preset in JavaScript     |
| `@deprecated` symbols                     | 46, all until 22.0.0    | 39                          | 124                        |
| `NgModule` classes                        | **0**                   | 43                          | 104                        |
| Test harnesses for your tests             | none                    | **yes**                     | none                       |

## Bundle weight, measured

### Four components in a real app

One page with a button, a select, a table of two columns and a dialog, built by the Angular CLI for production. The figure is
what the library adds: the same app with only a heading, 30.8 KB, is taken away.

| Gzipped              | JavaScript | Stylesheet | Together                 |
| -------------------- | ---------- | ---------- | ------------------------ |
| **Angular Material** | 99 101 B   | 1 275 B    | **100 376 B (98.0 KB)**  |
| **@guildofgleks/ui** | 91 023 B   | 20 257 B   | **111 280 B (108.7 KB)** |
| **PrimeNG**          | 187 504 B  | 0          | **187 504 B (183.1 KB)** |

- **Material is about 10% lighter.** This library's JavaScript is smaller, and its stylesheet is larger by more than that. The
  stylesheet holds the variables of all 60 components, used or not. It is loaded once, and it does not grow with your app.
- **PrimeNG is 1.7 times heavier than this library.** Its styles are part of the JavaScript, for every component the preset has.
- **The three tables are not the same table.** Material's draws rows. Sorting and pages are separate directives, not counted here, and it
  has no column filters, no resizing and no nested rows. This library's table has all of these inside, and so does PrimeNG's.
  You pay for them here on a page with a plain table too.

### The same page in code

These are the files that were built and measured, whole.

**Guild of Gleks UI**, 8 lines of template:

```ts
import { Component, signal } from '@angular/core';
import { GogButtonComponent, GogSelectComponent } from '@guildofgleks/ui';
import { GogDialogComponent, GogDynamicDialogComponent } from '@guildofgleks/ui/dialog';
import { GogColumn, GogTableComponent } from '@guildofgleks/ui/table';

@Component({
  selector: 'app-root',
  imports: [
    GogButtonComponent,
    GogSelectComponent,
    GogDialogComponent,
    GogDynamicDialogComponent,
    GogColumn,
    GogTableComponent,
  ],
  template: `
    <gog-button (gogClick)="open.set(true)">Open</gog-button>
    <gog-select label="City" [options]="cities" [(value)]="city" />
    <gog-table ariaLabel="Clients" [value]="clients">
      <gog-column field="name" header="Name" />
      <gog-column field="city" header="City" />
    </gog-table>
    <gog-dialog title="Hello" [(open)]="open">Text</gog-dialog>
    <gog-dynamic-dialog />
  `,
})
export class App {
  readonly cities = ['Kyiv', 'Lviv', 'Odesa'];
  readonly clients = [
    { name: 'Atlas', city: 'Kyiv' },
    { name: 'Borealis', city: 'Lviv' },
  ];
  readonly city = signal<string | null>(null);
  readonly open = signal(false);
}
```

**Angular Material**, 25 lines of template:

```ts
import { Component, inject } from '@angular/core';
import { MatButtonModule } from '@angular/material/button';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatSelectModule } from '@angular/material/select';
import { MatTableModule } from '@angular/material/table';

@Component({
  selector: 'app-root',
  imports: [MatButtonModule, MatDialogModule, MatSelectModule, MatTableModule],
  template: `
    <button mat-flat-button (click)="dialog.open(hello)">Open</button>
    <mat-form-field>
      <mat-label>City</mat-label>
      <mat-select [(value)]="city">
        @for (name of cities; track name) {
          <mat-option [value]="name">{{ name }}</mat-option>
        }
      </mat-select>
    </mat-form-field>
    <table mat-table aria-label="Clients" [dataSource]="clients">
      <ng-container matColumnDef="name">
        <th mat-header-cell *matHeaderCellDef>Name</th>
        <td mat-cell *matCellDef="let client">{{ client.name }}</td>
      </ng-container>
      <ng-container matColumnDef="city">
        <th mat-header-cell *matHeaderCellDef>City</th>
        <td mat-cell *matCellDef="let client">{{ client.city }}</td>
      </ng-container>
      <tr mat-header-row *matHeaderRowDef="columns"></tr>
      <tr mat-row *matRowDef="let client; columns: columns"></tr>
    </table>
    <ng-template #hello>
      <h2 mat-dialog-title>Hello</h2>
      <mat-dialog-content>Text</mat-dialog-content>
    </ng-template>
  `,
})
export class App {
  readonly dialog = inject(MatDialog);
  readonly columns = ['name', 'city'];
  readonly cities = ['Kyiv', 'Lviv', 'Odesa'];
  readonly clients = [
    { name: 'Atlas', city: 'Kyiv' },
    { name: 'Borealis', city: 'Lviv' },
  ];
  city: string | null = null;
}
```

**PrimeNG**, 18 lines of template:

```ts
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ButtonModule } from 'primeng/button';
import { DialogModule } from 'primeng/dialog';
import { SelectModule } from 'primeng/select';
import { TableModule } from 'primeng/table';

@Component({
  selector: 'app-root',
  imports: [FormsModule, ButtonModule, DialogModule, SelectModule, TableModule],
  template: `
    <p-button label="Open" (onClick)="open = true" />
    <label for="city">City</label>
    <p-select inputId="city" [options]="cities" [(ngModel)]="city" />
    <p-table [value]="clients">
      <ng-template #header>
        <tr>
          <th>Name</th>
          <th>City</th>
        </tr>
      </ng-template>
      <ng-template #body let-client>
        <tr>
          <td>{{ client.name }}</td>
          <td>{{ client.city }}</td>
        </tr>
      </ng-template>
    </p-table>
    <p-dialog header="Hello" [modal]="true" [(visible)]="open">Text</p-dialog>
  `,
})
export class App {
  readonly cities = ['Kyiv', 'Lviv', 'Odesa'];
  readonly clients = [
    { name: 'Atlas', city: 'Kyiv' },
    { name: 'Borealis', city: 'Lviv' },
  ];
  city: string | null = null;
  open = false;
}
```

To add sorting to a column here, write `sortable` on it. For filters under the titles, pages, resizing and a selection, put
`showColumnFilters`, `[pageSize]="20"`, `resizable` and `selectionMode="multiple"` on the table. See [Table](/components/table).

### Measure it yourself

```sh
npx @angular/cli@21 new app --defaults --ssr=false --style=css && cd app
npm install @guildofgleks/ui@21.23.0
npm install @angular/material@21.2.14 @angular/cdk@21.2.14
npm install primeng@21.1.10 @primeuix/themes@2.0.3
```

Take the `budgets` out of `angular.json`, since PrimeNG passes the default limit. Then, for each library, put its file above in
`src/app/app.ts`, give it its theme, and build:

| Library          | Theme                                                                                           |
| ---------------- | ----------------------------------------------------------------------------------------------- |
| Guild of Gleks   | `@import '@guildofgleks/ui/styles/index.css';` in `src/styles.css`                              |
| Angular Material | `@import '@angular/material/prebuilt-themes/azure-blue.css';` in `src/styles.css`               |
| PrimeNG          | `providePrimeNG({ theme: { preset: Aura } })` in `app.config.ts`, and an empty `src/styles.css` |

For the app without a library, `app.ts` has the template `<h1>Hello</h1>` and no imports.

```sh
npx ng build
node -e "const fs=require('fs'),z=require('zlib'),d='dist/app/browser/';
const h=fs.readFileSync(d+'index.html','utf8');
for(const f of new Set([...h.matchAll(/(?:src|href)=\"([^\"]+\.(?:js|css))\"/g)].map(m=>m[1])))
  console.log(f,z.gzipSync(fs.readFileSync(d+f),{level:9}).length)"
```

### One component at a time

The packages as they are published, bundled one by one with `esbuild`, Angular itself left out. It shows where the weight of each library is. For what an app
pays, take the table above: the CLI leaves out unused code that `esbuild` keeps, and adds the theme and some more of Angular.

| Gzipped      | Guild of Gleks UI  | Angular Material   | PrimeNG              |
| ------------ | ------------------ | ------------------ | -------------------- |
| Button       | 6 966 B (6.8 KB)   | 23 462 B (22.9 KB) | 35 003 B (34.2 KB)   |
| Select       | 29 978 B (29.3 KB) | 69 463 B (67.8 KB) | 68 690 B (67.1 KB)   |
| Dialog       | 33 482 B (32.7 KB) | 41 956 B (41.0 KB) | 52 789 B (51.6 KB)   |
| Table        | 81 108 B (79.2 KB) | 22 305 B (21.8 KB) | 174 974 B (170.9 KB) |
| **All four** | 92 981 B (90.8 KB) | 99 503 B (97.2 KB) | 185 481 B (181.1 KB) |

The last row is one bundle with all four, and not the sum: they share code. Stylesheets are not in this table. In this library's
figures for the select, the dialog and the table are about 5 KB of icons that an app loads only when it names one.

```sh
# in a folder of its own for each library, with esbuild@0.28.1 installed too:
#   @guildofgleks/ui@21.23.0
#   @angular/material@21.2.14 @angular/cdk@21.2.14 @angular/{core,common,forms,platform-browser}@21
#   primeng@21.1.10 @angular/{core,common,forms,platform-browser,router,cdk}@21
LIB=@guildofgleks/ui     # or @angular/material, or primeng

rm -f entry-*.mjs
for c in button select dialog table; do
  echo "export * from '$LIB/$c';" > entry-$c.mjs
  echo "export * from '$LIB/$c';" >> entry-four.mjs
done
for c in button select dialog table four; do
  npx esbuild entry-$c.mjs --bundle --minify --format=esm --outfile=out-$c.min.js \
    --external:@angular/core --external:@angular/common --external:@angular/forms \
    --external:@angular/platform-browser --external:rxjs --external:tslib
  node -e "const b=require('fs').readFileSync('out-$c.min.js');
  console.log('$c',b.length,require('zlib').gzipSync(b,{level:9}).length)"
done
```

Measure with `zlib` as here. The `gzip` command gives slightly different sizes.

### The whole library

All of this library, the root and the seven entry points beside it, is 333 034 B gzipped (**325.2 KB**), bundled the same way. No app
loads that much. It is here because it is the upper limit. Material and PrimeNG publish no entry point with everything in it, so
there is nothing to set beside it.

### Code-splitting

With all three libraries, a component used only behind a lazy route loads with that route. This is how it goes with this one. The first page has a `gog-button`;
a lazy route has the table, the datepicker, the calendar and the dialog. JavaScript only, the CLI's own estimate of the
transfer, which is compressed harder than gzip; the stylesheet is 17.0 kB more in each row but the last:

| The same app, 21.23.0        | First page  | Lazy route  |
| ---------------------------- | ----------- | ----------- |
| With the four behind a route | **78.3 kB** | **51.9 kB** |
| Without them                 | 65.1 kB     | —           |
| Without the library          | 50.8 kB     | —           |

So the button and what every component shares cost 14 kB, and another 13 kB of the lazy route's needs stays on the first page. It makes
no difference whether you import from `@guildofgleks/ui` or from a component's own path.

## The CSS nobody counts

All three keep the CSS of a component in its JavaScript. The theme is what differs:

| Library               | File                             | As published, gzipped | In a build, gzipped    |
| --------------------- | -------------------------------- | --------------------- | ---------------------- |
| **@guildofgleks/ui**  | `styles/index.css`               | 44 751 B (43.7 KB)    | **20 257 B (19.8 KB)** |
| **@angular/material** | `prebuilt-themes/azure-blue.css` | 1 296 B (1.3 KB)      | **1 275 B (1.2 KB)**   |
| **primeng**           | none, the CSS is made at runtime | 0                     | 0                      |

More than half of this library's file is comments, for whoever reads it, and the build removes them. What stays is mostly CSS variables,
over 2 200 of them, one for nearly every colour, size and space of every component. Material's file sets its shared variables only, and each
component brings the rest. PrimeNG makes its CSS in the browser from the preset, so its weight is in the JavaScript above.

## Dependency depth

What an Angular 21 app has in `node_modules` after the install and did not have before:

| Library               | Adds           | What                                                                                                           |
| --------------------- | -------------- | -------------------------------------------------------------------------------------------------------------- |
| **@guildofgleks/ui**  | **0 packages** | It needs `tslib`, which Angular has already                                                                    |
| **@angular/material** | **3 packages** | `@angular/cdk`, and with it `parse5` and `entities`                                                            |
| **primeng**           | **8 packages** | Those three, `@primeuix/styled`, `styles`, `utils` and `motion`, and `@primeuix/themes`, which has the presets |

PrimeNG also needs `@angular/router`, which is not counted, since the CLI puts it in a new app.

```sh
npm ls --all --parseable | sed 's|.*node_modules/||' | sort -u
```

This library positions its overlays and keeps the focus in a dialog with code of its own, and so does PrimeNG. Material takes that from the
CDK, which is older and has been through more.

### Package size on the registry

It is what lies in `node_modules`, with types, source maps and Sass sources, and not what a user downloads.

```sh
npm view @guildofgleks/ui@21.23.0 dist.unpackedSize  # 8724517, 8.3 MB
npm view @angular/material@21.2.14 dist.unpackedSize # 7941113, 7.6 MB
npm view @angular/cdk@21.2.14 dist.unpackedSize      # 3708088, 3.5 MB
npm view primeng@21.1.10 dist.unpackedSize           # 11954596, 11.4 MB
```

## Legacy surface

|                             | Guild of Gleks UI | Angular Material                       | PrimeNG |
| --------------------------- | ----------------- | -------------------------------------- | ------- |
| `@deprecated` symbols       | 46                | 39                                     | 124     |
| Notes that say when it goes | all 46, in 22.0.0 | 45, for 43 of which the version is out | 0       |
| `NgModule` classes          | 0                 | 43                                     | 104     |

This library's 46 are the class names from before the `Gog` prefix, such as `ButtonComponent` for `GogButtonComponent`. A build check fails when one
outlives the version it names. In Material `@breaking-change` marks more than deprecations, so its second row is longer than its first.

Material and PrimeNG are older than standalone components and keep an `NgModule` for each. That is no weight in your
app, since the build removes it. This library never had modules.

```sh
grep -rh '@deprecated' node_modules/@angular/material/types | wc -l                       # 39
grep -rh '@deprecated' node_modules/primeng/types | wc -l                                 # 124
grep -rhoE '@breaking-change [0-9]+' node_modules/@angular/material/types | sort | uniq -c  # 45
grep -rhoE 'declare class.*Module\b' node_modules/@angular/material/types | wc -l         # 43
grep -rhoE 'declare class.*Module\b' node_modules/primeng/types | wc -l                   # 104

# here each old name is tagged twice, as a type and as a value, so the package says the count itself
grep -rho 'currently deprecates: .*' node_modules/@guildofgleks/ui/types                  # 46 symbol(s)
```

## How many components, exactly

|                                            | Guild of Gleks UI | Angular Material | PrimeNG |
| ------------------------------------------ | ----------------- | ---------------- | ------- |
| Components on the documentation site       | 60                | ~35              | 90+     |
| Component selectors in the published types | 72                | 90               | 197     |
| Directive selectors                        | 62                | 99               | 46      |

The first row is the one to compare, and each site draws the line for itself. This one has three pages more, for directives: `gogTooltip`,
`gogRipple` and `gogMask`. The other rows count parts too, such as `gog-tab` or every `mat-*` piece of a card, and PrimeNG's icons.

```sh
# for directives, put Directive in place of Component
node -e "const fs=require('fs'),p='node_modules/@guildofgleks/ui/types/';
const s=fs.readdirSync(p).map(f=>fs.readFileSync(p+f,'utf8')).join('\n');
console.log([...s.matchAll(/ɵɵComponentDeclaration<.*?,\s*\"([^\"]+)\"/g)].length)"   # 72
```

## Theming

- **Guild of Gleks UI**: every colour, size and space is a `--gog-*` CSS variable. Change a few to restyle the library, one to
  restyle a component, or set it on a single element. It works in the browser, with no Sass and no `::ng-deep`. Twelve themes come with the package, and
  every pair of colours in them is checked for contrast. See [Theming](/general/theming).
- **Angular Material**: `mat.theme()` in Sass, and `overrides` mixins for each component, which set CSS variables too. Or a ready
  CSS file, as measured here.
- **PrimeNG**: a preset in JavaScript, changed with `definePreset()`, and design tokens as CSS variables.

## What this library doesn't try to be

**Take Angular Material** when you want Google's design, the smallest bundle, test harnesses, or a library that has been in
production for ten years. Its CDK has building blocks this library does not offer you: drag and drop, portals, a virtual scroll for
your own lists.

**Take PrimeNG** when you need a component that is not here: a text editor, an org chart, a table that is edited in place or
exported. Its charts are Chart.js, with scatter and bubble charts and a second scale; [`gog-chart`](/components/chart) has none of these.

**Take this one** when you want to write little and restyle with CSS, and need more than Material has. A
[scheduler](/components/scheduler), a [Gantt](/components/gantt), a [chart](/components/chart), a [file upload](/components/file-upload), a
[tree select](/components/tree-select), a [picklist](/components/picklist), a [timeline](/components/timeline), a [splitter](/components/splitter) and an
[input mask](/components/mask) are here and not in Material.

It is also the youngest of the three, with the fewest users. If that matters more to you than
the rest, believe it.

## Caveats worth knowing before you quote these numbers

- **One small page is not your app.** The more components you use, the less the fixed part weighs: the stylesheet here, the CDK in
  Material, the preset in PrimeNG. Build your own page before you decide on size.
- **Fewer lines are not always better.** Material's table takes more to write because you put every cell together yourself, and that is what you want
  when the cells are unusual.
- **Nothing here measures speed, accessibility or the quality of an API.** For most teams they matter more than 10 KB.
- **The numbers are of one day.** Each release moves them, and the commands above give today's.
