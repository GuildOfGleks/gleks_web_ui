# `ConfirmService`

Target: 21.21.0, the first item of phase 4 in `docs/primeng-migration.md`. Approved by the owner on
2026-12-16; done.

```ts
if (await this.confirm.ask({ title: 'Delete the order?', severity: 'danger' })) this.remove();
```

## Decisions

1. **A promise of a boolean**, not `accept` and `reject` callbacks. Every way out that is not the
   confirming button is `false`: PrimeNG tells a rejection from a closing, and a caller that cares
   about the difference is asking three things, which is a dialog of its own.
2. **No element of its own.** It opens through `DialogService`, into the outlet an app already has.
3. **`'danger'` starts on Cancel.** Everything else starts on the confirming button.
4. **`action` holds the dialog open** and cannot be interrupted: a dialog closed with the request still
   running would have answered "no" to something that then happens. A failure leaves it open and goes
   to `ErrorHandler`, as the service cannot know what to tell the reader.
5. **An observable may be returned as it is**, matched by its `subscribe`: an `HttpClient` call that
   nobody subscribed to would otherwise confirm and do nothing.
6. **`GogConfirmationDialogComponent` stays as it was.** It shows its own heading and requires all four
   texts; the service's question is the dialog's title.

7. **`anchor` asks beside an element** (2026-12-16), instead of a second component: PrimeNG's
   `<p-confirmpopup>` is the same question drawn elsewhere, and needs its tag in the template. Here it is
   the same prompt in a `gog-popover`, created by the service. A press outside and the element leaving the
   page are a "no"; a running `action` holds it through both, as deleting a row often removes the button
   that asked. An element gone before the question opens, as a menu's item is, gets the dialog.
8. **`gog-popover` gained two things from it**: it closes when its trigger leaves the page, and one
   opened from inside another no longer closes the outer one.

## For the schematic and `primeng-compat`

`confirm({ message, header, icon, accept, reject, acceptLabel, rejectLabel })` maps to `header` →
`title`, `message` → `description`, and the two labels; with no `header`, `message` is the title.
`primeng-compat`'s `ConfirmationService` calls `ask()` and then `accept` or `reject`.
`acceptButtonStyleClass: 'p-button-danger'` is `severity: 'danger'`. A `<p-confirmdialog>` is removed.
A `target` in the call (`<p-confirmpopup>`) is `anchor`, and the tag is removed.
