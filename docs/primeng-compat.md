# `@guildofgleks/ui/primeng-compat`

Target: 21.21.0. Phase 5 of `docs/primeng-migration.md`, under its decision D1: PrimeNG's vocabulary stays
out of the core. Built 2026-12-18.

It has PrimeNG's `MessageService`, `ConfirmationService`, `DialogService`, `DynamicDialogRef` and
`DynamicDialogConfig`, with PrimeNG's signatures, over `ToastService`, `ConfirmService` and this library's
`DialogService`. An app moves by changing an import, and can leave the entry point later, a file at a time.

## Decisions

- **The root does not export it.** Its `DialogService` is not the one in `/dialog`. `check:subpaths` skips it
  for the same reason, and `library-sources.mjs` lists it with the heavy entry points.
- **It keeps PrimeNG's defaults where they change what a dialog does**: no close button without `closable`, not
  modal without `modal`, a press on the backdrop closes only with `dismissableMask`, and a component that
  is already open is not opened again without `duplicate`.
- **It uses this library's defaults for how things look and how long they stay**: the toast's duration and corner
  come from `GOG_CONFIG.toast`.
- **An option with no counterpart is in the types, so the app compiles.** The ones that did something warn once in
  dev mode.
- **The migrator moves a service in the whole app or not at all.** Providers, injections and the tag that
  draws are in different files. Half of them on another token compiles and fails when it runs.
- **A `<p-confirmDialog>` or `<p-toast>` with a template of its own keeps its service on PrimeNG**, and the report
  says which tag holds it.
- **`target` is taken out of `confirm()` in an app with no `<p-confirmPopup>`.** PrimeNG's dialog ignored it, and here
  it asks beside the element.

## What the core gained for it

`ToastConfig.title`; `DialogConfig.closeOnBackdrop`, `closeOnEscape`, `height` and `inputs`;
`ConfirmService.dismiss()`. Each is worth having without PrimeNG.

## Limits

- A header changed through the injected `DynamicDialogConfig` after opening does not show.
- `reject` cannot tell the button from a dismissal.
- Compat's `ConfirmationService.close()` closes every question that is open, not only its own.

## Tried on

A real app, 2026-12-18: two runs of `--components=service`. The first moved `DialogService` (38 places in 25 files)
and left `ConfirmationService`, as one `<p-confirmDialog>` had a footer template. That tag was rewritten by hand as a
`gog-dialog`; the second run moved the rest (9 places). The production build passed after each, and the dialogs and
confirmations were tried in a browser against a mocked API.

`npm run check:install` passed on 2026-12-18, with a page of its own for this entry point: 9384 bytes, lazy. The
first run failed in the script itself, which made a class name out of the hyphenated entry point name.
