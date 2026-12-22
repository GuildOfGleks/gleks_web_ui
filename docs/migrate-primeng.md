# The `migrate-primeng` schematic

Target: 21.21.0. Phase 5 of `docs/primeng-migration.md`. The code is in
`projects/gleks/ui/schematics/migrate-primeng/`.

| #   | Part                                                                  | State                                     |
| --- | --------------------------------------------------------------------- | ----------------------------------------- |
| 1   | The engine: templates, inline and external, and the class's `imports` | done 2026-12-17                           |
| 2   | Rules for what converts by a tool                                     | done 2026-12-17                           |
| 3   | A run over a copy of a real app, compiled with AOT                    | done 2026-12-17                           |
| 4   | Messages, confirmations and `DialogService`                           | done 2026-12-18, `docs/primeng-compat.md` |
| 5   | Popover, paginator, what a class holds, module imports, leftovers     | done 2026-12-18                           |
| 6   | Splitter, stepper, breadcrumb with an item template, toggle button    | done 2026-12-21                           |
| 6b  | Context menu, radio, pick list, a severity from the class             | done 2026-12-22                           |
| 7   | The converted app looked at in a browser                              | one app done; the second one, login page  |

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
  spanning cell, editing in place or a cell that reads `expanded` leaves the
  whole table alone, with the reason. Half a table would be worse than none.
- **Nothing that did something is dropped in silence.** A handler with no counterpart is quoted in
  its `TODO`.
- **`[fullWidth]="false"`** is written on a field that was not `fluid`: fields fill their line here.
- **A dialog's body goes in `@if`.** PrimeNG built it only while the dialog was open.
- **An `<input>` with another directive on it stays native.** The element is inside the component
  here, so the directive would have nothing to sit on.
- **Icons map by name.** A glyph with no counterpart, and any other icon font, stays an `<i>`.

- **A context menu draws its `MenuItem[]` in an `@for`.** The array is often built in code, so there is nothing to
  write out as markup. A menu that a `p-tree` or a table left as PrimeNG opens stays with it. `$event` of
  `(gogOpened)` goes through `$any()`: the menu cannot know the type of the rows.
- **Radio buttons become a group only where they stand side by side**, each with its text, or alone in a loop
  whose list has a field for the value and one for the text. Anything between them would be lost.
- **A severity is changed in the class, not in the template**: a table of old names to new ones in every tag would
  stay forever. Only where the member is read by those tags alone and every string it gives is written in it;
  otherwise it is a `TODO`, as before. A test that expects `'warn'` fails, and the report says so.
- **A second header row becomes the column filters**, cell for cell; an empty one goes. A text field that called
  `table.filter(value, field, mode)` is what the table draws there itself, so only `filterMatch` is left of it;
  any other control moves into `gogColumnFilter`. A column that had none gets `[filterMatch]="null"`. A row that
  does not line up with the titles still leaves the table to a person.
- **Items inside a context menu's item are drawn one level down**, each in a `gog-menu` of its own.
- **A pick list is converted with a `TODO` always.** An app often keeps the chosen rows as copies, which are not the
  options by identity: `dataKey` is on `gog-picklist` for that, and the `TODO` names it. `options` has to hold both lists, and only the app knows where
  they are filled.
- **A stepper's panels are hidden, not taken out.** PrimeNG 21 kept every panel in the page, and what was
  typed in it. They read the step off the `gog-stepper` beside them, so the class needs no new field.
- **A breadcrumb with no item template stays.** PrimeNG drew a `routerLink` for each item, and the rule cannot
  tell which items have one.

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

### The second run over it, 2026-12-18

The rules of part 5 came out of that run. With them: 4101 elements in 563 files, and 457 places for a
person against 613, counted the same way. The report then lists 52 more it used to miss: directives and
`querySelector` strings that look for PrimeNG's markup.

The build still named 88 errors, 52 of them `panelRef.el.nativeElement.id`. The number did not fall because
calls that used to compile and throw at runtime are errors now. The app built after edits by hand in 24
files, theme setup included.

- **A class that holds a component is converted with its template.** Where `strictTemplates` is off, a
  `Table` that is really a `GogTableComponent` compiles and throws on the first press. So a member gets its
  new type, the calls that have a name here get it, and the rest are left for the compiler to name.
- **What names the markup from outside is only reported**, except a directive's selector when nothing in
  the file is PrimeNG's any more. `p-dialog[appDrag]` matches nothing after a run and nothing says so; the
  build's only hint is "not used within the template".
- The app also uses Angular Material, beside PrimeNG in the same templates. The two do not get in each
  other's way, so it can stay.

## Limits worth knowing

- With several hundred files changed, the CLI's own formatting fails on Windows
  (`spawn ENAMETOOLONG`). The files are written; run the formatter afterwards.
- The report's line numbers are those before the run.
- An inline template with a backslash in it is reported and not read.
- Classes on a `<tr>` or a `<td>` reach it only from a global stylesheet.
