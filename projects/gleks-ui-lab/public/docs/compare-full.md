# Full Technical Comparison

_Looking for the short version? See [Compare with Material and PrimeNG](/general/compare)
for the quick, visual summary — this page is the backing data: every number, the command
that produced it, and the raw byte counts, so you can check the arithmetic yourself._

Angular Material and PrimeNG are both excellent, battle-tested libraries — this isn't
about tearing them down. It's a straight, numbers-first comparison, built to answer the
question every team asks before adopting a UI library: **what does it actually cost to
bring in, and how much fighting does it take to make it look like _your_ product?**

Guild of Gleks UI ships 60 documented components against PrimeNG's 90+ and Material's
~35. That's a real, honest tradeoff — see
[What this library doesn't try to be](/general/compare-full#what-this-library-doesnt-try-to-be)
below. What follows is everything else: bundle weight, CSS weight, dependency depth,
legacy surface and theming model, all measured against the two libraries' own published
npm packages.

## Measured on

|                                      |                                                    |
| ------------------------------------ | -------------------------------------------------- |
| Date                                 | **2026-12-23** here, 2026-12-22 the other two      |
| `@guildofgleks/ui`                   | 21.23.0                                            |
| `@angular/material` / `@angular/cdk` | 22.3.4, the latest                                 |
| `primeng`                            | 21.1.10, the latest for Angular 21                 |
| Bundler                              | `esbuild` 0.28.1, `--bundle --minify --format=esm` |
| Compression                          | `node:zlib` `gzipSync`, level 9                    |
| Toolchain                            | Node 24.22.1, npm 11.19.1                          |

Sizes are reported in bytes and in KB, where **1 KB = 1024 bytes** and 1 MB = 1024 KB.
The one exception is `dist.unpackedSize`, quoted straight from the registry in bytes.

**Material and PrimeNG were measured on 2026-12-22, this library again on 2026-12-23**, for 21.23.0. Two choices about versions:

- **PrimeNG is the 21 line**, because that is the one an Angular 21 app installs, and it is the last under
  the MIT license: PrimeNG 22 is published under the PrimeUI License and asks for a license key. Editions of
  this page from September to December 2026 measured 22.1.1, so its figures here went down with the line,
  not with a release.
- **Material is its latest**, 22.3.4. The choice of line barely matters: 21.2.14, the last for Angular 21,
  puts the same four components at 153.5 KB against 152.7 KB.

**21.23.0 added `gog-gantt`, `gog-chart` and `gog-descriptions`**, and the whole library went from 285.8 KB to 325.2 KB with them. The four
components compared below went from 144.7 KB to 148.0 KB, nearly all of it in the table, which freezes columns now. 21.22.0 added `gog-timeline`,
which is 3.6 KB.

What moved on this side from 21.20.0 to 21.21.0:

- **Button, Select, Dialog and Table went from 102.0 KB to 144.7 KB gzipped**, and most of that is the table:
  46.2 KB to 76.3 KB, for column filters, resizing, reordering, row details, groups and nested rows. So the
  sum is **5% below Material's four now, where it was a third below**. Material's table has none of these, and
  PrimeNG's, which has, is 170.9 KB.
- **The whole library went from 179.5 KB to 282.2 KB**, with fourteen new components. It is no longer smaller
  than Material's four, and it was not at 21.20.0 either (152.7 KB).
- **Its stylesheet went from 34.3 KB to 41.3 KB gzipped.** It holds every component's tokens, so it grows with
  the catalogue, used or not. About half of `theme.css` is comments.
- **An app's first page got a little smaller**, since the icons an app does not name no longer load with it:
  see [Code-splitting](/general/compare-full#code-splitting).

Every figure below moves when any of these libraries publishes. Re-run the bench in the
next section against whatever is current — that is the whole point of publishing the
commands rather than the conclusions.

## Reproduce every number on this page

Roughly two minutes end to end, most of it npm. Nothing here needs an Angular workspace:
each library is installed on its own, bundled from its real published entry points, and
measured.

**1. Set up three isolated folders.** Each library has to be measured against exactly the
dependencies it brings: installed together, npm dedupes what they share and the bundles stop
reflecting what adding one library to _your_ app would actually cost.

PrimeNG's folder pins Angular 21 beside it. Its peer range is `^21`, and left alone npm pairs it with
some Angular 22 packages and stops on the conflict.

```sh
mkdir bench && cd bench
mkdir gleks material primeng

(cd gleks    && npm init -y && npm install @guildofgleks/ui@21.23.0 esbuild)
(cd material && npm init -y && npm install @angular/material@22.3.4 @angular/cdk@22.3.4 esbuild)
(cd primeng  && npm init -y && npm install primeng@21.1.10 esbuild \
  @angular/{core,common,forms,platform-browser,router,cdk}@21)
```

Swap the pinned versions for `@latest` to measure today's releases instead; check the
current ones first with `npm view @guildofgleks/ui version`, `npm view @angular/material
version`, `npm view primeng dist-tags`.

**2. Bundle.** Same `esbuild` invocation for all three — only the entry file changes. The
Angular framework and `rxjs`/`tslib` are marked external, because every Angular app pays
for those once regardless of which UI library it picks; everything else a library imports
is counted, including PrimeNG's own runtime packages and Material's `@angular/cdk`:

```sh
# from gleks/ — the root plus the five entry points it does not re-export
printf "export * from '@guildofgleks/ui';\nexport * from '@guildofgleks/ui/table';\nexport * from '@guildofgleks/ui/datepicker';\nexport * from '@guildofgleks/ui/dialog';\nexport * from '@guildofgleks/ui/scheduler';\nexport * from '@guildofgleks/ui/drawer';\nexport * from '@guildofgleks/ui/gantt';\nexport * from '@guildofgleks/ui/chart';\n" > entry-all.mjs
npx esbuild entry-all.mjs --bundle --minify --format=esm \
  --external:@angular/core --external:@angular/common --external:@angular/forms \
  --external:@angular/platform-browser --external:rxjs --external:tslib \
  --outfile=out-all.min.js

# in each folder, one file per component
for c in button select dialog table; do
  echo "export * from '@guildofgleks/ui/$c';" > entry-$c.mjs   # gleks/
  echo "export * from '@angular/material/$c';" > entry-$c.mjs   # material/
  echo "export * from 'primeng/$c';"           > entry-$c.mjs   # primeng/
done

# the invocation, run in each folder for each entry-*.mjs
npx esbuild entry-button.mjs --bundle --minify --format=esm \
  --external:@angular/core --external:@angular/common --external:@angular/forms \
  --external:@angular/platform-browser --external:rxjs --external:tslib \
  --outfile=out-button.min.js
```

**This is the recipe behind the "Entire library, gzipped" row below** — it was missing from
this page until 2026-08-28 (the folder created `entry-all.mjs` but never showed the command
that bundled it), which cost more to recover than the measurement itself did. The externals
list matters: without it, esbuild inlines Angular itself and every number in this section
balloons to megabytes.

**3. Measure.** This one-liner prints both numbers for every bundle in the folder and is
identical across platforms:

```sh
node -e "const fs=require('fs'),z=require('zlib');let m=0,g=0;
for(const f of fs.readdirSync('.').filter(f=>f.endsWith('.min.js'))){
  const b=fs.readFileSync(f),gz=z.gzipSync(b,{level:9}).length;m+=b.length;g+=gz;
  console.log(f,b.length,gz);}
console.log('SUM',m,g);"
```

**Do not substitute the `gzip` CLI for this.** `gzip -9` and `zlib.gzipSync(…, {level: 9})`
compress the same bytes to measurably different output sizes (checked 2026-08-28: 116 KB via
the CLI vs. 116 355 B via `zlib` on the same input) — same algorithm, different encoder
internals. Every number on this page is `zlib`-gzipped; mixing in a CLI-gzipped figure makes
two cells in the same table not comparable.

**4. Everything else** — package size, dependency tree, deprecated API, NgModules,
component counts — is one command each, listed in its own section below:

| Claim                  | Section                                                                  | Command                                          |
| ---------------------- | ------------------------------------------------------------------------ | ------------------------------------------------ |
| Published package size | [Package size](/general/compare-full#package-size-on-the-registry)       | `npm view <pkg> dist.unpackedSize`               |
| What gets installed    | [Dependency depth](/general/compare-full#dependency-depth)               | `npm ls --all --parseable`                       |
| Deprecated API         | [Legacy surface](/general/compare-full#legacy-surface)                   | `grep -rc '@deprecated' <pkg>/types`             |
| NgModule classes       | [Legacy surface](/general/compare-full#legacy-surface)                   | `grep -rh 'declare class.*Module\b' <pkg>/types` |
| Component counts       | [How many components](/general/compare-full#how-many-components-exactly) | `grep -o 'ɵɵComponentDeclaration<.*?, "…"'`      |
| CSS you must ship      | [The CSS nobody counts](/general/compare-full#the-css-nobody-counts)     | `wc -c <pkg>/**/*.css`                           |

## The short version

|                                           | Guild of Gleks UI                          | Angular Material                                       | PrimeNG                               |
| ----------------------------------------- | ------------------------------------------ | ------------------------------------------------------ | ------------------------------------- |
| Documented components                     | 60                                         | ~35                                                    | 90+                                   |
| Packages installed beyond Angular         | **0**                                      | 3                                                      | 8                                     |
| Runtime `dependencies` in package.json    | 1 (`tslib`)                                | 1 (`tslib`) + required `@angular/cdk` peer             | 4 + `tslib`                           |
| npm package, unpacked                     | 8 724 517 B (8.32 MB)                      | 7 707 588 B (7.35 MB) + CDK 3 580 067 B (3.41 MB)      | 11 954 596 B (11.40 MB)               |
| Button + Select + Dialog + Table, gzipped | 151 534 B (**148.0 KB**)                   | 156 324 B (**152.7 KB**)                               | 331 456 B (**323.7 KB**)              |
| **Entire library, gzipped**               | 333 034 B (**325.2 KB**)                   | _(no combined entry point)_                            | _(no combined entry point)_           |
| Required stylesheet, gzipped              | 44 751 B (43.7 KB)                         | 1 296 B (1.3 KB, M3 prebuilt theme)                    | 0 — injected at runtime from JS       |
| `@deprecated` symbols in the package      | 46 (old class names)                       | 36                                                     | 124                                   |
| …that name a removal version              | all of them, 22.0.0                        | 42 `@breaking-change` tags, 40 of them already overdue | 0 of 124                              |
| `NgModule` classes shipped                | **0**                                      | 43                                                     | 104                                   |
| Theming                                   | Plain CSS custom properties, no build step | Sass mixins / M3 system tokens                         | JS preset system (`@primeuix/styled`) |

The row worth re-reading is the four components: the same slice of each library, gzipped, is **1.03×
smaller** here than in Material and **2.19× smaller** than in PrimeNG. The whole library is 2.13×
the size of Material's four, and about the size of PrimeNG's.

## Bundle weight, measured

### The comparable slice: Button + Select + Dialog + Table

These four are the closest match across all three catalogues, bundled individually and then summed:

| Component | Gleks min                | Gleks gz                 | Material min             | Material gz              | PrimeNG min                 | PrimeNG gz               |
| --------- | ------------------------ | ------------------------ | ------------------------ | ------------------------ | --------------------------- | ------------------------ |
| Button    | 38 869 B (38.0 KB)       | 6 966 B (6.8 KB)         | 194 797 B (190.2 KB)     | 24 223 B (23.7 KB)       | 158 227 B (154.5 KB)        | 35 003 B (34.2 KB)       |
| Select    | 172 509 B (168.5 KB)     | 29 978 B (29.3 KB)       | 352 485 B (344.2 KB)     | 69 035 B (67.4 KB)       | 326 081 B (318.4 KB)        | 68 690 B (67.1 KB)       |
| Dialog    | 189 190 B (184.8 KB)     | 33 482 B (32.7 KB)       | 190 811 B (186.3 KB)     | 42 953 B (41.9 KB)       | 253 972 B (248.0 KB)        | 52 789 B (51.6 KB)       |
| Table     | 447 772 B (437.3 KB)     | 81 108 B (79.2 KB)       | 107 274 B (104.8 KB)     | 20 113 B (19.6 KB)       | 1 001 873 B (978.4 KB)      | 174 974 B (170.9 KB)     |
| **Sum**   | **848 340 B (828.5 KB)** | **151 534 B (148.0 KB)** | **845 367 B (825.6 KB)** | **156 324 B (152.7 KB)** | **1 740 153 B (1699.4 KB)** | **331 456 B (323.7 KB)** |

PrimeNG's table is the outlier of the whole comparison: on its own it gzips to 170.9 KB, because `primeng/table` is a full data grid with
filtering, grouping, frozen columns, editing, resize and reorder built in. That is a feature
difference, not waste, and this library's table has moved the same way for the same reason; see [what this library doesn't try to be](/general/compare-full#what-this-library-doesnt-try-to-be).

**Caveat, in the honest direction:** summing four independently-bundled files overstates
the real cost for an app that uses all four together, because a production bundler dedupes
the chunks they share. The true combined figure is somewhat smaller than these sums, for
all three libraries. Bundled together, the four are 92 981 B (90.8 KB) here, 101 149 B (98.8 KB) in
Material and 185 659 B (181.3 KB) in PrimeNG.

Every figure here for this library but the button's includes the 103 icons that a real app loads only when it
names one: `esbuild` puts them in the one file it was asked for. They are about 5 KB each time.

**This library had no column here until 21.20.0.** Its components were one root module, and bundling
any of them measured all of them. What an app pays is lower still, in all three cases: the published
code is partially compiled, and the Angular linker in _your_ build makes it shakable, which `esbuild`
alone does not run. [Code-splitting](/general/compare-full#code-splitting) has figures from a real CLI
build.

### Whole-library cost

Guild of Gleks UI can be imported whole — the root and the seven entry points it leaves out — so a real
"cost of everything" number exists:

| Library                                                    | Minified                    | Gzipped                     |
| ---------------------------------------------------------- | --------------------------- | --------------------------- |
| **@guildofgleks/ui** — all 72 components and 62 directives | 2 028 724 B (1981.2 KB)     | **333 034 B (325.2 KB)**    |
| @angular/material                                          | _(no combined entry point)_ | _(no combined entry point)_ |
| primeng                                                    | _(no combined entry point)_ | _(no combined entry point)_ |

Neither of the other two can produce this number, and it is not an oversight on their
part: both resolve their root `"."` export to a generated stub. Check it yourself —

```sh
cat node_modules/@angular/material/fesm2022/material.mjs   # 3 lines, exports one marker const
cat node_modules/primeng/fesm2022/primeng.mjs              # 107 bytes, `var public_api = {}`
```

so "the whole library" is not a thing you can import from either, by design.

For reference on the same bench: 21.3.0 measured 92.8 KB gzipped, 21.4.1 103.8 KB, 21.6.0
107.6 KB, 21.6.1 113.6 KB, 21.7.2 112.8 KB — the first decrease this table recorded — 21.14.0
123.1 KB, 21.15.0 129.8 KB, 21.17.0 — with `gog-avatar` and `gog-avatar-group` — 131.9 KB, 21.18.0 — with five more components —
142.2 KB, 21.19.0 — with 136 built-in icons where there were 41 — 148.3 KB, 21.20.0 — with the scheduler — 179.5 KB, 21.21.0 282.2 KB, 21.22.0 — with `gog-timeline` — 285.8 KB, and 21.23.0 — with the Gantt, the chart and the descriptions — is **325.2 KB**. The 21.7.2 decrease, for the record: `gog-card`, `gog-panel` and `gogRipple` (21.6.1) are still in the bundle; what left
is the **154-entry `GOG_DEPRECATIONS` manifest**, emptied to `[]` when 21.7.0 removed the three
abbreviated token prefixes it existed to track. 21.7.0's other headline work — the character
layer, six new theme presets — added nothing here because it is entirely `theme.css`, a
separate row below (and one that did grow). A JS bundle can shrink release over release
without the library doing any less; it just means the thing that shrank was metadata, not
component code. The growth since is the other way round — component work, not
attributed release by release here.

### Code-splitting

Tree-shaking and code-splitting are different promises: the first drops what you never import, the
second keeps what one route uses out of the first page. Measured on a fresh Angular 21.2 CLI
application (production build, estimated transfer size). The first page has one `gog-button`, and a
`loadComponent` route has `gog-table`, `gog-datepicker`, `gog-calendar` and `gog-dialog`:

| Same app, heavy four behind one lazy route | Initial     | Lazy chunk  |
| ------------------------------------------ | ----------- | ----------- |
| 21.14.0                                    | 89.0 kB     | 17.0 kB     |
| 21.20.0                                    | 79.5 kB     | 31.8 kB     |
| **21.21.0**                                | **77.0 kB** | **48.1 kB** |
| 21.21.0, no heavy route at all (the floor) | 65.1 kB     | —           |
| No library at all                          | 50.7 kB     | —           |

**Since 21.20.0 an app splits by route whichever path it imports from.** The root is nothing but
re-exports of the component and helper entry points, so the bundler puts each component in the chunk of
the route that uses it. On 21.14.0 only the heavy four's own code moved, and the paginator, select,
checkbox, scroll area and icon they draw stayed on the first page.

**12 kB is still eager**, where it was 19 kB on 21.20.0. It is what the lazy components need of modules the
first page has already: this library's shared one, and Angular's own core. The icon catalogue left it in 21.21.0:
those glyphs are a chunk of 5.2 kB that loads the first time an icon asks for one of them. The floor went up by
4.7 kB in the same release.

### Package size on the registry

What npm actually stores and unpacks, straight from the registry:

```sh
npm view @guildofgleks/ui@21.23.0 dist.unpackedSize  # 8724517
npm view @angular/material@22.3.4 dist.unpackedSize  # 7707588
npm view @angular/cdk@22.3.4 dist.unpackedSize       # 3580067
npm view primeng@21.1.10 dist.unpackedSize           # 11954596
```

This is disk, not download weight — it includes type definitions, source maps and, for
Material, Sass sources. It matters for CI cache size and `node_modules` bloat, not for
your users.

## The CSS nobody counts

Bundle comparisons usually stop at JavaScript, which flatters whichever library moves the
most styling into JS. All three put their component CSS inside the JS bundles measured
above; what differs is the **token/theme layer** you import separately:

| Library               | File                                                            | Raw                  | Gzipped            |
| --------------------- | --------------------------------------------------------------- | -------------------- | ------------------ |
| **@guildofgleks/ui**  | `styles/theme.css` (required — every token the components read) | 190 789 B (186.3 KB) | 33 988 B (33.2 KB) |
| **@guildofgleks/ui**  | `styles/index.css` (theme and nine small files beside it)       | 241 050 B (235.4 KB) | 44 751 B (43.7 KB) |
| **@angular/material** | `prebuilt-themes/azure-blue.css` (M3)                           | 7 394 B (7.2 KB)     | 1 296 B (1.3 KB)   |
| **@angular/material** | `prebuilt-themes/indigo-pink.css` (legacy M2)                   | 110 845 B (108.2 KB) | 9 665 B (9.4 KB)   |
| **primeng**           | — none; `@primeuix/styled` generates CSS at runtime             | 0 B                  | 0 B                |

```sh
find node_modules/@guildofgleks/ui/styles -name '*.css' | xargs wc -c
find node_modules/@angular/material/prebuilt-themes -name '*.css' | xargs wc -c
find node_modules/primeng -name '*.css' | wc -l    # 0

# gzipped, same zlib recipe as every other number on this page — not the `gzip` CLI
node -e "const fs=require('fs'),z=require('zlib');
console.log(z.gzipSync(fs.readFileSync('node_modules/@guildofgleks/ui/styles/theme.css'),{level:9}).length)"

# index.css is a list of @import lines; an Angular build inlines them into one stylesheet, so its
# row is the ten files concatenated in that order and gzipped together
node -e "const fs=require('fs'),z=require('zlib'),p='node_modules/@guildofgleks/ui/styles/';
const b=Buffer.concat(['theme','typography','utilities','button','menu','nav-menu','surfaces','table','ripple','input-group'].map(f=>fs.readFileSync(p+f+'.css')));
console.log(b.length,z.gzipSync(b,{level:9}).length)"
```

**Read this row against us, not for us.** Material's M3 prebuilt theme is 26× smaller
gzipped than `theme.css`, because it declares a palette and lets Sass bake the rest at
build time, while this library declares all 2 249 tokens as live custom properties so
they can be overridden at runtime with no build step. That is the trade: ~44 KB gzipped for
the whole of `index.css`, once, in exchange for retheming anything from a stylesheet or a
`style` attribute. **About half of it is still comments.** Until 21.14.0 `theme.css` carried its
whole design record as comments — release history, measurements, why each value moved — and
stripped of them it gzipped to roughly a quarter of its shipped size. 21.15.0 cut each comment
down to why the value is what it is, moved the record to the changelog, and changed no
declaration; stripped of comments `theme.css` now gzips to about half of what ships. PrimeNG
ships no stylesheet at all — its CSS is generated in the browser from the preset, which
means it is already inside the JS numbers above and costs main-thread time instead of
bytes.

## Dependency depth

The question that matters is not how many names are in `dependencies`, it is **what ends
up in `node_modules`**. Run in each bench folder:

```sh
npm ls --all --parseable | sed 's|.*node_modules/||' | sort
```

`zod` and `@standard-schema/spec` can appear in these trees. They come from `@angular/forms` and belong to
the framework, not to the library. Discounting the framework packages every Angular app already has, what each
library adds is:

| Library               | Adds           | What                                                                                                                                                                     |
| --------------------- | -------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| **@guildofgleks/ui**  | **0 packages** | `tslib` only, which Angular itself already depends on                                                                                                                    |
| **@angular/material** | **3 packages** | `@angular/cdk` (a required peer, not optional), which brings `parse5` → `entities`                                                                                       |
| **primeng**           | **8 packages** | `@angular/cdk` (+`parse5`, `entities`), `@angular/router`, `@primeuix/styled`, `@primeuix/styles`, `@primeuix/utils` (three copies, in two versions), `@primeuix/motion` |

**PrimeNG requires `@angular/cdk` too**, as a peer dependency, so "Material needs the CDK, PrimeNG
doesn't" no longer holds. PrimeNG 22 goes further, to 11 packages: it adds `@primeicons/angular`,
`@primeicons/core` and `@primeui/license-manager`.

Guild of Gleks UI implements its own overlay positioning, focus trap and roving-focus
primitives internally, which is why there is no utility library sitting underneath it the
way the CDK sits under the other two.

## Legacy surface

All three target recent Angular. The difference is what is _also_ still in the box,
counted from each package's own published type definitions:

```sh
grep -rc '@deprecated' node_modules/@angular/material/types | awk -F: '{s+=$2} END {print s}'   # 36
grep -rc '@deprecated' node_modules/primeng/types          | awk -F: '{s+=$2} END {print s}'   # 124
grep -rc '@deprecated' node_modules/@guildofgleks/ui/types | awk -F: '{s+=$2} END {print s}'  # 93

# each old class name is tagged twice, on its type and on its value, and one line is prose.
# The deprecation manifest states the real counts:
grep -rho 'currently deprecates: .*' node_modules/@guildofgleks/ui/types
# → currently deprecates: 46 symbol(s), 0 token(s)

grep -rh 'declare class.*Module\b' node_modules/@angular/material/types | wc -l                # 43
grep -rh 'declare class.*Module\b' node_modules/primeng/types          | wc -l                 # 104
grep -rh 'NgModule\|declare class.*Module\b' node_modules/@guildofgleks/ui/types | wc -l      # 0
```

|                                         | Guild of Gleks UI | Angular Material           | PrimeNG |
| --------------------------------------- | ----------------- | -------------------------- | ------- |
| `@deprecated` symbols                   | 46                | 36                         | 124     |
| Deprecations naming when they disappear | 46, in 22.0.0     | 42 `@breaking-change` tags | 0       |
| `NgModule` classes                      | 0                 | 43                         | 104     |

Restricted to the four-component slice the bundle section uses: Material 1 (`table`),
PrimeNG 11 (`button` 7, `table` 2, `select` and `dialog` 1 each), and this library 4, the old class names.

**On removal discipline.** Material annotates deprecations with `@breaking-change <major>`,
which is a real schedule and better than nothing — but 40 of its 42 tags name a major at
or below the current one (ten of them say `@breaking-change 8`), so the API is still
shipping years past its own removal date. PrimeNG's 124 say since when, for the most part, and never until when.

This library had 15, all carrying `@deprecated since <version> (<date>) — <replacement>.
Removed in <version>.` **Two had overrun that date** — `GogSelectOption` and
`GogMultiselectOption` were marked for removal in 21.4.0 and were still exported through
21.4.4. 21.5.0 removed all 15, the two overdue ones included, and added
`npm run check:deprecations` to the build: it fails on any tag whose removal version has
already been reached, so a deprecation cannot overrun its date again. The overrun is
recorded in the changelog rather than quietly re-dated.

**As of 21.21.0 the 46 class names without the `Gog` prefix are deprecated**, and so is the size `slg`. Each old
name is the same class as the new one, and all of them go in 22.0.0.

Nothing was deprecated in the five minors before that. 21.16.0 removed the last four on the date they named —
`gog-autocomplete`'s `filter`, `filterPlaceholder`, `filterPosition` and `filterEmptyMessage`,
deprecated in 21.15.0 because the field never needed them (it filters as you type and its panel has
no search box). From 21.16.0 the package follows semantic versioning, so a future deprecation is
removed no earlier than the next major. Before those four nothing had been deprecated since 21.14.0,
which removed the
second wave on the date it announced: 25 symbols that moved to the table, datepicker and dialog
entry points, three internal helpers, and three renamed tokens, each after one minor of overlap.
Before that: the last deprecation on the books was 154
CSS custom properties — three abbreviated prefixes (`--gog-btn-*`, `--gog-confirm-*`,
`--gog-ms-*`) spelled out, with every old name resolving alongside the new one for two minors
rather than one, precisely because a custom property nothing reads fails silently, which no
compiler can catch for you. 21.7.0 removed all three prefixes and their 154 old names on
schedule, so `GOG_DEPRECATIONS` — the same manifest that carried them at runtime with `since`,
`sinceDate`, `replacement` and `removedIn` — was an empty array until 21.21.0, and `npm run
check:deprecations` still runs on every build to fail it the moment a future deprecation
overruns its own stated removal version.

```sh
grep -o 'Removed in [0-9.]*' node_modules/@guildofgleks/ui/types/guildofgleks-ui.d.ts | sort | uniq -c
# →       4 Removed in 21.16.0
grep -rho '@breaking-change [0-9]*' node_modules/@angular/material/types | sort | uniq -c
```

**On NgModules.** Material and PrimeNG both predate Angular's standalone era, so every
component still ships an `NgModule` wrapper (`MatButtonModule`, `SelectModule`, …) beside
the modern standalone API — extra exported surface a tree-shaker has to prove is unused.
Guild of Gleks UI started after that shift, so there was never a module system to carry
forward: every component has been standalone, signal-based and `OnPush` from its first
commit.

## How many components, exactly

Marketing counts are hard to compare — libraries count sub-elements, directives and
services differently. Two reproducible numbers instead:

```sh
# element selectors declared by components, from the published .d.ts (works on any of the
# three — point it at the package's types/ directory). Swap ɵɵComponentDeclaration for
# ɵɵDirectiveDeclaration for the directive-selector row below.
node -e "const fs=require('fs'),p='node_modules/@guildofgleks/ui/types/';
const s=fs.readdirSync(p).map(f=>fs.readFileSync(p+f,'utf8')).join('\n');
console.log([...s.matchAll(/ɵɵComponentDeclaration<.*?,\s*\"([^\"]+)\"/g)].length)"   # 72 — every types file, not only the root's

# code entry points, from package.json's exports map, minus assets and test harnesses
node -e "const e=require('@angular/material/package.json').exports;
console.log(Object.keys(e).filter(k=>k!=='.'&&!k.includes('*')&&!k.endsWith('.css')
  &&!k.endsWith('.json')&&!k.includes('theming')&&!k.includes('testing')).length)"     # 36
```

|                                             | Guild of Gleks UI | Angular Material | PrimeNG |
| ------------------------------------------- | ----------------- | ---------------- | ------- |
| Documented components (pages on this site)  | 60                | ~35              | 90+     |
| Component selectors in the type definitions | 72                | 90               | 197     |
| Directive selectors                         | 62                | 100              | 46      |
| Code entry points                           | 70                | 36               | 262     |

The selector counts are the honest raw numbers and they flatter nobody: 72 for this library includes
sub-elements you rarely write yourself (`gog-tab`, `gog-toast-container`, `gog-confirmation-dialog`,
`gog-spinner-overlay`), and Material's 90 likewise counts every `mat-*` part of a composite component.
**The 60 on the first row is not a subset of the 72.** It counts this site's component pages; the three
directives with a page of their own (`gogTooltip`, `gogRipple`, `gogMask`) come on top, 63
pages in all. One number says what the package exports, the other what this site explains.

**This library's 70 are the root and one per component or helper**, since 21.20.0; it was 4 before.
The root re-exports all of them except `/table`, `/datepicker`, `/dialog`, `/drawer`,
`/scheduler`, `/gantt`, `/chart` and `/primeng-compat`. The package
also resolves `/shared` and three paths under it, which are its own plumbing and not an API; the row
leaves them out.

Material's 36 entry points line up almost exactly with its "~35 components" — one of them
(`./core`) is shared infrastructure rather than a component. PrimeNG's 262 do not, because
that map also exposes directives, base classes and utilities (`./base`, `./api`,
`./autofocus`, …) as separate entry points; its "90+ components" is the smaller,
component-only subset of that list.

## Theming

This is the part the numbers don't capture, and it is the actual reason this library
exists: **change one CSS custom property, or pass one input, and the component just looks
right — no rebuild, no Sass recompile, no fighting specificity.**

- **Guild of Gleks UI** — every visual value is a `--gog-*` CSS custom property, layered
  foundation → component → instance (see [Theming](/general/theming)). Retheme the whole
  library by overriding a handful of foundation tokens, restyle one component by
  overriding its own tokens, or override a single instance inline. No build step, no
  preprocessor, no JS theming API at any layer. The cost is the stylesheet measured in
  [The CSS nobody counts](/general/compare-full#the-css-nobody-counts) above — every token
  shipped as a live custom property rather than baked at build time.

  **The palettes are computed and gated rather than picked by eye**, which is the part of a
  theming model that usually goes unstated. `npm run check:contrast` measures 6 794 pairs
  across the twelve shipped themes — including every control boundary and every focus
  indicator, not only text — and `npm run check:oklch` gates the three things a WCAG ratio
  is blind to: a state step too small to perceive, a status colour that has stopped being a
  colour, and two statuses a reader cannot tell apart. Both are CI steps. A third script,
  `npm run suggest:color`, does the half a check normally leaves to you: given an ink, a
  ground and a target ratio it returns a value that clears it **holding hue and chroma**, so
  the fix is still your theme's own neutral. All three ship in the repository and run
  against a fork of any preset.

- **Angular Material** — theming is built around Sass: `mat.theme()`, palette definitions
  and per-component `-overrides` mixins. Material 3 introduced CSS-variable system tokens
  (`--mat-sys-*`) which help at the palette level, but granular per-component and
  per-instance overrides typically still route through Sass mixins or `::ng-deep`. The
  payoff is the small prebuilt theme — values are baked at build time.
- **PrimeNG** — ships a JS preset system (`@primeuix/styled`, `definePreset()`) as
  separate packages from the components. It is genuinely flexible and it is also a theming
  _engine_ to learn, applied at runtime rather than a token you set in plain CSS.

## What this library doesn't try to be

Fair is fair: PrimeNG's 90+ components include an org chart, a rich
text editor and a dozen specialized data-entry widgets this library simply doesn't have —
and its `primeng/table`, the biggest single number on this page, is a full data grid with
editing in place and export besides what this one's table does. Its charts are Chart.js, with
scatter and bubble charts, a second scale and plugins; `gog-chart`, since 21.23.0, has none of those. If
your product needs them or a spreadsheet-like grid out of the box, PrimeNG is the right tool, full stop. Material's ecosystem
maturity and first-party CDK primitives (drag-drop, virtual scroll, portals) are equally
real building blocks this library doesn't attempt to replace.

Both halves of a large collection are covered, within limits. Since 21.13.0 `gog-select`,
`gog-multiselect`, `gog-autocomplete` and `gog-table` render only the rows in view when you set
`virtualize` — off by default, and the table's version needs `maxHeight` — while `lazy` mode and
`gogLoadMore` cover the server side. Since 21.21.0 the table also filters by
column, resizes and reorders columns, opens, groups and nests rows, and since 21.23.0 it freezes columns. What is not here is editing in
place and export.

Guild of Gleks UI covers the 60 components that show up in almost every product — buttons,
forms, dates, dialogs, tables, navigation and feedback — with a small, consistent, easily
restyled surface instead of a sprawling one. Pick the tool that matches what you are
actually building.

## Caveats worth knowing before you quote these numbers

- **Externals shift the JS numbers.** Marking `@angular/*`, `rxjs` and `tslib` external is
  the fair choice — every Angular app pays for them once — but it means these are _marginal_
  costs of adding a library, not total download sizes.
- **These are the packages as published, not as your build ships them.** All three are
  partially compiled Angular libraries, and `esbuild` does not run the Angular linker that a CLI
  build applies — which is what lets unused components drop out. That is the same for all three
  libraries, so the bundles compare fairly with each other; what one component costs in a real
  app is measured separately, on the CLI, in the code-splitting section.
- **Four bundles summed ≠ four components in one app.** Real bundlers dedupe. The sums
  above are upper bounds for Material and PrimeNG; the whole-library figure for
  `@guildofgleks/ui` has no such inflation, which if anything works against it here.
- **`grep` on `types/` counts what is published, not what is reachable.** Material splits
  some declarations into `_*-chunk.d.ts` files; the totals above are recursive over the
  whole `types/` directory precisely so nothing hides in a chunk, but a per-component grep
  (`types/select.d.ts`) will under-count for that reason.
- **Deprecation counts measure tags, not severity.** One `@deprecated` on a whole component
  and one on an optional input count the same.
- **Nothing here measures runtime performance**, accessibility conformance, or API quality.
  Those matter more than bytes for most teams, and none of them can be honestly reduced to
  a number produced by a shell command.
