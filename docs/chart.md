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
| `type`          | `'bar' \| 'line' \| 'area' \| 'doughnut'`     | `'bar'`  | Also `'pie'`, `'polar'` and `'radar'`. Can change while it is shown.              |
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
- **The other round charts too** (the owner's wish of 2026-12-23: what PrimeNG's charts can show, in our own code and look; this reverses "no pie, no polar area"). `'pie'` is
  the doughnut without its hole. `'polar'` shows a value by the **area** of its slice and not by the radius, which would make twice as much look four times as much.
  `'radar'` is for one or a few things measured on the same scale along several sides.
- **The second axis is the one thing left out.** It is a picture of two scales and not of the data. The same rows go into two charts, one above the other.
- **Zoom and thousands of points are not built, and are not shut out** (the owner's condition, 2026-12-23). Everything is drawn from a visible range of
  rows, which today is all of them, so a zoom would change the range and nothing else. The arithmetic of scales and shapes is plain functions apart from
  the component. Iteration 1 measures 1000 and 5000 rows, and what they show is written here before the lines are built on it.
- **It never sums, sorts or groups.** The server did.

## Iterations

| #   | What                                                                                                                                              | Status |
| --- | ------------------------------------------------------------------------------------------------------------------------------------------------- | ------ |
| 1   | The palette and its check. Bars: side by side, stacked, lying down; scale, grid, legend, tooltip, keyboard, table, `loading`, SSR, RTL            | ✅     |
| 2   | Lines and areas, with gaps, `smooth` and `dashed`; a series with a `type` of its own, for a line over bars                                        | ✅     |
| 3   | `'doughnut'` with the total in the middle, and `'pie'`                                                                                            | ✅     |
| 4   | `'radar'` and `'polar'`                                                                                                                           | ✅     |
| 5   | Tried on the surveyed app's own dashboard beside the original; size and speed measured; the recipe for `p-chart` in `PRIMENG.md`; `check:install` | ✅     |

Each is a commit of its own, and 21.23.0 can go out after any of them.

## Iteration 1, as it finished

**What 1000 and 5000 rows cost**, two series side by side, the production build in Chrome on a desktop:

| Rows | Elements | Open   | New data | A move of the pointer, with its frame |
| ---- | -------- | ------ | -------- | ------------------------------------- |
| 100  | 740      | 26 ms  | 25 ms    | 18 ms                                 |
| 1000 | 7021     | 97 ms  | 101 ms   | 22 ms                                 |
| 5000 | 34 939   | 489 ms | 535 ms   | 33 ms                                 |

So a thousand rows need nothing done. At five thousand the time goes on elements, seven for a row, and bars are then thinner than a pixel anyway. Every
part is drawn from `shown()`, a slice of the rows by `range()`: a zoom is another range and the way to choose it, with no change to the scale, the bars, the
keyboard or the table. A line over many rows will be one path and not an element for each, so iteration 2 is cheaper than this one.

**8.2 kB compressed**, without the skeleton it shows while loading.

What came out differently from the plan:

- **Bars are boxes, not SVG.** A bar is a rectangle with a place in percent, so it is right on a server, at any width and in RTL with nothing measured, and has a
  gap of exactly 2px. SVG that stretches would stretch its rounded ends too. Lines and arcs will be SVG.
- **The chart has a ground of its own**, `--gog-chart-bg`, the theme's surface. Colours can be computed against a known ground and not against wherever it is put.
- **Three sets of colours and not two.** The grey of `bevel` is neither light nor dark enough for either. Every theme declares all twelve: custom properties
  inherit, and a dark part of a light page would draw with the light set. `check:chart-palette` holds that, the contrast and the distances. Only neighbours are
  held apart, since no eight colours keep all 28 pairs apart.
- **The four statuses are the chart's own tokens.** The theme's fills are made to have text on them, and `material`'s amber is 1.8:1 against its surface.
- **`locale`** is an input, as on `gog-numberfield`.
- **`loading` keeps what is drawn**, dimmed, and shows the placeholder only when there is nothing yet.
- **Names thin out already here**: ninety bars need it as much as ninety points.
- **The plot is a `slider` to assistive tech**: one stop, the arrow keys choose a row, and its text says the row's values.

Seen and not by any test: the bars of one row were first drawn over each other, the calculation of their place standing on an element that did not know which
bar it was for. The specs have no layout, so **the bars are looked at**, in Chrome, after a change to that stylesheet.

## Iteration 2, as it finished

Two lines instead of two series of bars, measured the same way:

| Rows | Elements | Open   | New data | A move of the pointer, with its frame |
| ---- | -------- | ------ | -------- | ------------------------------------- |
| 100  | 447      | 20 ms  | 18 ms    | 18 ms                                 |
| 1000 | 4046     | 42 ms  | 21 ms    | 18 ms                                 |
| 5000 | 20 045   | 192 ms | 244 ms   | 16 ms                                 |

A line is one path however long, so what is left is four elements for each row of the hidden table. The entry point is 10.4 kB compressed.

- **`type` on a series** was not in the plan. It is how a line goes over bars, on the same scale. The bars keep their places as if the line were not there.
- **`smooth` cannot invent a value**: the curve stays between the two it joins (Steffen's method). The usual spline swings past a peak, and shows visitors nobody counted.
- **Zero is left out for lines alone**, and only where all the values are further from it than from each other. Uptime from 98.6 to 99.9 is then not a flat line.
- **A value with a gap on both sides is a dot**, or it would not be seen at all.
- **Nothing is measured to draw.** The drawing is a square stretched over the plot, with lines that keep their thickness, so a server draws the same.
- **A line over bars has an edge of the ground.** Only neighbours in the palette are kept apart, and a line crosses every bar.
- **`horizontal` is ignored with a line**, which goes along the rows as time does.

## Iteration 3, as it finished

- **The last slice is beside the first**, which bars never are. Of all the numbers of slices only seven went wrong: the seventh colour is too near to the first for a colour-blind reader. Seven slices go without the sixth colour, the only one of the eight that can be left out in every theme. `check:chart-palette` now holds the round order too.
- **The rows are the slices**, so the legend lists the rows, each with its value and its share. With those in sight nothing has to be written on a slice, where a small one has no room.
- **The middle of a doughnut shows the slice that is pointed at**, and the total otherwise. A tooltip there covered half of the total. A pie has the tooltip.
- **12.3 kB compressed** by now, of the 20 it may be.
- **The total is the one sum the component makes**: a share of a whole cannot be drawn without it.
- **A value below zero has no slice**, and stays in the table.
- **Clockwise in RTL too**, as a clock is. The list beside it is mirrored.
- **A series' `type` is `GogChartSeriesType`**, without the round ones, so a slice over bars does not compile.

## Iteration 4, as it finished

- **A polar slice is as large as its value**, by its area. Chart.js, and so PrimeNG, uses the radius, and there 412 beside 198 looks more than four times as much.
- **A polar chart has no shares**: the rows are compared and are not parts of anything. A row with no value keeps its turn, and is in the list.
- **A slice is found by the turn and not by its shape**, so a small one can be pointed at anywhere in its direction. A radar takes the nearest side.
- **A missing value opens a radar's shape**, and an open shape is not filled. Drawn as zero it would be a claim.
- **A radar's tooltip is across the middle** from the side that is pointed at, whose values it would cover.
- **The numbers of the scale are under the shapes.** Drawn over them, they hid the corners of the first side: seen in Chrome, and by no test.
- **The names have the room there is**: the drawing gets smaller in a narrow place (container units, which every supported browser has), and they may use the chart's own padding.
- **14.9 kB compressed**, with every kind of chart in it. The aim was under 20.

## Iteration 5, as it finished

The surveyed app's dashboard, five Chart.js charts, drawn by `gog-chart` beside the original on the same made-up data, in light, dark, empty and at 390px. Not yet
seen with the app's own server.

- **Its 329 lines of chart configuration are 84**: the functions that made `labels`, `datasets` and options are gone, and the rows go in as they came.
- **14.9 kB compressed against 70.5** for `chart.js/auto`, which is what a wrapper loads.
- **It follows the theme.** The original reads the page's colours once, when it opens.
- **One chart became two.** The number of tests and the average mark were on one scale, where a mark of 80 beside 400 tests says nothing. Each needs a heading then,
  since a single series has no legend.
- **Statuses and the theme's colours do not mix.** A result the app had no colour for got the theme's fourth, which on a dark ground is nearly the warning's. Give such
  a row a grey; `categoryColor` says so. The original gave it a random colour on each load, and here it was the same as another's.
- **The recipe for `p-chart` is in `PRIMENG.md`.** There is no automatic conversion: the data is built in code, and a template does not show it.
- **`check:install` passed on 2026-12-23**, with the whole of 21.23.0 in: `/chart` is 13.5 kB as a lazy load, and the initial bundle is still 116.2 kB. Run it again if
  the package changes its shape before the release.

### The rest of the app's charts

Its other six pages, eight more charts, are drawn by `gog-chart` too, and Chart.js and Highcharts are out of the app: 70.5 kB of the first alone. A chart of visits and
visitors, on two scales, became two charts. Nothing was missing from the component for any of them.
