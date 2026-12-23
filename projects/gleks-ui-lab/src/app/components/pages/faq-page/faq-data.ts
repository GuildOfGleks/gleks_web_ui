import { slugify } from '../../shared/markdown/markdown-renderer';

/**
 * The FAQ's content, previously `public/docs/faq.md`.
 *
 * Answers are still **markdown strings**, rendered by `app-markdown` exactly as the file was —
 * links, tables, code blocks and the `since` chips all keep working, and writing an answer is
 * still writing prose rather than markup. What changed is the container: each question is now a
 * `gog-collapsible` instead of an `h3`.
 *
 * Ids come from the same `slugify` the markdown renderer uses for headings, so every anchor that
 * pointed at a question in the old page still resolves — `/general/faq#whats-deprecated-right-now-and-when-does-it-go`
 * is linked from the first answer on this very page.
 */
export interface FaqItem {
  /** Anchor id — derived from the question, never written by hand. */
  readonly id: string;
  readonly question: string;
  /** Markdown. */
  readonly answer: string;
}

export interface FaqSection {
  readonly id: string;
  readonly title: string;
  readonly items: readonly FaqItem[];
}

const item = (question: string, answer: string): FaqItem => ({
  id: slugify(question),
  question,
  answer: answer.trim(),
});

const section = (title: string, items: readonly FaqItem[]): FaqSection => ({
  id: slugify(title),
  title,
  items,
});

export const FAQ_SECTIONS: readonly FaqSection[] = [
  section('General', [
    item(
      'Is this ready for production?',
      `
Yes, and since **21.16.0** its version numbers say how much an upgrade can change. The package
follows [semantic versioning](https://semver.org/): a **patch** only fixes, a **minor** only adds —
a new component, input, token or config key — and only a **major** breaks
([21.21.0 made one exception](/general/faq#whats-the-versioning-policy)). The major follows
Angular's: \`21.x\` is the Angular 21 line, and a breaking change waits for the next one. Anything
that will go is deprecated first, in a minor, with \`@deprecated\` in the typings and an entry in
\`GOG_DEPRECATIONS\` — see
[what's deprecated right now](/general/faq#whats-deprecated-right-now-and-when-does-it-go).

So \`^21.16.0\` is a safe range. Before 21.16.0 a minor could carry a breaking change, and each one
that did is called out in the [Changelog](https://github.com/GuildOfGleks/gleks_web_ui/blob/master/projects/gleks/ui/CHANGELOG.md)
with a migration note; 21.16.0 carried the last one.
`,
    ),
    item(
      'Which Angular versions does it support?',
      `
**Angular 21.2 and 22**, from one package — \`peerDependencies\` are \`^21.2.0 || ^22.0.0\` for
\`@angular/core\`, \`@angular/common\`, \`@angular/forms\` and \`@angular/platform-browser\`. The
library ships partial-compiled (Ivy partial mode), which is forward-compatible with the next
major without a separate build.

The \`|| ^22.0.0\` half arrived in **21.5.0**. Before it, the range was \`^21.2.0\` alone and npm
refused to install into an Angular 22 app that would otherwise have built and run fine, so every
such consumer needed an \`overrides\` / \`resolutions\` entry. If you have one, delete it.

Nothing older than 21.2. The library was built after standalone components, signals and
\`OnPush\`-by-default became the normal way to write Angular, so there was never a reason to also
support the NgModule-era API surface older libraries still carry. If your app is on an older
Angular version, upgrade first — there's no compatibility build.
`,
    ),
    item(
      'Does it depend on Angular CDK or Material?',
      `
No. The only runtime dependency is \`tslib\`, the standard helper library almost every compiled
TypeScript package ships. Overlay positioning, focus trapping and roving-focus keyboard
navigation are all implemented directly in the library rather than pulled in from CDK — see
[the full technical comparison](/general/compare-full) for exactly what that saves in bundle
weight.
`,
    ),
    item(
      'Can I import just a few components, or does it pull in everything?',
      `
Just what you import. Every component is standalone and the package sets \`"sideEffects":
false\`, so a production bundler tree-shakes out anything you don't reference — importing
\`GogButtonComponent\` alone doesn't pull in the other 59 components.

**It also splits by route**, since 21.20.0. A component used only behind a lazy route ships in that
route's chunk, whether you import it from the root or from its own entry point
(\`@guildofgleks/ui/select\`). Before that the root was one module, and everything you used from it
landed in the initial bundle. The table, the datepicker and calendar, the dialog, the drawer, the
scheduler, the Gantt and the chart are only on their own paths: \`/table\`, \`/datepicker\`, \`/dialog\`,
\`/drawer\`, \`/scheduler\`, \`/gantt\` and \`/chart\`. Icons load by themselves <span class="since" title="Added in 21.21.0">21.21.0</span>:
39 come with the components that draw them, and the other 103 are a chunk of 5 KB, \`/icons\`, that is
fetched the first time you name one of them.

Measured on a fresh app with one button on the first page and the table, datepicker, calendar and
dialog behind a lazy route: 77.0 kB initial and 48.1 kB lazy, against 89.0 and 17.0 kB on 21.14.0.
[The full comparison](/general/compare-full#code-splitting) says what is still eager.
`,
    ),
    item(
      'Does it work with reactive forms?',
      `
Yes, and with template-driven ones. Every control implements \`ControlValueAccessor\` —
input field, textarea, select, multiselect, autocomplete, checkbox, radio group, toggle,
slider, datepicker, number field, one-time code, tree select, picklist, rating, file upload and the
button-toggle group — so \`[formControl]\`, \`formControlName\` and
\`[(ngModel)]\` all work, along with \`disabled\` state, \`touched\`/\`dirty\` and validators.

\`\`\`html
<gog-inputfield
  label="Email"
  formControlName="email"
  errorMessage="A valid email is required"
  errorDisplay="auto"
/>
\`\`\`

\`errorDisplay="auto"\` is the part worth knowing: with a form control attached, the field shows
the message once the control is **touched and invalid**, so you supply the text and not the
timing. The default is \`'manual'\`, where the message shows for as long as \`errorMessage\` is
non-empty and you decide when to clear it. Set the default for a whole app with
\`GOG_CONFIG.control.errorDisplay\`.
`,
    ),
    item(
      'Does it work in a zoneless app?',
      `
Yes. There is **no \`NgZone\` reference anywhere in the published package** — every component is
signal-based and \`OnPush\`, and state changes are pushed through signals rather than discovered
by a zone patching the runtime. Nothing here needs \`zone.js\` to be loaded, so the library
behaves the same whether your app is zoneless or still zone-based.
`,
    ),
    item(
      'Does it pull in @angular/router?',
      `
No, and deliberately not. A component library that imports the router forces it on apps that
don't route. Where a link is genuinely the right element — a nav button, a "Back to list" — use
the **\`[gogButton]\`** directive <span class="since" title="Added in 21.4.0">21.4.0</span>
on your own \`<a>\` and keep whatever directives that anchor already has, \`routerLink\` included:

\`\`\`html
<a gogButton variant="secondary" routerLink="/settings">Settings</a>
\`\`\`

The directive applies the same classes \`gog-button\` renders; the styles for them live in the
global \`styles/button.css\`, because Angular's emulated encapsulation could never reach an
element declared in your template. Use the **component** when the button acts on the page (it
has \`loading\`, \`debounce\` and \`gogClick\`), the **directive** when the element must be a link.
`,
    ),
    item(
      'How do I translate the library into another language?',
      `
\`GOG_CONFIG.labels\` <span class="since" title="Added in 21.3.2">21.3.2</span>. Every fixed
string the library renders that you never write markup for — the clear buttons, the paginator's
page names, the calendar's "Today", the table's selection checkboxes — is set once there rather
than per instance. See [Global Configuration](/general/global-config) for the full list and the
one field that takes a formatter instead of a string.
`,
    ),
    item(
      'Do I have to give every field an inputId?',
      `
No — since 21.3.2 <span class="since" title="Added in 21.3.2">21.3.2</span> every form control
generates its own \`id\` and wires its \`<label for>\` to it. Set \`inputId\` only when something
**outside** the component has to reference the field: your own \`<label for>\`, an
\`aria-describedby\` on a sibling, or a test hook. Before this, omitting it produced a silently
unlabelled field.
`,
    ),
    item(
      'Can I write <gog-checkbox disabled> instead of [disabled]="true"?',
      `
Yes, on every boolean input <span class="since" title="Added in 21.15.0">21.15.0</span> — \`<gog-checkbox
disabled>\`, \`<gog-select clearable>\`, \`<gog-table stickyHeader>\`. Before 21.15.0 only ten inputs
accepted the bare attribute and the rest failed \`strictTemplates\` with "Type 'string' is not
assignable to type 'boolean'". The string \`"false"\` is \`false\`, and an input that falls back to
\`GOG_CONFIG\` when unset still does so when the attribute is absent. Two kinds are left as they
were: models such as \`checked\` and \`open\`, and inputs where \`null\` means "no attribute"
(\`ariaPressed\`, \`ariaExpanded\`, \`gog-chip\`'s \`selected\`, \`spellcheck\`).
`,
    ),
    item(
      'Can I use my own icons?',
      `
Yes — register them once with \`provideGogIcons(...)\`
<span class="since" title="Added in 21.4.0">21.4.0</span> and use the name
anywhere a built-in one goes. A registered name also overrides a built-in of the same name,
which is how you swap the library's glyph set for your own without touching call sites. See the
[Icon](/components/icon) page — including the rule about what SVG is safe to register.
`,
    ),
    item(
      'Does it support server-side rendering (SSR)?',
      `
Yes — this documentation site itself is an SSR Angular app built against the published
package. Anything that touches \`window\`, \`document\` or measures real layout (the scroll
component's thumb sizing, the theme generator's live preview) is guarded with Angular's
\`isPlatformBrowser\`/\`afterNextRender\`, so it renders safely on the server and picks up the
real behavior once hydrated on the client.
`,
    ),
    item(
      'What browsers does it support?',
      `
Whatever Angular's own ["Baseline" browser policy](https://angular.dev/reference/versions)
covers for the Angular major you're on — for v21 that is \`baseline widely available on
2025-10-20\`: Chrome 111, Firefox 112, Safari 16.4. **The library deliberately declares no
\`browserslist\` of its own.** One was added and removed again: stating a lower floor than the
framework's only produced "unsupported browsers" warnings on every build, and a component
library cannot support a browser the framework it runs on does not.

**What is worth knowing is where the CSS is newer than that window.** The themes mix colours
with \`color-mix()\`, which shipped in Chrome 111, Firefox 113, Safari 16.2 and Samsung Internet
22 — so Firefox 112 is *inside* Angular's supported window and has no \`color-mix()\`. Since
<span class="since" data-inline title="Added in 21.7.1">21.7.1</span> every mixed value sits inside an
\`@supports\` block over a flat palette value, which is the only mechanism that gates a **custom
property** on feature support: the ordinary two-declaration fallback does not work here, because
a custom property is validated when it is substituted rather than when it is parsed, so the
unsupported declaration still wins and \`var()\` on it then resolves to nothing at all. That was
the real cause of "the colours are wrong in Samsung Internet" — the declarations were not
falling back, they were vanishing.

So below the floor the library still renders: flat palette colours, less depth, every surface
legible and every focus ring visible.

Three more things that look like a bug and are not:

- **Every animation is plain CSS** — \`@keyframes\` and \`transition\`, no Web Animations API and no
  JavaScript timer driving a visual. There is no browser that runs the library but skips its
  animations. If you see none, the cause is \`prefers-reduced-motion\`, not the browser. That
  setting removes movement, not feedback: since <span class="since" data-inline title="Added in 21.9.0">21.9.0</span>
  a press is a colour as well as a scale, and under \`prefers-reduced-motion: reduce\` the scale
  goes and the colour stays, on the button and on the eight other pressable surfaces. The
  [Button](/components/button) page has the live case. The ripple is the deliberate exception —
  it is suppressed outright, because it is decoration rather than state.
- **\`backdrop-filter\` degrades on its own.** Both places that use it — the dialog backdrop and
  the spinner overlay — also set a solid \`background\`, so a browser without it loses the blur
  and keeps the dimming.
- **Brave's shields can block Google Fonts.** That affects only the two opt-in
  \`presets/*.fonts.css\` companions; every preset itself sets system font stacks and is
  unaffected. Importing a preset never makes a network request.

**What has been tested is narrower than what is supported, and the difference is worth stating:**
the library is verified in Chrome on Windows. Everything above is derived from the CSS features
the code actually uses — read it as "nothing here needs anything newer", not as "someone has
opened it in all of these".
`,
    ),
    item(
      'Is right-to-left (RTL) supported?',
      `
**Yes**, since <span class="since" data-inline title="Added in 21.5.0">21.5.0</span>. Set \`dir="rtl"\` on
\`<html>\` for the whole app, or on any element for one region of it — physical \`left\`/\`right\`
became logical \`inset-inline-*\` properties across every stylesheet, and portaled panels (the
select/multiselect panel, the tooltip bubble) copy that scoped \`dir\` onto their own host, so an
RTL region inside an LTR page still opens its overlays on the correct side instead of taking the
document's direction. The calendar's month arrows turn around, and the slider, toast progress
bar and indeterminate progress bar all run from the inline start rather than from a hardcoded
left.

Two APIs stay physical on purpose, not by omission: \`gogTooltipPosition\` (\`'left' | 'right'\`)
names a literal side, and \`ToastConfig.position\`'s corners are a deliberate placement a reader
chose — use \`'auto'\` on the tooltip for the direction-aware pick. See
[Right-to-left](/general/rtl) for the full breakdown, a live demo and the three CSS custom
properties (\`--gog-inline-start-side\`, \`--gog-inline-end-side\`, \`--gog-direction-sign\`) your
own custom CSS can use to follow the same rule.
`,
    ),
    item(
      'How much does it add to my bundle?',
      `
The whole library — 60 components plus the \`gogTooltip\`, \`gogRipple\` and \`gogMask\`
directives — is **325.2 KB gzipped** of JavaScript, plus a 43.7 KB gzipped stylesheet that
carries every theming token. An app using a handful
of components pays a fraction of the first number, since the rest is tree-shaken; the stylesheet
is loaded whole either way. For a like-for-like figure, button, select, dialog and table gzip to
**148.0 KB** here, more than half of it the table, 152.7 KB in Angular Material 22.3.4 and 323.7 KB in PrimeNG 21.1.10, its latest for
Angular 21 — all measured on 2026-12-22 and 23, with the commands to re-measure them on the
[full technical comparison](/general/compare-full).
`,
    ),
    item(
      'Are there test harnesses?',
      `
No. Material ships \`@angular/material/*/testing\` harnesses; this library ships none. Test its
components the way you test your own markup — by role and accessible name
(\`getByRole('button', { name: 'Save' })\`), which works in Testing Library, Playwright and
plain \`TestBed\` alike, and does not break when the internal DOM changes. The components render
proper roles, labels and \`aria-*\` state precisely so that this is possible. \`gog-inputfield\`'s stepper, clear and reveal buttons also
carry \`data-gog-part\` <span class="since" title="Added in 21.15.0">21.15.0</span> — a hook that,
unlike the internal \`gog-input__*\` classes, is meant to stay put.
`,
    ),
    item(
      'Can it handle a 10 000-row table or a 10 000-option select?',
      `
Yes, if you ask for it. Since 21.13.0 all four collection components — \`gog-select\`,
\`gog-multiselect\`, \`gog-autocomplete\` and \`gog-table\` — take \`[virtualize]="true"\` and
render only the rows in view: on 10 000 options that is 21ms before a panel appears rather than
512ms. It is **off by default** and never turns itself on at a row count, because a windowed list
behaves differently (\`Ctrl+F\` finds only rendered rows). The table's version needs
\`maxHeight\` and \`fullWidth\`, and measures its rows as it goes, since table rows cannot be
given a fixed height.

That is the DOM half. The fetch half is separate and composes with it: \`gog-table\`'s \`lazy\`
mode hands sorting and paging to your backend, \`gog-paginator\` does the same for your own
lists, and \`gog-autocomplete\`'s \`gogLoadMore\` fetches in pages as the user scrolls. A
\`lazy\` table still stamps every row of the page it was given, so a long page wants both. Since
21.21.0 the table also filters by column, resizes and reorders its columns, opens rows, groups them and
nests them, and since 21.23.0 it freezes columns. What it does not have is editing in place and export.

\`gog-gantt\` <span class="since" title="Added in 21.23.0">21.23.0</span> takes \`virtualize\` too, from about 500 tasks.
`,
    ),
  ]),

  section('Theming', [
    item(
      'How do I switch between light and dark?',
      `
Everything keys off one attribute on \`<html>\`: \`data-theme\`. \`theme.css\` ships \`light\` (also
what you get with no attribute at all) and \`dark\`; the ten presets — \`slate\`, \`one-dark\`,
\`one-light\`, \`material\`, \`primeng\`, \`primeng-dark\`, \`ledger\`, \`terminal\`, \`bevel\` and \`parchment\` — are
separate stylesheets you add to your \`styles\` array to make those names resolve.

Set it yourself, or use \`ThemeService\`:

\`\`\`ts
private readonly theme = inject(ThemeService);

this.theme.setTheme('dark'); //  or toggleTheme(), or read theme() as a signal
\`\`\`

With no configuration the service adopts whatever \`data-theme\` is already on the document and
otherwise uses \`light\`, and it changes nothing else. **Remembering the choice and following the
OS setting are both opt-in**, because a library that starts writing to \`localStorage\` or
reacting to system settings after an upgrade is a library that surprised you:

\`\`\`ts
provideGogConfig({
  theme: { storageKey: 'app-theme', followSystem: true },
});
\`\`\`

Server-rendering an app that persists a theme: put the attribute into the HTML your server
sends (\`<html data-theme="dark">\`), or you will get a flash of the wrong palette before
hydration. \`ThemeService\` treats an attribute that is already there as a decision that has
been made and leaves it alone.
`,
    ),
    item(
      'How is this different from just restyling Material or PrimeNG?',
      `
Both are excellent libraries, but restyling either one means fighting a Sass mixin system or
a JS preset engine to change how a component looks. Here, every visual value — color,
spacing, radius, shadow, timing — is a plain CSS custom property (\`--gog-*\`), layered
foundation → component → instance. Overriding one is just CSS: no preprocessor, no theming
API, no build step. See [Theming](/general/theming) for the full layering model, or the
[full comparison](/general/compare-full) for the numbers behind the claim.
`,
    ),
    item(
      'Can I use this alongside Material or PrimeNG in the same app?',
      `
Yes — every token this library reads is namespaced under \`--gog-*\`, so it can't collide with
Material's \`--mat-*\` tokens or PrimeNG's own variables. Nothing here reaches into global
selectors either (no bare \`button\`/\`input\` styling), so the two can coexist without one
restyling the other. Two settings help: \`--gog-z-base: 2000\` puts this library's overlays above
PrimeNG's, and \`theme.attribute: 'data-gog-theme'\` leaves \`data-theme\` to your app. Both are on the
[Theming](/general/theming#when-data-theme-is-already-taken) page.
`,
    ),
    item(
      'How do I move an app from PrimeNG?',
      `
With a [schematic](/general/migrate-primeng) <span class="since" title="Added in 21.21.0">21.21.0</span>:
\`ng g @guildofgleks/ui:migrate-primeng\` converts templates and imports, a folder at a time, and writes a
report of what is left. [Coming from PrimeNG](/general/primeng) says what each component, service and style
rule is here.
`,
    ),
    item(
      'Where are menus, dropdowns and dialogs drawn in the page?',
      `
\`gog-menu\`, \`gog-context-menu\`, \`gog-popover\` and \`gogTooltip\` always in \`<body>\`, so nothing
around them can cut them off. The panels of the field dropdowns and the datepicker open in place; set
\`appendToBody\` on one inside a scrolling or clipped container, or for the whole app with
\`GOG_CONFIG.dropdown.appendToBody\`. All of them keep the theme of the place they were opened in.

Dialogs, drawers and toasts are drawn where you put \`<gog-dynamic-dialog />\` and
\`<gog-toast-container />\`. Put both in the root component: an ancestor with \`transform\`, \`filter\` or
\`contain\` would shrink them to its own box.
`,
    ),
  ]),

  section('Versioning & Changes', [
    item(
      "What's the versioning policy?",
      `
[Semantic versioning](https://semver.org/), since 21.16.0. Concretely:

- **Patch** (\`21.3.0\` → \`21.3.1\`) — bug fixes only, no new inputs/outputs, nothing to change
  in your code.
- **Minor** (\`21.3.0\` → \`21.4.0\`) — new components, inputs, outputs, tokens.
- **Major** — anything that breaks. Its number follows Angular's.

**21.21.0 made one exception**: the outlet that draws \`DialogService\`'s dialogs is
\`<gog-dynamic-dialog />\` now, and \`<gog-dialog>\` is a dialog you declare in a template. If your root
component has \`<gog-dialog />\`, rename it, or dialogs opened from code will not appear.
`,
    ),
    item(
      'Why do some inputs get deprecated instead of just changed?',
      `
When an input's shape needs to change, the old one is marked \`@deprecated\` with the version
it was deprecated in and the version it's actually removed in (the next major),
plus what to use instead — so upgrading across one release never silently breaks a build, and
the compiler flags every call site that needs attention before removal actually lands. The
component doc pages call these out explicitly wherever they apply.
`,
    ),
    item(
      "What's deprecated right now, and when does it go?",
      `
**Two things, both since 21.21.0 and both until 22.0.0:**

- **The 46 class names without the \`Gog\` prefix.** \`ButtonComponent\` is \`GogButtonComponent\`, and so
  on for each. The old names are the same classes and still import. One is not a plain prefix:
  \`DialogComponent\` is \`GogDynamicDialogComponent\`.
- **\`size="slg"\`**, and the \`--gog-<component>-slg-*\` tokens with it. Use \`lg\`, and the component's own
  size tokens where that is too small.

\`GOG_DEPRECATIONS\`, which the package exports, lists them with \`since\`, \`replacement\` and
\`removedIn\`. A deprecation is announced in a minor and removed no earlier than the next major.

**21.16.0 removed the ones before**: \`gog-autocomplete\`'s \`filter\`, \`filterPlaceholder\`,
\`filterPosition\` and \`filterEmptyMessage\`, deprecated in 21.15.0. The field filters as you type
and its panel has no search box, so they never did anything on it; binding one is now a compile
error. Drop \`filter\` and \`filterPosition\`; use \`placeholder\` for \`filterPlaceholder\` and
\`emptyMessage\` for \`filterEmptyMessage\`.

The library's three earlier deprecation waves are all fully removed.
**21.14.0** removed the latest of them: \`gog-table\`, \`gog-datepicker\`/\`gog-calendar\` and \`gog-dialog\` left
the root for \`@guildofgleks/ui/table\`, \`/datepicker\` and \`/dialog\`; \`getByPath\`, \`readOption\` and
\`isSameOptionValue\` left the public API; and \`--gog-select-panel-offset\`,
\`--gog-multiselect-panel-offset\` and \`--gog-slider-thumb-shadow\` stopped resolving in favour of
\`*-panel-gap\` and \`--gog-slider-thumb-glow-color\`. Before that, 21.5.0 removed
every deprecated input, element, type alias and asset path it had; **21.7.0** removed the last
of it, three abbreviated **CSS custom property prefixes** that stood in for a component's full
name — \`--gog-btn-*\` → \`--gog-button-*\`, \`--gog-confirm-*\` → \`--gog-confirmation-dialog-*\`,
\`--gog-ms-*\` → \`--gog-multiselect-*\`. All three are in the
[release notes](/general/releases). A removed **symbol** fails to compile, so for that half the
compiler is the migration checklist. A removed **custom property** cannot fail that way — one
nothing reads is not an error, just a value that stops applying — which is exactly why the three
prefixes got two minors of overlap rather than one, and why that half is checked by looking at
the page.

\`--gog-input-*\` looks like it should have been a fourth prefix and never was: it names the
text-field block that \`gog-inputfield\` and \`gog-textarea\` both render, not the
\`gog-inputfield\` component. It stays.

The library's own build runs \`check:deprecations\`, which fails it the moment a future
deprecation's \`removedIn\` version is reached and the symbol is still exported — so a future
deprecation cannot overrun its own stated date the way two of 21.5.0's did before that check
existed.
`,
    ),
  ]),

  section('Contributing & Support', [
    item(
      'I found a bug / want a feature — where do I go?',
      `
Open an issue on [GitHub](https://github.com/GuildOfGleks/gleks_web_ui/issues). Include the
library version, a minimal repro if you can, and — for a visual bug — which theme you were
on.
`,
    ),
    item(
      'What license is it under?',
      `
[Apache License 2.0](https://github.com/GuildOfGleks/gleks_web_ui/blob/master/LICENSE). Free
to use, modify and ship in commercial projects, with an explicit patent grant from every
contributor to every user — the thing MIT doesn't spell out.
`,
    ),
    item(
      'How can I support the project?',
      `
The library is, and stays, free — no paid tier, no feature gate. Three things help, in
increasing order of how much:

- **[Star the repository](https://github.com/GuildOfGleks/gleks_web_ui)** — it costs nothing and
  it is most of what a developer evaluating a small library looks at first.
- **Tell someone.** A link in a team chat, a mention in a post, an answer on Stack Overflow
  where this fits — for a project this size that is worth more than it sounds.
- **[Sponsor on Patreon](https://www.patreon.com/chebureck77)** — the same destination as the
  **Sponsor** button on the [GitHub repository](https://github.com/GuildOfGleks/gleks_web_ui),
  which reads it from the repo's \`.github/FUNDING.yml\`. It funds the time that goes into
  releases; it buys no influence over the roadmap, and nothing in the library is or will be
  gated behind it.
`,
    ),
  ]),
];

export const FAQ_ITEMS: readonly FaqItem[] = FAQ_SECTIONS.flatMap((s) => s.items);
