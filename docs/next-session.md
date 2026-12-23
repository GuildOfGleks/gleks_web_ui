# Where to start

Written 2026-12-23, on the branch **`gantt`**. The list of what is left is `docs/backlog.md`; what past work taught is `docs/lessons.md`.

## Where things stand

- **21.21.0** is on npm and in the lab.
- **21.22.0** is `master`: `gog-timeline`, and corrections to the package's documents. It waits for the owner to publish it.
- **21.23.0** is the branch `gantt`: `gog-gantt`, `gog-descriptions` and `gog-chart`, all built, and tried on a copy of a real app;
  `fill` on `gog-scroll`, `gogDropdownFilterEnd`, and fixes. **It stays off `master` until 21.22.0 is published**, so that release cannot
  carry half of it.
- `npm run check:install` passed on 2026-12-23 with `/chart` in. Run it again only if the package's shape changes.

## Next, in this order

1. **Frozen columns in `gog-table`**: a plan first.
2. **21.24.0**: the PDF viewer, then the spreadsheet viewer, then the text editor, each with a plan the owner approves before code.
3. **After each publish**: `npm install` at the root, then `docs/lab-after-publish.md`.
