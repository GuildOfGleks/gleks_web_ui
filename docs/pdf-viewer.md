# `gog-pdf-viewer` — a document on the page

Target: the first minor after 21.23.2. Asked for by the owner on 2026-12-23, **approved on 2026-12-24**. Purely additive, in an entry point of its
own: `@guildofgleks/ui/pdf-viewer`.

---

## The question this plan exists to answer

**What does an app get from us that a line of HTML does not give it?** `<iframe src="contract.pdf">` shows a PDF with the browser's own viewer,
for no bytes at all. Where that is enough, it is the right answer, and `README.md` will say so. It stops being enough when:

- **It has to work on a phone.** The browser's viewer inside a page is not to be relied on there.
- **The app has to know or decide something**: which page is open, open at page 12, find a word, keep the place.
- **It has to look like the rest**: the toolbar is the browser's, in the browser's language, light on a dark theme.
- **The file is behind a login.** An iframe sends cookies and no `Authorization` header.

The component is for those four. What it draws around the page is ours; what reads the PDF is not.

---

## What it is

```html
<gog-pdf-viewer [src]="contract()" ariaLabel="Contract 17" [(page)]="page" />
```

| Input       | Type                                   | Default            | Notes                                                                   |
| ----------- | -------------------------------------- | ------------------ | ----------------------------------------------------------------------- |
| `src`       | `string \| Blob \| Uint8Array \| null` | `null`             | An address, or the bytes. For a file behind a login, see the decisions. |
| `page`      | `number`, two-way                      | `1`                | Counted from 1. Follows the scroll, and setting it scrolls there.       |
| `zoom`      | `number \| 'width' \| 'page'`, two-way | `'width'`          | `1` is the size on paper. The two words follow the size of the viewer.  |
| `fileName`  | `string`                               | from `src`         | What the download is called.                                            |
| `hideTools` | `boolean`                              | `false`            | No toolbar: a preview, or an app with buttons of its own.               |
| `ariaLabel` | `string`                               | `labels.pdfViewer` | Names the document.                                                     |

`gogLoad` carries the number of pages, `gogError` a reason: `'network'`, `'broken'`, `'password'` or `'engine'`. The height is a token,
`--gog-pdf-viewer-height`. Methods: `find(text)`, `findNext()`, `findPrevious()`.

Toolbar: the page and how many there are, the one before and the one after, zoom out and in, the two fits, search, download.

## What it costs

Measured on 2026-12-24 for `pdfjs-dist` 4.10.38, the legacy build, minified, as served with gzip:

| Part                 | Size    | When it loads                              |
| -------------------- | ------- | ------------------------------------------ |
| The engine           | 114 kB  | the first time a viewer has a `src`        |
| Its worker           | 417 kB  | with it, on a thread of its own            |
| Our part, the target | < 15 kB | with the route that has the viewer         |
| Everybody else       | 0       | an app without the viewer installs nothing |

It is by far the heaviest thing the library would stand on. There is no light engine for PDF to choose in its place, so the work is in keeping it
away from everybody who does not open one.

## Decisions

- **PDF.js, by its display API.** Its ready-made viewer (`pdf_viewer.mjs`, 72 kB, and 169 kB of CSS before compression) is not used: it brings its own
  look, page list and search, which are the parts that have to be ours. We use the canvas rendering and its text layer.
- **An optional peer dependency, imported on first use, by us.** The entry point is not re-exported from the root, as `/chart` and `/dialog` are not. That is
  a must here: a bundler resolves `import('pdfjs-dist')` before it drops unused code, so a root export would break the build of every app without it.
- **`pdfjs-dist` 4.10.38 on the 21 line, by the owner's decision**: the oldest browsers that a safe engine allows. PDF.js has two published
  flaws that let a prepared PDF run its own script on the page: CVE-2024-4367, fixed in 4.2.67, and CVE-2026-16633, from 5.6.83 to before 6.2.108.
  4.10.38 stands between them, and OSV lists nothing for it (2026-12-24). It is made for **Chrome 103 and Safari 16.4**; 5.x asks for Chrome 110, and
  6.x for 125 and Safari 18. The peer range is `^4.10.38`, whose line is closed, and another engine is refused with an error that names the version.
  What that costs: a flaw found in 4.x from now on will be fixed only in a newer line. **Look at the advisories before each release**; if one
  reaches 4.10.38, the engine moves up at once, whatever browser that costs.
- **22.0.0 takes the newest PDF.js** and the browsers it asks for (`docs/backlog.md`, _For 22.0.0_).
- **A PDF is a stranger's file, and is treated as one.** `isEvalSupported` and XFA forms are off, scripts inside the document are never run (their sandbox is not loaded),
  and a link opens only for `http`, `https` and `mailto`, with `noopener`.
- **A file behind a login is a `Blob`.** PDF.js does its own requests, so Angular's interceptors never see them. The app loads it with `HttpClient` and
  `responseType: 'blob'`, and passes that. No input for headers: it would be a second and worse place for a token. The cost is that a file
  given this way arrives whole; by address the server can send it in parts.
- **Only the pages near the window have a canvas.** An A4 page at full size on a screen of double density is 1588 by 2246 points, 14 MB; two hundred of
  them would end the tab. The rest are empty boxes of the right size, so the scrollbar is honest from the start.
- **The scroller is `gog-scroll`**, as everywhere.
- **Text can be selected, copied and read out**, from the text layer. A scan has no text, and nothing here invents it.
- **Search is ours**, over the text of the pages, a page at a time so that a long document does not freeze. Matches are boxes laid over the text, measured from
  its ranges: the CSS Custom Highlight API would need no boxes, and Safari has it only from 17.2.
- **The page stays white in a dark theme.** It is a picture of a paper, and turning its colours over would lie about stamps and photographs. The ground and the
  toolbar follow the theme.
- **The server draws the frame and the toolbar**, and the document comes in the browser.

## What the app has to do

`npm install pdfjs-dist`, and one entry in the `assets` of `angular.json` that copies the worker, the fonts and the character maps out of it, into `pdfjs/`.
The worker has to be a file with an address, and a library cannot put one there by itself. `provideGogPdfViewer({ assetsUrl })` is for an app that keeps
them elsewhere. Without the entry the viewer says so in development mode, with the lines to paste, and gives `gogError` the reason `'engine'`.

To be written down for the reader: a server must send `.mjs` as JavaScript, or the worker does not start; a strict Content Security Policy needs
`worker-src 'self'` and nothing more for a file like the trial's; a file from another origin needs CORS.

## Not in the first version

| What                               | Why                                                                                             |
| ---------------------------------- | ----------------------------------------------------------------------------------------------- |
| Print                              | Every page has to be drawn at print density first. The download opens in a program that prints. |
| Small pictures of pages, contents  | A second scroller beside the first. Nothing in the first version is in their way.               |
| Turning a page                     | Easy, and wanted for scans. The first thing to add after this.                                  |
| Filling in forms, notes, signature | That is an editor. Values already in the fields are shown.                                      |

## Iterations

| #   | What                                                                                                                                          | Status |
| --- | --------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 0   | A trial, thrown away: the engine and its worker in a clean CLI app with SSR, from a packed tarball; the CSP; a 300-page file, time and memory | ✅     |
| 1   | Pages, scroll, `page`, `zoom`, loading and errors, links, the password, the toolbar, SSR, RTL, a phone                                        | ✅     |
| 2   | Text: selecting, search, what a screen reader gets                                                                                            | ✅     |
| 3   | The `ng generate` step for `angular.json`; README, AGENTS, showcase; `check:install` with a page for it                                       | ✅     |

Iteration 0 can change this plan, and what it finds is written here before iteration 1. If the engine cannot be bundled by the CLI without a trick, the
question goes back to the owner.

## Iteration 0, as it finished (2026-12-24)

A clean app of the workspace's CLI version with SSR, and a stand-in package in `node_modules` that imports the engine as the library will. The file: 300 pages of
text, 1.35 MB, written for the trial. Chrome on a desktop, from a local server:

| What                                           | Took                         |
| ---------------------------------------------- | ---------------------------- |
| The engine arrives and starts                  | 40 to 60 ms                  |
| The document is open and its pages are counted | 250 to 370 ms from the start |
| The first page is on the screen                | 245 ms on the faster run     |
| A page of text drawn                           | 4 ms                         |
| The text of all 300 pages read, 14 400 matches | 0.4 to 0.6 s                 |

- **The CLI bundles it with no trick**, for the browser and for the server, and prerenders the page. The engine is a lazy chunk of its own, 96 kB compressed by the
  CLI's estimate, and nothing of it is in the initial load.
- **It works under a strict policy**: `default-src 'self'`, no `unsafe-eval`, no inline script. Not tried: a scan in JPEG 2000 or JBIG2, and a file with fonts in it,
  which arrive as `blob:` or `data:`. Iteration 1 tries both.
- **The worker goes to the app as `pdf.worker.min.mjs`**, with 1.4 MB of character maps and 0.8 MB of fonts beside it. They are files on the server, and none of them
  was asked for by the trial's file.
- **An app without `pdfjs-dist` fails its build with the name of the package**, which is a good message, and is why the root must not export the viewer.
- **A server that sends `.mjs` with the wrong type breaks the worker**, and the engine's words for it are "Setting up fake worker failed". The viewer has to say it better.
- **The engine clears a `javascript:` link by itself**: `url` is empty, and only `unsafeUrl` has it. We read `url` and never the other.
- **`npm install` also brings `@napi-rs/canvas`**, 37 MB on the disk of a developer and nothing in the app. It is for Node, and we do not use it.

**A trap for whoever measures next**: the engine draws in `requestAnimationFrame`, and a tab the browser holds back gave one frame a second. The first figure was 950 ms a
page, and it was the tab's.

## Decided by the owner on 2026-12-24

1. **Browsers**: as old a Chrome as a safe engine allows, so 4.10.38 now and the newest with Angular 22.
2. **The first version** as above. Print, thumbnails and turning come after, turning first.
3. **The entry in `angular.json`** is written by a schematic, `ng generate @guildofgleks/ui:pdf-viewer`, and the README has it for doing by hand.

## Iteration 1, as it finished (2026-12-24)

On the branch `pdf-viewer`, not on `master`. The entry point is 12 kB gzipped.

- **`gogError` has no `'password'`.** A protected file is not a failure: the viewer asks for the password and goes on.
- **A viewer that is hidden measures nothing.** In a closed tab every page has no height, and it reported the last one.
- **A fit goes by the size most pages have.** By the widest one, a single drawing on its side made every letter in the file
  a third smaller on a phone. A page larger than the usual one is made smaller by itself.
- **The root does not export it**, by the list in `scripts/library-sources.mjs`, beside `primeng-compat`.
- **JPEG 2000 is decoded with WebAssembly**, so a strict CSP without `'wasm-unsafe-eval'` leaves the image out, and the engine only
  whispers about it. Tried both ways with the same file. The viewer turns the engine's warnings on in development mode.

Seen in a browser: dark and light, RTL, 390 px, zoom, pinch, the page both ways, the password wrong and right, a file that did not
arrive, one that is not a PDF, a worker that is not there, and, on the production build with SSR behind `default-src 'self'`, an
embedded font and the scan. **Not tried**: a JBIG2 scan (nothing here can write one), a real phone, Chrome 103 to 110, Safari.

The changelog entry waits for the merge: the open version is a patch, and this is a minor. AGENTS.md says "since 21.24.0", which
has to follow if the number becomes another one.

## Iteration 2, as it finished (2026-12-24)

- **The text is the engine's `TextLayer` without its stylesheet**, laid out once per page. Its sizes hang on `--scale-factor`, so a zoom does
  not touch it and a selection survives. It leaves a canvas in `<body>` to measure letters, which that stylesheet would have hidden; we hide it.
- **A drag over the gaps between spans** makes a browser select to the end of the page. `pdf-selection.ts` keeps it steady the way PDF.js's own viewer does.
- **The text of a page that is part of a selection stays** when the page goes far away, or the copy would lose it.
- **Matches are boxes**, measured from ranges of that text and kept as shares of the page. They can be a pixel or two off the drawn letters:
  the text is in a face of the browser's, stretched to the width of the line.
- **Ctrl+F is taken only while the focus is in the viewer**, by the key's place and not its letter, so that it works in a Cyrillic layout.
- A zoom goes in and out around the middle of what is in sight, across as well as down.

Our part is 12 kB minified and gzipped. Seen in a browser: pages turned by 90, 180 and 270 degrees, a match over two lines, selecting with a mouse and
through a zoom, all of it under the strict CSP. **Not tried**: a screen reader, Safari, Firefox, selecting on a phone.
**Known limit**: a word hyphenated over two lines is not found whole.

## Iteration 3, as it finished (2026-12-24)

- **`ng generate @guildofgleks/ui:pdf-viewer`** adds `pdfjs-dist` to `package.json` and three entries to `assets`, for every application or for `--project`. A second run changes
  nothing. An engine of another version is left alone, with a warning: it may be there for something else.
- Its spec holds the version it installs to the one in the library's `peerDependencies`. With Angular 22 both move together, and so does `SUPPORTED` in `pdf-engine.ts`.
- **`check:install` passed** against 21.23.1: 9 files more and none fewer; a page with the viewer in a clean SSR app, set up by that command alone, draws a file and finds a word in it.
  The page loads 41 kB on demand, the controls of its toolbar included, and the engine is not in the first load.

### Before the merge

The changelog entry, under a minor (AGENTS.md, README.md and `lab-after-publish.md` say 21.24.0), the new `rotate` icon in it, and the entry points in `CLAUDE.md`:

> - **`gog-pdf-viewer`**, from `@guildofgleks/ui/pdf-viewer`: a PDF on the page, with paging, zoom, text that can be selected, search, links, a password and a download. It needs
>   `pdfjs-dist`, which `ng generate @guildofgleks/ui:pdf-viewer` installs and sets up. An app that does not use it installs nothing.

## Turning, added on 2026-12-24

`rotation`, two-way, in degrees clockwise on top of the angle that the file gives a page, and a button that adds a quarter. All pages turn together: a scan is
usually wrong as a whole. The reader stays on the page, at its top. The angle stays for the next file, as the zoom does; the app sets it back if it wants to. The
download is the file as it came.

Found on the way and fixed: a match of the search was scrolled to again each time its page came near, and pulled the reader back. It is once for every step now.

Next: printing and thumbnails.
