# `gog-descriptions` — a record, as labels and values

Target: 21.23.0, with `gog-gantt`. The filename carries no version on purpose.

The component was chosen by the owner on 2026-12-22 (`docs/component-proposals.md`). This API was approved on
2026-12-23. It is purely additive.

---

## The question this plan exists to answer

**What does it own that two `<div>`s and a flex row do not?** A real employee page, read for this plan, has 23 such rows
written by hand. Four things were wrong with them, and each is a reason for the component.

### 1. The pair is a pair

By hand it is a `<div>` beside a `<div>`, and nothing says that one names the other. This is what `<dl>`, `<dt>` and `<dd>` are for.
Screen readers differ in how much of it they announce, and VoiceOver is the weakest, but none does worse than with plain `<div>`s.

### 2. A value that is missing

The rows showed a label with nothing beside it, and a reader cannot tell "not filled in" from "failed to load". Here an empty value is a dash
for the eye and the words "Not specified" for a screen reader, the same on every page of the app.

### 3. The columns

The label was `min-width: 40%`, so a long one pushed its own value out of line with the rest. And one column on a wide screen is a strip of text
with an empty half beside it. The component keeps the values in line, takes as many columns as fit, and puts the label above on a phone.

### 4. Loading

The record arrives after the page. The labels are known already, so they stay, and each value is a placeholder until it comes: nothing jumps.

---

## What it is

```html
<gog-descriptions [columns]="2" [loading]="employee.isLoading()">
  <gog-description label="Department" [value]="person()?.department" />
  <gog-description label="Hired" [value]="person()?.hired | date" />
  <gog-description label="Status" [value]="person()?.status">
    <gog-tag>{{ person()?.status }}</gog-tag>
  </gog-description>
  <gog-description label="Notes" [value]="person()?.notes" wide />
</gog-descriptions>
```

### `gog-descriptions`

| Input           | Type                  | Default    | Notes                                                                            |
| --------------- | --------------------- | ---------- | -------------------------------------------------------------------------------- |
| `columns`       | `number`              | `1`        | The most there can be. Fewer when they do not fit, with no breakpoints to write. |
| `labelPosition` | `'beside' \| 'above'` | `'beside'` | `'beside'` becomes `'above'` by itself where there is no room.                   |
| `dividers`      | `boolean`             | `false`    | A line under each row.                                                           |
| `loading`       | `boolean`             | `false`    | A placeholder for each value, and `aria-busy`.                                   |
| `emptyText`     | `string`              | `'—'`      | What stands for a missing value.                                                 |
| `size`          | `GogSize`             | `'md'`     | Text and gaps together.                                                          |
| `ariaLabel`     | `string`              | `''`       | Names the list, where no heading does.                                           |

"Not specified" is a new key in `GOG_CONFIG.labels`, as every built-in word is.

### `gog-description`

| Input   | Type                                    | Default  | Notes                                                                     |
| ------- | --------------------------------------- | -------- | ------------------------------------------------------------------------- |
| `label` | `string`                                | required |                                                                           |
| `value` | `string \| number \| null \| undefined` | —        | The text. `null`, `undefined` and a blank string are missing; `0` is not. |
| `wide`  | `boolean`                               | `false`  | Takes the whole row: an address, a note.                                  |

Content between the tags is drawn in place of the text: a tag, a link, an avatar. With `value` bound as well, a missing value still
gives the dash, so the page needs no `@if` around its tag. Content with no `value` bound is always drawn.

No outputs: a record is read.

## Decisions

- **Child elements, not an array.** A history or a table is an array of like things; the fields of a record are unlike, known when the page is
  written, and half of them want a tag or a link. An array would need a template per field and lose the type of each. A list
  that does come from the server is one `@for`.
- **The HTML stays valid.** A `<dl>` may hold `<div>`, `<dt>` and `<dd>` and no custom element, so `gog-description` only carries its
  content, and `gog-descriptions` draws the `<div><dt><dd>`.
- **`wide`, not `span="2"`.** A span of two means nothing once the columns have become one, and the whole row is what is asked for.
- **`columns` is a ceiling.** The component's own width decides, not the screen's: the same record sits on a page and in a drawer.
- **It does not format dates.** `value` is text, so the app's pipe is where a date is shaped. A birthday and a moment in time are read
  differently, and the component could not tell which it was given.
- **Nothing hides an empty row.** Hiding is an `@if` in the app, and a field that vanishes is a question the reader cannot ask.

## What it is not

- **Not a card.** No title and no border: `gog-panel` and `gog-card` have them, and `gog-accordion` folds. A record in sections is
  several of these, each in its own panel.
- **Not a form.** Editing in place is a form with fields; this is what is shown when it is not being edited.
- **Not a table.** Several records compared field by field are `gog-table`.
- **No copy button.** A `gog-button` in the content is one line.

PrimeNG has no such component, so there is nothing to convert and no work in the migration schematic.

---

## Iterations

| #   | What                                                                                                                                  | Status        |
| --- | ------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `@guildofgleks/ui/descriptions`, all of the API above: tokens, specs, sizes, RTL, `check:contrast` pairs, showcase page, package docs | ✅ 2026-12-23 |
| 2   | Tried on a real record page in the migration copy, beside the original: what had to be worked around is what the API got wrong        | ✅ 2026-12-23 |

## To be settled while building

- **How the label moves above.** A container query would do it, but it makes the component's width independent of its content, and it would
  collapse in a place that shrinks to fit. A wrapping flex row has no such trap and is tried first.
- **Labels in line without `subgrid`**, which is newer than the oldest browsers supported here: a fixed share of the row, in a token.
- **A new entry point triggers `npm run check:install`**, and needs its page in that script's `SMOKE` table. Once, at the end of 21.23.0.

## Iteration 1, as it finished (2026-12-23)

Built as planned. What the plan did not have, or had wrong:

- **`emptyText` is empty by default, not `'—'`.** The dash is hidden from a screen reader, which hears "Not specified". A text of the app's own is
  words already, and is read as it is; the two cases have to be told apart.
- **Label widths are in em, not a share of the row.** A share would give a `wide` field a wider label than the rest.
- **The label goes above by flex wrapping**, as hoped, with no container query. Its widths are `width` and not `flex-basis`: in a place that shrinks
  to fit, only a width counts, and the first version came out 47px wide there.
- **Rows with a tag or a button are level across columns**, by grid baseline alignment. With `dividers` they are not: there each
  field is as tall as its row, for the line under it, and its text sits higher than a neighbour's tag by 1px at `sm` and about 5px at `md`.
- **A row with a tag is 2px lower while it loads**: the placeholder is a line tall, and a tag is taller than a line.
- **No `SMOKE` page is needed**: `check:install` tests every component's own path by itself.

## Iteration 2, as it finished (2026-12-23)

The employee page this plan began with, rewritten and set beside the one it replaces: the app's own styles, in a build apart, with an invented
person in place of the server.

- **All 23 fields fitted, with nothing worked around** and no change to the API. The template went from 194 lines to 137, and three classes of CSS went.
- **"null null" is gone.** The page joined a series and a number that were both missing. As `value="{{ series }} {{ number }}"` it is blank, so a dash.
- **Three ways of saying "nothing"**, an empty place, "-" and "no data", became one.
- **A field with a popover and a name in it** is content, with `value` bound for the dash.
- **The page is 48px taller** of 770, from the gap between rows. The text is `md`, 14px, where the page had 16px: `size="lg"` keeps it.
