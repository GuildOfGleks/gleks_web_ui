# The `migrate-primeng` schematic

Target: 21.21.0. Phase 5 of `docs/primeng-migration.md`. The code is in
`projects/gleks/ui/schematics/migrate-primeng/`.

| #   | Part                                                                  | State                                     |
| --- | --------------------------------------------------------------------- | ----------------------------------------- |
| 1   | The engine: templates, inline and external, and the class's `imports` | done 2026-12-17                           |
| 2   | Rules for what converts by a tool                                     | done 2026-12-17                           |
| 3   | A run over a copy of a real app, compiled with AOT                    | done 2026-12-17                           |
| 4   | Messages, confirmations and `DialogService`                           | done 2026-12-18, `docs/primeng-compat.md` |
| 5   | Menus, popover, paginator, radio, tree, pick list                     | by hand; a rule where one is worth it     |
| 6   | The converted app looked at in a browser                              | not done                                  |

## What it does

```bash
ng g @guildofgleks/ui:migrate-primeng --dry-run
ng g @guildofgleks/ui:migrate-primeng --path=src/app/orders --components=button,tooltip
```

It rewrites PrimeNG markup as this library's, swaps the component's imports, and writes
`gog-migration-report.md`. Both libraries can run in one app, so it can be run a folder at a time,
and a second run over the same files changes nothing.

What it cannot convert stays PrimeNG and keeps working. There are three ways it says so:

- **`TODO(gog-migrate)`** in the template and the report: a person has to decide.
- **Left**, in the report only: a tag of a service that did not move in this run.
- **Worth a look**, in the report only: converted, with something that may differ.

Inputs that only changed the appearance (`pt`, `panelStyleClass`) are dropped and counted.

## Decisions

- **The compiler's `HtmlParser`, not `parseTemplate`.** The second one takes `*ngIf` and `@if` apart
  into nodes that cannot be written back. The tree is rendered again, and a node no rule touched is
  copied from the source, so an untouched template is byte for byte the same.
- **The parsers come from the app.** `@angular/compiler` and `typescript` are resolved from the
  workspace, so a template is read by the compiler that will build it.
- **A table is converted whole or not at all.** The header and body are paired cell for cell. A
  second header row, a spanning cell, editing in place or a cell that reads `expanded` leaves the
  whole table alone, with the reason. Half a table would be worse than none.
- **Nothing that did something is dropped in silence.** A handler with no counterpart is quoted in
  its `TODO`.
- **`[fullWidth]="false"`** is written on a field that was not `fluid`: fields fill their line here.
- **A dialog's body goes in `@if`.** PrimeNG built it only while the dialog was open.
- **An `<input>` with another directive on it stays native.** The element is inside the component
  here, so the directive would have nothing to sit on.
- **Icons map by name.** A glyph with no counterpart, and any other icon font, stays an `<i>`.

## The run over a real app

An Angular 21 app with 355 templates and PrimeNG 21, on a copy. It compiled with no errors before.

|                               |                                             |
| ----------------------------- | ------------------------------------------- |
| Elements converted            | 3887, in 552 files                          |
| Places left to a person       | 610                                         |
| Left for `primeng-compat`     | 63                                          |
| AOT errors after it           | 93 lines                                    |
| …of them one pattern          | 52: `panelRef.el.nativeElement.id`          |
| …of them a module's component | 13: four components that are not standalone |
| A second run                  | converts 0                                  |

The rest are template references to what is another component now (`table.filterGlobal()`,
`input.value = ''`), which the report names. The app has `strictTemplates` off; a strict one will
report more.

Two checks found what the compiler could not. Comparing every `{{ }}` and handler before and after
showed cells lost because they held a `pRowToggler`, and a click lost with the `<span>` it was on.
Running it twice showed `pBadge` skipped on a button. Both are in the spec now.

## Limits worth knowing

- With several hundred files changed, the CLI's own formatting fails on Windows
  (`spawn ENAMETOOLONG`). The files are written; run the formatter afterwards.
- The report's line numbers are those before the run.
- An inline template with a backslash in it is reported and not read.
- Classes on a `<tr>` or a `<td>` reach it only from a global stylesheet.
