# `DialogService` and the migration from PrimeNG's `DynamicDialog`

**Target: the minor `docs/primeng-migration.md` is building, phase 3's second item.** The surveyed
app opens dialogs 107 times, 42 files inject `DynamicDialogRef` and 32 inject
`DynamicDialogConfig`. The checklist asked for `DialogService.open(Component, config)`, an
injectable ref and config inside the opened component, and `onClose` as an Observable.

## What goes where

Decision D1 (`docs/primeng-migration.md`, phase 2) keeps PrimeNG's vocabulary out of the core:
the translation lives in the schematic and in `@guildofgleks/ui/primeng-compat`. Read against the
source, the checklist splits in three.

| Asked for                                                   | Where                       | Why                                                                                                                         |
| ----------------------------------------------------------- | --------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `open(Component, config)`                                   | `primeng-compat` (phase 5)  | a second call shape for one operation; `open({ component, … })` already carries it                                          |
| `DynamicDialogRef` with `onClose: Observable`               | `primeng-compat`            | the core's handle has `afterClosed: Promise`; an Observable over it is one `from()`, and it is PrimeNG's name               |
| `DynamicDialogConfig` injected into the content             | `primeng-compat`            | the core injects `DIALOG_DATA`, which is what 30 of the 32 files read off the config                                        |
| **extra providers, and a parent injector, for the content** | **core, here**              | without them compat cannot inject its own ref and config, and — the larger gap — content cannot see a lazy route's services |
| declarative `<p-dialog [(visible)]>` with `onShow`/`onHide` | **open — owner's decision** | there is no declarative dialog in gog at all; `gog-dialog` is the service's outlet. A new component, not an input           |

## The core change

`DialogConfig` gains two optional fields:

- **`injector?: Injector`** — the parent of the content's injector. Unset, it is the
  `<gog-dynamic-dialog />` outlet's, as today. The outlet sits at the app root, so a component opened from
  a lazy route could not inject anything that route provides — `NullInjectorError`, and the usual
  workaround is to move the service to root. Passing `inject(Injector)` from the opener fixes it,
  the same way the CDK's `injector` option does.
- **`providers?: StaticProvider[]`** — added to the content's injector, before `DIALOG_DATA` and
  `DIALOG_REF`, which therefore always win: the library's own contract cannot be overridden by
  accident. This is what `primeng-compat` will use to provide `DynamicDialogRef` and
  `DynamicDialogConfig`, and what an app uses to hand its content a typed token of its own.

Both are additive and default to today's behaviour.

## The declarative dialog: `gog-dialog`

PrimeNG's `<p-dialog [(visible)]="show" header="…">…</p-dialog>` had no equivalent: every gog
dialog's content was a component passed to the service. Three options were put to the owner — a
new declarative component, a `TemplateRef` accepted by `open()`, or leaving the extraction to
the schematic — and **the owner chose the component (2026-12-14)**.

- **One implementation underneath.** The window wraps its `<ng-content>` in an `<ng-template>`
  and opens it through `DialogService.open()` inside a small internal component that stamps the
  template. Stacking, focus trap, Escape, scroll lock and focus return stay the outlet's.
- **The content belongs to the declaring template.** Projected nodes are created in that template,
  so their bindings, change detection and injector are the consumer's — which also makes the
  lazy-route case work with no `injector` to pass. There is no `DIALOG_REF`: closing is
  `open.set(false)`.
- **`open` is a model.** Escape, the close button and the backdrop close the dialog through the
  service; the window hears it on `afterClosed` and sets `open` to `false`. Setting it `false`
  closes the handle; destroying the component does too.
- **Named `gog-dialog`, with the outlet renamed `gog-dynamic-dialog`** — the owner's decision,
  the same day. It first shipped to the branch as `gog-dialog-window`, because `gog-dialog` was
  the outlet. PrimeNG's pair is `p-dialog` (declarative) and `p-dynamicDialog` (the service's
  host); taking the same split puts the short name on the thing written most often in templates,
  and makes a migrated template a prefix change. The selector is kebab-case,
  `gog-dynamic-dialog`, like every other in the library.
- **The cost is a breaking rename in a minor**, against the semver rule the package follows from
  21.16.0. Accepted by the owner because the package's three consumers all run it in test
  environments only. What softens it: `DialogService.open()` warns once in dev mode when no
  outlet is mounted, which is exactly what an app that kept `<gog-dialog />` looks like, and the
  deprecated `DialogComponent` alias follows the outlet.
- **Known limits, documented**: the content is eager (as `<ng-content>` always is), and the
  options are read at opening. No footer slot — actions go in the content, as in a service dialog.

**`check:install` after the rename (2026-12-14): passed.** `@guildofgleks/ui/dialog` +3 / -0
exports, the dialog entry point's lazy load 12 360 bytes, initial bundle 107.75 kB. The script's
dialog page now mounts `<gog-dynamic-dialog />` through the deprecated `DialogComponent` alias.
It compares exports, not selectors, so the tag rename itself is invisible to it — the dev-mode
warning and the changelog are what tell a consumer.

## Status

| Step                                                                   | State                                     |
| ---------------------------------------------------------------------- | ----------------------------------------- |
| `DialogConfig.injector` and `providers`                                | done                                      |
| Specs: lazy-route service, extra token, library tokens win             | done                                      |
| Showcase, `AGENTS.md`, CHANGELOG, `lab-after-publish.md`               | done                                      |
| `primeng-compat`'s `DialogService` / ref / config                      | done 2026-12-18, `docs/primeng-compat.md` |
| Declarative dialog (`gog-dialog`), outlet renamed `gog-dynamic-dialog` | done                                      |
