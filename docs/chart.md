# `gog-chart` — bars, lines and shares

Target: 21.23.0, asked for by the owner on 2026-12-23. The filename carries no version on purpose. The API was approved the same day.
Purely additive, in an entry point of its own: `@guildofgleks/ui/chart`.

It reverses D5 of `docs/primeng-migration.md`, "no wrapper, use Chart.js directly". It is still not a wrapper: see the first decision.

---

## The question this plan exists to answer

**What does an app write by hand around a charting library, every time?** One of the surveyed apps has ten charts on a wrapper around
Chart.js: bars, bars lying down, stacked bars, lines and pies. Around them it wrote:

- **The theme, by hand, for every chart.** A canvas cannot read a CSS variable, so the colours of the text and the grid are copied out with
  `getComputedStyle` when the page opens, and stay as they were when the reader switches the theme. Two charts have light theme colours typed in.
- **Colours by chance.** A result with no colour of its own gets `Math.random()`, so it changes on every visit. In another chart each bar of one
  series has a different colour, which says nothing.
- **Two scales in one chart**, visits on the left and people on the right. Where the lines cross depends on the scales, and means nothing.
- **Nothing for a screen reader or a keyboard.** A canvas is one empty rectangle.
- **A list of labels and lists of numbers beside it**, taken apart from an array of objects that was already right.

The component owns the first four by how it is built, and takes the array as it is.

---

## What it is

```html
<gog-chart
  type="bar"
  ariaLabel="Results by test"
  [data]="tests()"
  category="testName"
  stacked
  (gogPointClick)="open($event.item)"
>
  <gog-chart-series value="passedCount" label="Passed" color="success" />
  <gog-chart-series value="failedCount" label="Failed" color="danger" />
</gog-chart>
```

### `gog-chart<T>`

| Input           | Type                                          | Default  | Notes                                                                             |
| --------------- | --------------------------------------------- | -------- | --------------------------------------------------------------------------------- |
| `type`          | `'bar' \| 'line' \| 'area' \| 'doughnut'`     | `'bar'`  | Can change while it is shown: the data is the same.                               |
| `data`          | `readonly T[]`                                | `[]`     | Your own objects, drawn in the order given.                                       |
| `category`      | `GogOptionAccessor<T, string \| number>`      | `'name'` | What a row is: a name, a day already written as you want it.                      |
| `horizontal`    | `boolean`                                     | `false`  | Bars lying down, for long names.                                                  |
| `stacked`       | `boolean`                                     | `false`  | Bars and areas.                                                                   |
| `categoryColor` | `GogOptionAccessor<T, GogChartColor \| null>` | —        | A colour per row: the slices of a doughnut.                                       |
| `valueFormat`   | `(value: number) => string`                   | `Intl`   | On the axis, in the tooltip and in the table. The default is in the app's locale. |
| `legend`        | `boolean`                                     | `true`   | Not drawn for a single series, which the title of the page has named.             |
| `loading`       | `boolean`                                     | `false`  | A placeholder of the same height; `aria-busy`.                                    |
| `emptyText`     | `string`                                      | `''`     | Unset, `GOG_CONFIG.labels`.                                                       |
| `ariaLabel`     | `string`                                      | required | Names the chart.                                                                  |

`gogPointClick` carries the `item`, its series, the value and the index. The height is a token, `--gog-chart-height`.

### `gog-chart-series`

| Input   | Type                                                       | Default  | Notes                                                |
| ------- | ---------------------------------------------------------- | -------- | ---------------------------------------------------- |
| `value` | `GogOptionAccessor<T, number \| null \| undefined>`        | required | Missing is a gap, never a zero.                      |
| `label` | `string`                                                   | required | In the legend, the tooltip and the table.            |
| `color` | `GogChartColor`: `1` to `8`, a `GogSeverity`, a CSS colour | by order | `success` and `danger` are for what is good and bad. |

## Decisions

- **SVG of our own, no Chart.js.** The package has no dependency but Angular, and Chart.js complete is 71 kB compressed. More than the size, it draws on a
  canvas: the theme, the keyboard, the text and the print would all have to be put back by hand. The four kinds above are bars, paths and arcs.
  The aim is under 20 kB, lazy.
- **What it costs**: no zoom, no thousands of points, no animation of the data, and none of Chart.js's other kinds. An app that needs those takes a
  charting library, and `PRIMENG.md` goes on saying so.
- **Series are elements, as `gog-column` and `gog-gantt-column` are**, and the data stays one array of the app's objects.
- **Eight colours, as tokens, chosen by computation.** A set for light grounds and one for dark, checked on every theme by a new CI step: told
  apart by a colour-blind reader, and 3:1 against the ground. They are given in a fixed order. A ninth series is not given an invented colour:
  development mode warns, and the answer is "Other".
- **One scale.** No second axis, by decision. Visits and people are two charts, one above the other.
- **The scale starts at zero for bars and areas**, whose length is what is read. A line may start higher.
- **A table for those who cannot see the chart**, hidden to the eye, from the same data. The arrow keys move over the points, and the
  tooltip follows them as it follows the pointer.
- **`'doughnut'` and no `'pie'` or `'polarArea'`.** A pie is a doughnut without the total in the middle. A polar area shows a value by the square of
  its radius, so twice as much looks four times as much.
- **Zoom and thousands of points are not built, and are not shut out** (the owner's condition, 2026-12-23). Everything is drawn from a visible range of
  rows, which today is all of them, so a zoom would change the range and nothing else. The arithmetic of scales and shapes is plain functions apart from
  the component. Iteration 1 measures 1000 and 5000 rows, and what they show is written here before the lines are built on it.
- **It never sums, sorts or groups.** The server did.

## Iterations

| #   | What                                                                                                                                              | Status |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | The palette and its check. Bars: side by side, stacked, lying down; scale, grid, legend, tooltip, keyboard, table, `loading`, SSR, RTL            |        |
| 2   | Lines and areas, with gaps; labels that thin out when there are many                                                                              |        |
| 3   | The doughnut, with the total in the middle                                                                                                        |        |
| 4   | Tried on the surveyed app's own dashboard beside the original; size and speed measured; the recipe for `p-chart` in `PRIMENG.md`; `check:install` |        |

Each is a commit of its own, and 21.23.0 can go out after any of them.
