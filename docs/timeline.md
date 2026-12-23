# `gog-timeline` — what happened, in order

Target: 21.22.0. The filename carries no version on purpose.

The component was chosen by the owner on 2026-12-22 (`docs/component-proposals.md`), and this API and
the version approved on 2026-12-23. It is purely additive.

---

## The question this plan exists to answer

**What does it own that an `<ol>` with a border and a class does not?** Today the package's own
answer to `p-timeline` is "an `<ol>` of your own" (`PRIMENG.md`), so this has to be better than that.

### 1. The time, on the app's clock

Every row of a history has a time, and by hand it is a `DatePipe` call per row, on the browser's
zone, as plain text. The component formats it with the locale and time zone the app already set for
`gog-datepicker` and `gog-scheduler`, and writes a real `<time datetime="…">`. A history and the
scheduler on one page can then never disagree about when something happened.

### 2. The days

"What happened on Tuesday" is how a history is read, and a flat list repeats the date in every row.
With `groupByDay` the date is said once, above the events of that day, and each row shows only its
hour. Which day an event belongs to depends on the time zone, which is what a hand-written grouping
gets wrong around midnight.

### 3. The line

It has to pass through the centre of every mark, start at the first and stop at the last, whatever
the height of the text beside it, at every size and in RTL. Drawn as a border on the list, it runs
past both ends.

### 4. The list, and the shape of what is coming

An `<ol>` with `role="list"`, because WebKit drops the list semantics of one styled
`list-style: none`. While loading, rows shaped like the real ones, and `aria-busy` on the host.

---

## What it is

```html
<gog-timeline
  [events]="history()"
  eventDate="modifiedAt"
  eventTitle="operation"
  eventDescription="note"
  [eventVariant]="variantOf"
  groupByDay
/>
```

The names are `gog-scheduler`'s, so an array of events that feeds one feeds the other.

| Input              | Type                                                                  | Default           | Notes                                                                |
| ------------------ | --------------------------------------------------------------------- | ----------------- | -------------------------------------------------------------------- |
| `events`           | `readonly T[]`                                                        | `[]`              | Drawn in the order given.                                            |
| `eventDate`        | `GogOptionAccessor<T, Date \| string \| number \| null \| undefined>` | `'date'`          | Missing or unreadable: the event is drawn, without a time.           |
| `eventTitle`       | `GogOptionAccessor<T, string \| null \| undefined>`                   | `'title'`         |                                                                      |
| `eventDescription` | `GogOptionAccessor<T, string \| null \| undefined>`                   | `'description'`   |                                                                      |
| `eventVariant`     | `GogOptionAccessor<T, GogSeverity \| null \| undefined>`              | `'variant'`       | The mark's colour; anything else is `'accent'`.                      |
| `eventIcon`        | `GogOptionAccessor<T, GogIconName \| null \| undefined>`              | `'icon'`          | Drawn in the mark; without one it is a dot.                          |
| `groupByDay`       | `boolean`                                                             | `false`           | A heading per day, and only the hour in the rows.                    |
| `timePosition`     | `'above' \| 'beside'`                                                 | `'above'`         | `'beside'` is a column of its own before the line, for a wide place. |
| `loading`          | `boolean`                                                             | `false`           | Placeholder rows in place of the events.                             |
| `size`             | `GogSize`                                                             | `'md'`            |                                                                      |
| `locale`           | `string \| undefined`                                                 | `'en-US'`         | Via `GOG_CONFIG.datepicker.locale`, as `gog-scheduler` does.         |
| `timeZone`         | `string \| undefined`                                                 | the browser's own | Via `GOG_CONFIG.datepicker.timeZone`, the same.                      |
| `ariaLabel`        | `string`                                                              | `''`              | Names the list. Unset, the list has no name, as any list in a page.  |

No outputs: a history is read. A link or a button goes in the slot.

**Two slots**, each a directive on an `<ng-template>` with a typed context and a `…TypeOf` input:

- `gogTimelineEvent` — what stands beside the mark, under the time, in place of the title and the
  description: who did it, "was" and "became", a link to the record.
- `gogTimelineMarker` — what stands on the line in place of the dot: a `gog-avatar` of the person.

## Decisions

- **It never sorts.** Newest first or oldest first is the order the server sent. The component
  displays, it does not manage data (the owner's rule, 2026-12-22, from `docs/scheduler.md`).
  `groupByDay` starts a heading where the day changes, so an unsorted array shows a day twice
  rather than being quietly rearranged.
- **Data and a slot, not a child component per event.** A history is always an array, and rows
  drawn by the component are what make the line, the days and the placeholders possible.
- **The mark is decoration.** Its colour and its icon are `aria-hidden`, so the words have to say
  what happened: "Payment failed", not "Payment" beside a red dot. `AGENTS.md` says so.
- **A day is a heading for the eye and a label for the list**, not an `<h3>`: the component cannot
  know the level the page is at. Each day is a list of its own, named by its date.
- **No "today" and "yesterday".** They go wrong in a page left open overnight, and on a server
  whose day is not the reader's.
- **`size` moves the text, the mark and the gaps together**, the mark a ratio of the font size, as
  in `gog-stepper`.

## What it is not

- **Not a stepper.** Steps are ahead and can be gone to; events are behind.
- **Not `gog-scheduler`'s `timeline` view**, which draws durations of resources along an axis. Here
  the distance between two events means nothing. The two names meet, so each page points at the other.
- **Not a table.** Records compared field by field are `gog-table`; a history is read top to bottom.
- **Not horizontal, and with no `alternate` sides.** PrimeNG has both. Text on alternating sides is
  slower to read and has no room on a phone, and a horizontal row fits about five events. If someone
  asks, `alternate` is the smaller of the two.
- **Not virtualized and not paged.** An app with a long history loads a page at a time and puts its
  own "Show more" button below.
- **Not an empty state.** With no events it draws nothing; `gog-empty-state` says why there are none.

---

## Iterations

| #   | What                                                                                                                                                         | Status        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------- |
| 1   | `@guildofgleks/ui/timeline`: events, marks, the line, time and time zone, `timePosition`, sizes, RTL, both slots, tokens, specs, showcase page, package docs | ✅ 2026-12-23 |
| 2   | `groupByDay` and `loading`                                                                                                                                   | ✅ 2026-12-23 |
| 3   | `PRIMENG.md` and the migration schematic: `p-timeline`'s `value`, `pTemplate="content"` and `"marker"` converted; `align`, `layout` and `"opposite"` by hand | ✅ 2026-12-23 |

## Geometry, colour and the gates

- **The line** is decorative and reads `--gog-border-color`; the mark stands on it.
- **The ring of a mark** is held to 3:1 against the page and a card, and its icon to 3:1 on its own fill,
  in every theme and severity: `check:contrast` has the pairs.
- **The time** is muted text, held to 4.5:1.
- **A new entry point triggers `npm run check:install`**, and needs its page in that script's
  `SMOKE` table.
- **The version.** New API is a minor, so the changelog's open `21.21.1` heading becomes `21.22.0`
  when the first code lands.

## As it finished (2026-12-23)

Built as planned, all three iterations. What the plan did not have:

- **A mark has a ring.** The plan held the mark's colour to 3:1 against the page, and `check:contrast` failed
  it eight times on its first run: `material`'s amber is 1.79:1 on a surface, `primeng`'s green 2.18:1. A dot has
  nothing else to be seen by, and the library does not give a theme a second set of status colours. So the
  mark is edged in `--gog-control-boundary-color`, computed for 3:1 in every theme, and the fill is only a hint.
- **`timePosition="beside"` writes the date and the hour on two lines.** One string in a narrow column broke
  as "8:12 / AM".
- **A custom marker is not hidden from assistive tech.** An avatar's name is worth hearing.
- **`loading` has no row count of its own**: as many rows as there are events, or three.
- **The first line is centred on the mark** by measuring it in Chrome: within 1px in all 20 timelines on the
  showcase page, at every size and in both time positions.
- **`npm run check:install` passed** on 2026-12-23, after the last change: three files and one entry point more than
  21.21.0, nothing removed, and the packed tarball installs, builds, prerenders and hydrates in a clean app.
