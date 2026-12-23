# The PrimeNG Migration

A schematic in the package <span class="since" title="Added in 21.21.0">21.21.0</span> rewrites PrimeNG
components in your templates as this library's and changes the imports with them. What it cannot convert
stays PrimeNG and keeps working, since both libraries run in one app. So you can go a folder at a time.

## Before you start

- An app on Angular 21 or later, PrimeNG 21, and the package installed: `ng add @guildofgleks/ui`.
- A clean working tree in git. The changes are easiest to read as a diff.
- For dialogs, drawers and messages: one `<gog-dynamic-dialog />` and one `<gog-toast-container />` in
  your root component.

## Running it

```bash
ng g @guildofgleks/ui:migrate-primeng --dry-run
ng g @guildofgleks/ui:migrate-primeng --path=src/app/orders
ng g @guildofgleks/ui:migrate-primeng --components=button,tooltip
```

| Option         | Default                   | What it does                                    |
| -------------- | ------------------------- | ----------------------------------------------- |
| `--path`       | the whole workspace       | The folder to migrate, from the workspace root  |
| `--components` | all of them               | Some rules only, separated by commas            |
| `--report`     | `gog-migration-report.md` | Where to write the report                       |
| `--dry-run`    | off                       | Changes no files, and shows which ones would be |

Run it again as often as you like: what is converted already is left alone.

## Reading the result

- **`TODO(gog-migrate)`** in a template, and in the report: a person has to decide. A handler with no
  counterpart is quoted there, so nothing is lost in silence.
- **Left**, in the report: a tag that has to wait, usually for its service.
- **Worth a look**, in the report: converted, with something that may differ.

Line numbers in the report are those before the run. Then build the app. A reference to a component that is
another one now, such as `#table` with a method called on it, is what the compiler finds best; with
`strictTemplates` off some of these compile and fail in the browser, so try the pages too.

On a real app of 355 templates it converted about 4100 elements and left about 460 places to a person. The app
built after edits by hand in 24 files.

## Messages, confirmations and dialogs from code

`MessageService`, `ConfirmationService` and `DialogService` move together, in a run over the **whole** app: no
`--path`, and either no `--components` or one with `service`. They are then imported from
`@guildofgleks/ui/primeng-compat`, which has PrimeNG's names and signatures over this library's toasts and
dialogs:

```ts
import { MessageService } from '@guildofgleks/ui/primeng-compat';

this.messages.add({ severity: 'success', summary: 'Saved', detail: 'Order 1041' });
```

It is there for the move and not for new code. When you next touch such a file, use
[`ToastService`](/components/toast) or [`ConfirmService` and `DialogService`](/components/dialog).

What differs from PrimeNG:

- `<p-toast>`, `<p-confirmDialog>` and `<p-confirmPopup>` go. The two tags in your root component draw all of it.
- `confirm({ target })` always asks beside the target. Leave `target` out for a dialog.
- `reject` is called with `ConfirmEventType.REJECT` for a dismissal too.
- HTML in `message` is shown as text, and `icon` is an [icon name](/components/icon).

## What stays by hand

- **Menus from a `MenuItem[]`**: `p-menu`, `p-tieredmenu`, `p-menubar`, `p-panelmenu`, `p-splitbutton`. Items are
  markup here.
- **`p-tree`, `p-treetable`, `p-galleria` and `p-image`** have counterparts, but not one to one.
- **A table is converted whole or not at all.** One with spanning cells or editing in place is left, with the
  reason.
- **A frozen column** <span class="since" title="Added in 21.23.0">21.23.0</span> is converted from `pFrozenColumn` to `frozen`. Here it stands at the edge of
  the table, so one that would move there gets a `TODO`.
- **A pick list** is converted with a `TODO`: its two lists are one here.
- **Stylesheets are not changed.** The report lists the ones that name `.p-*`, and
  [Coming from PrimeNG](/general/primeng#stylesheets) says which token does the same.
- **The text editor and drag and drop** have no counterpart; the same page says what to use.
- **`p-chart`** becomes [`gog-chart`](/components/chart) by hand: it takes your rows, and not `labels` and `datasets`.

To keep the look while you move, use the `primeng` and `primeng-dark` presets, and
`--gog-z-base: 2000` so that this library's overlays open above PrimeNG's: see
[Theming](/general/theming#ready-made-presets).
