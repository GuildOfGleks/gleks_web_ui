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
  `<gog-dialog />` outlet's, as today. The outlet sits at the app root, so a component opened from
  a lazy route could not inject anything that route provides — `NullInjectorError`, and the usual
  workaround is to move the service to root. Passing `inject(Injector)` from the opener fixes it,
  the same way the CDK's `injector` option does.
- **`providers?: StaticProvider[]`** — added to the content's injector, before `DIALOG_DATA` and
  `DIALOG_REF`, which therefore always win: the library's own contract cannot be overridden by
  accident. This is what `primeng-compat` will use to provide `DynamicDialogRef` and
  `DynamicDialogConfig`, and what an app uses to hand its content a typed token of its own.

Both are additive and default to today's behaviour.

## Open: a declarative dialog

PrimeNG's `<p-dialog [(visible)]="show" header="…">…content…</p-dialog>` has no equivalent here.
Every gog dialog's content is a component passed to the service, so a migrated template has to
move its markup into a new component. The survey counts service calls, not `<p-dialog>` tags, so
the size of this is unknown. The options are a new component (`gog-dialog-panel` or similar,
rendering through the same outlet so stacking, focus and scroll lock stay one implementation), or
a `TemplateRef` accepted as `component` by `DialogService.open()`, which a small directive could
wrap. **Needs the owner's call, and a count of `<p-dialog>` in the surveyed app.**

## Status

| Step                                                       | State                 |
| ---------------------------------------------------------- | --------------------- |
| `DialogConfig.injector` and `providers`                    | done                  |
| Specs: lazy-route service, extra token, library tokens win | done                  |
| Showcase, `AGENTS.md`, CHANGELOG, `lab-after-publish.md`   | done                  |
| `primeng-compat`'s `DialogService` / ref / config          | phase 5               |
| Declarative dialog                                         | waiting for the owner |
