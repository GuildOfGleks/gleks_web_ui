# Where to start

Written 2026-12-23, on `master`. The list of what is left is `docs/backlog.md`; what past work taught is `docs/lessons.md`.

## Where things stand

- **21.22.0** is on npm and in the lab, on test and on production.
- **21.23.0** is `master`, and waits for the owner to publish it: `gog-gantt`, `gog-descriptions` and `gog-chart`, tried on a copy
  of a real app; `frozen` on `gog-column`, `fill` on `gog-scroll`, `gogDropdownFilterEnd`, and fixes.
- `npm run check:install` passed on 2026-12-23 with `/chart` in. Run it again only if the package's shape changes.

## Next, in this order

1. **21.24.0**: the PDF viewer, then the spreadsheet viewer, then the text editor, each with a plan the owner approves before code.
2. **After each publish**: `npm install` at the root, then `docs/lab-after-publish.md`.
