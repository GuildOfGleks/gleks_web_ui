# `gog-gantt` — a plan of work, drawn along the days

Target: 21.23.0. The filename carries no version on purpose. The API and
the version were approved by the owner on 2026-12-23.

Asked for by the owner on 2026-12-23, for two apps: one with tens of tasks and no links between them, one with
hundreds, with links. Both need columns on the left (assignee, dates, status) and editing with the mouse, which
**the server confirms**. Purely additive, in an entry point of its own: `@guildofgleks/ui/gantt`.

---

## The question this plan exists to answer

**Where does the chart end and the plan begin?** A Gantt product schedules: it moves what depends on a moved
task, finds the critical path, levels people. This one does none of that. The front end displays and offers the
tool; the server decides (the owner's rule, 2026-12-22, from `docs/scheduler.md`). So the chart draws what it was
given, says what the reader asked to change, shows that it is waiting, and draws the answer.

## What a real one taught

One of the two apps has a read-only Gantt on a general charting library. What it had to do by hand is
what this component should own:

- **The tasks are a flat list with a parent's id**, not nested. So is nearly every table of tasks.
- **The finish date is the last day of the work**, inclusive, with no hours: `2026-12-25` ends on the evening of the 25th.
- **A date with no time is a day, not an instant.** `new Date('2026-12-25')` is the 24th west of Greenwich.
- **Tasks with no dates were given invented ones**, so a reader could not tell them from planned ones.
- **Colours come from the server**, a hex per status, sometimes too dark or too pale to read text on.
- **The whole chart was rebuilt on every change**, then its zoom put back by a timer.
- **The list on the left was one label**, with the assignee and the status only in a tooltip.

---

## What it is

```html
<gog-gantt
  ariaLabel="Project plan"
  [tasks]="tasks()"
  taskKey="taskId"
  taskParent="parentTaskId"
  taskTitle="name"
  taskStart="startDate"
  taskEnd="finishDate"
  taskProgress="progressPct"
  taskColor="statusColor"
  [links]="relations()"
  linkFrom="sourceTaskId"
  linkTo="targetTaskId"
  [(zoom)]="zoom"
  [readonly]="false"
  [saveChange]="save"
  (gogTaskClick)="open($event)"
>
  <gog-gantt-column field="leadName" header="Assignee" width="10rem" />
  <gog-gantt-column field="statusName" header="Status" width="8rem">
    <ng-template gogGanttCell let-task><gog-tag>{{ task.statusName }}</gog-tag></ng-template>
  </gog-gantt-column>
</gog-gantt>
```

### Tasks

| Input           | Type                                                                  | Default       | Notes                                                                          |
| --------------- | --------------------------------------------------------------------- | ------------- | ------------------------------------------------------------------------------ |
| `tasks`         | `readonly T[]`                                                        | `[]`          | Flat, siblings in the order given. Never sorted, never changed.                |
| `taskKey`       | `GogOptionAccessor<T, unknown>`                                       | `'id'`        | Unique. What `taskParent`, the links and `expanded` hold.                      |
| `taskParent`    | `GogOptionAccessor<T, unknown>`                                       | `'parent'`    | The parent's key. A key that is not in `tasks`, or a circle: drawn at the top. |
| `taskTitle`     | `GogOptionAccessor<T, string \| null \| undefined>`                   | `'title'`     | The first column, with the tree's arrow.                                       |
| `taskStart`     | `GogOptionAccessor<T, Date \| string \| number \| null \| undefined>` | `'start'`     | The first day.                                                                 |
| `taskEnd`       | same                                                                  | `'end'`       | **The last day, included.**                                                    |
| `taskProgress`  | `GogOptionAccessor<T, number \| null \| undefined>`                   | `'progress'`  | 0 to 100. None: no filled part.                                                |
| `taskMilestone` | `GogOptionAccessor<T, boolean \| null \| undefined>`                  | `'milestone'` | A diamond on its day.                                                          |
| `taskVariant`   | `GogOptionAccessor<T, GogSeverity \| null \| undefined>`              | `'variant'`   | The bar's colour, the theme's own.                                             |
| `taskColor`     | `GogOptionAccessor<T, string \| null \| undefined> \| null`           | `null`        | A CSS colour from the server, over `taskVariant`.                              |
| `taskReadonly`  | `GogOptionAccessor<T, boolean \| null \| undefined>`                  | `'readonly'`  | This one cannot be changed while the rest can.                                 |

### Links

| Input      | Type                                                          | Default  | Notes                                                                           |
| ---------- | ------------------------------------------------------------- | -------- | ------------------------------------------------------------------------------- |
| `links`    | `readonly L[]`                                                | `[]`     | One to a hidden or missing task is not drawn.                                   |
| `linkFrom` | `GogOptionAccessor<L, unknown>`                               | `'from'` | The key of the task that goes first.                                            |
| `linkTo`   | `GogOptionAccessor<L, unknown>`                               | `'to'`   |                                                                                 |
| `linkType` | `GogOptionAccessor<L, GogGanttLinkType \| null \| undefined>` | `'type'` | `'FS'` (default), `'SS'`, `'FF'`, `'SF'`. A function maps a server's own words. |

### The rest

| Input                                  | Type                                                                | Default  | Notes                                                                                     |
| -------------------------------------- | ------------------------------------------------------------------- | -------- | ----------------------------------------------------------------------------------------- |
| `zoom`                                 | `GogGanttZoom`, **model**                                           | `'week'` | `'day'`, `'week'`, `'month'`, `'quarter'`, `'fit'`: the whole plan in the width there is. |
| `zooms`                                | `readonly GogGanttZoom[]`                                           | all five | The toolbar's switch; one or none hides it.                                               |
| `expanded`                             | `readonly unknown[] \| null`, **model**                             | `null`   | Keys of the open tasks; `null` is all of them.                                            |
| `hiddenDays`                           | `readonly number[]`                                                 | `[]`     | Weekdays shaded, 0 = Sunday. Not left out: a bar's length stays true.                     |
| `readonly`                             | `boolean`                                                           | `true`   |                                                                                           |
| `canPlace`                             | `((place: GogGanttPlace<T>) => boolean) \| null`                    | `null`   | As on `gog-scheduler`: refuses as the pointer moves.                                      |
| `saveChange`                           | `((change: GogGanttChange<T, L>) => Promise \| Observable) \| null` | `null`   | See _The server confirms_.                                                                |
| `loading`                              | `boolean`                                                           | `false`  |                                                                                           |
| `size`                                 | `GogSize`                                                           | `'md'`   |                                                                                           |
| `locale`, `timeZone`, `firstDayOfWeek` | as on `gog-scheduler`                                               | the same | Via `GOG_CONFIG.datepicker`.                                                              |
| `ariaLabel`                            | `string`                                                            | `''`     | Needs one; a dev-mode warning without.                                                    |

Outputs: `gogTaskClick` (the task), `gogLinkClick` (the link), `gogSaveError` (`{ change, error }`).

`gog-gantt-column`: `field`, `header`, `width`, `align`, and a `gogGanttCell` template. Slots on the
chart: `gogGanttBar` (what stands in a bar) and `gogGanttTooltip` (what a pointer or focus on a bar shows).

## The server confirms

`saveChange` is a function that returns a promise or an observable, as `loadChildren` is on `gog-tree`.

```ts
save = (change: GogGanttChange<Task, Relation>) =>
  this.api.apply(change).pipe(tap((tasks) => this.tasks.set(tasks)));
```

1. The reader lets go. The bar **stays where it was dropped**, drawn as waiting, and that task takes no other change.
2. It succeeds: the wait ends and the chart draws `tasks`, **whatever the server made of it**. It may have moved
   ten other tasks, or put this one a day later.
3. It fails: the bar goes back, the refusal is announced, and `gogSaveError` hands the error to the app's toast.

An output alone cannot do this. The bar would jump back on release and forward again on the answer, or every
app would write the waiting and the undoing itself, each its own way.

`GogGanttChange<T, L>` is one of:

- `{ change: 'move' | 'resize', task, start, end, previousStart, previousEnd }`
- `{ change: 'progress', task, progress, previousProgress }`
- `{ change: 'link', from, to, type }` and `{ change: 'unlink', link }`

## Decisions

- **Whole days only.** Hours along an axis are `gog-scheduler`'s timeline view. This is what lets the end be the
  last day, as people say it, where the scheduler's is exclusive. `AGENTS.md` says so in both places.
- **`YYYY-MM-DD` is read as that day in every time zone.** A `Date`, a number or a string with an hour is an instant, read on
  `timeZone`'s clock. Out go `Date`s at the start of the day there, as from `gog-datepicker`.
- **A flat list only**, with no nested form. Links are by key as well, and two shapes would double every rule.
- **A task with no dates has a row and no bar**, and says so to a screen reader. One date of two: a one-day bar.
  Nothing is invented.
- **A parent with no dates of its own spans its children**, and is drawn as a bracket. That is drawing, not
  scheduling: it is never reported as a change. A parent that has dates is drawn by them, even if a child sticks out.
- **A parent is not dragged** unless it has dates of its own.
- **Text never stands on a server's colour.** The title is in the list; a bar's text goes beside it. The bar is edged in
  `--gog-control-boundary-color`, so a pale one is still seen, as `gog-timeline`'s marks are.
- **Everything has a fixed row height**, a cell's text on one line with an ellipsis. It is what keeps the two halves level, and what
  windowing needs.
- **Columns of its own, not `gog-column`**: that one brings sorting, filters and the table's bundle.
- **The critical path is a colour.** The server marks the tasks; `taskVariant` draws them.

## Editing

With the mouse or a pen: drag a bar to move it, its ends to stretch it, the handle under it for its progress, and from the
dot at an end to another bar for a link. Every one of them is also in a `gog-context-menu`, which is what the
keyboard and touch use, as in the scheduler. Escape drops a drag. A refused place is outlined.

## Accessibility

The list is a `treegrid`: ↑/↓ between tasks, ←/→ to close and open, Home/End. A bar is a button in its row, named in full: "Design, December 21 to 25,
2026, 40% done, waits for Survey". The links are said in the names of the tasks they join, and the drawn lines
are `aria-hidden`. The title column stays in sight when the days scroll.

## What it is not

- **Not a scheduler of work**: no moving of dependent tasks, no critical path, no levelling, no working-time arithmetic.
- **No baselines, no several bars in a row, no reordering of rows.** Each is a request to wait for.
- **No export.** An image or a PDF is the server's, or the browser's print.
- **No legend and no totals.** They are the app's words; `gog-tag` and `gog-badge` draw them, and the showcase shows it.

---

## Iterations

| #   | What                                                                                                                                                           | Status        |
| --- | -------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| 1   | `@guildofgleks/ui/gantt`, read-only: the tree, columns, the divider between the halves, bars, parents, milestones, progress, zoom, today, weekends, RTL, slots | ✅ 2026-12-23 |
| 2   | Links: four kinds, the routing of the lines, closed parents, `gogLinkClick`                                                                                    | ✅ 2026-12-23 |
| 3   | Editing: move, stretch, progress, link and unlink, the menu, `canPlace`, `saveChange`                                                                          | ✅ 2026-12-23 |
| 4   | Size: measured at 500 and 2000 tasks with 1000 links; `virtualize` if the numbers ask for it                                                                   | ✅ 2026-12-23 |

Iteration 1 is enough for an app that only shows a plan, and each later one leaves the earlier ones as they were.

## The gates

- `check:contrast` gets the bar's edge, the progress on its bar in every severity, the lines and "today".
- A new entry point triggers **`npm run check:install`**, with a page in its `SMOKE` table: a heavy one, like the scheduler.
- A DOM budget, measured in iteration 1: weekends and grid lines are one background, not a cell per task and day.

## Iteration 1, as it finished (2026-12-23)

Built as planned, on the branch `gantt`. What differs, or was not in the plan:

- **`hiddenDays` is `closedDays`.** The scheduler's `hiddenDays` leaves days out; these are shaded. One name for two things would
  be wrong in one of them.
- **`titleHeader` and `titleWidth`** for the first column, which is not a `gog-gantt-column`.
- **`gogGanttBar` does stand in the bar.** The app that fills it knows its own colours; what the chart writes itself, the percent, is
  beside the bar.
  With content in it, the progress is a strip along the bottom and the colour is paler: no one ink can be read on both the done and
  the undone half, and 0.2 of the colour is what keeps 4.5:1 in all twelve themes.
- **One button for "Collapse all" and "Expand all"**, whichever there is something left to do.
- **One scroller, the list `sticky` in it**, not two kept in step: the halves cannot come apart. The divider cuts the
  last columns off, and the titles stay.
- **A day is an integer** in `gantt-layout.ts`, so summer time has nothing to get wrong.
- **The middle day is what a change of scale keeps**, and only the reader's own scrolling moves it. Remembering the
  chart's own, stopped by an edge at the scale of months, lost today on the way back to days.
- **`'fit'` chooses its units by the width it has**, measured, so labels never run together.
- **`taskReadonly`, `readonly`, `canPlace` and `saveChange`** come with iteration 3, the links with iteration 2: an input that does
  nothing yet is not shipped.
- **DOM**: about 11 elements a task with two columns, and the days are one layer behind all the rows.
- **It opens on today, or on the end of the plan nearest to it**: a finished plan opened on empty days at first.
- **`check:install` passed on 2026-12-23**: `/gantt` is a new entry point, 27.4 kB as a lazy load, and nothing was removed.

## Iteration 2, as it finished (2026-12-23)

- **The lines are one SVG under the bars**, its paths in px from a day's width measured in the browser: an arrow and the 12px a line
  goes before it turns are not a number of days. A page rendered on the server has none until it hydrates.
- **The rows let the pointer through** where nothing is drawn, so the lines under them can be pressed: 12px wide, however thin they look.
- **A link under a closed parent is not drawn, and is still said** in the names of its tasks. It is not moved to the parent: that would
  draw a link the plan does not have.
- **A percent makes way** for a line that leaves the bar's end, and a line that goes straight on passes behind it.
- **`gogLinkClick` is for the pointer alone.** Removing a link from the keyboard comes with the menu, in iteration 3.
- **The chart scrolls in a `gog-scroll`**, which iteration 1 had missed, though the rule was written down. The owner saw it. Two older components had
  missed it too (`gog-splitter-pane`, the folded `gog-menubar`), so `npm run check:native-scroll` now holds the rule.

## Iteration 3, as it finished (2026-12-23)

- **`changes`, which the plan did not have.** One of the two apps has no links, and a menu offering it "Link to…" would be wrong there.
- **Editing is on only with a `saveChange`**: with nobody to ask, there is nothing a drag could end in.
- **The task being changed is changed in the tree**, by key, before anything is drawn from it. So its parent's bracket, its links and the days all
  follow, and new `tasks` may arrive in the middle of a drag.
- **The days only grow while a change lasts.** A plan whose first bar moved on lost a week at its start, and every bar jumped under the pointer. At
  the scale of `'fit'` they do not even grow until the drop: the whole chart would shrink away from the pointer.
- **The handles are drawn on one row**, the one the pointer is over, and the listeners exist while a button is down. Five more elements on each of
  hundreds of bars would be there for a pointer that is somewhere else.
- **From the menu, an edit is a line over the chart** with the days in it, two step buttons, "Save" and "Cancel": the same thing for the arrow keys
  and for a finger. Days are not cells here, so there is no place to press as there is in the scheduler.
- **A new link takes the other bar's start, and its end only on the last third**: a bar is mostly dropped on in the middle, and what is meant
  is nearly always "then this one".
- **An observable is not unsubscribed from** when the chart goes: that would abort the request.
- **A link cannot be removed by a right-click on its line**: the menu's resolver is handed HTML elements only. It is in the menu of both its
  tasks, and `gogLinkClick` is there for an app that wants more.

## Iteration 4, as it finished (2026-12-23)

Measured in Chrome on a production build, with two columns, editing on and 1000 links. In ms, script and layout:

|                       | 500, before | 500, now | 500, `virtualize` | 2000, before | 2000, now | 2000, `virtualize` |
| --------------------- | ----------- | -------- | ----------------- | ------------ | --------- | ------------------ |
| opening               | 242         | 207      | 38                | 875          | 897       | **67**             |
| another scale         | 156         | 113      | 11                | 493          | 523       | 16                 |
| one day of a drag     | **42**      | **15**   | 8                 | **151**      | 37        | **16**             |
| new `tasks`           | 41          | 13       | 7                 | 168          | 44        | 19                 |
| the pointer on a bar  | 6           | 7        | 1                 | 23           | 32        | 1                  |
| a frame of scrolling  | 17          | 17       | 17                | 32           | 34        | 17                 |
| elements in the chart | 9179        | 9179     | 551               | 27 469       | 27 469    | 589                |

- **Most of a drag was `Intl`**: a profile gave 60% of it to formatting the same few dates and reading the same few days on the zone's clock.
  Each is worked out once now. That is what 500 tasks needed, and it is on for everyone.
- **`virtualize` is what 2000 need**, and it is off by default for the reason it is on the other collections: the browser's own search and a
  reader's list of rows see only what is drawn, and that must not depend on how much data came.
- **A fixed row height, decided in the plan, made it small**: `GogVirtualWindow` as it was, a spacer above and one below.
- **A link is drawn when any part of it can be in sight**, its two tasks drawn or not.
- **A focused row that is scrolled away hands the focus to the grid**, which then is the tab stop. The next arrow key goes back to that row.
- **Until it is measured, 30 rows are drawn**: all of them would be the very cost it is there to avoid, and on a server there is no height.
- **`check:install` passed again on 2026-12-23**, with all four iterations in: `/gantt` is 40.4 kB as a lazy load, and the initial bundle is still
  115.33 kB.

## Tried on a real app (2026-12-23)

Both charts of the surveyed app, which drew them with Highcharts, beside the originals on the same made-up data; not yet with the app's own server.

- **Its two components are 752 lines instead of 1607**, templates and styles included. What went is the tree, the dates of parents, the timers that restored the
  scale, and the colours of a progress.
- **506 tasks open in 0.7 s instead of 1.5 to 2.3**, the page's own load included, with 494 elements instead of 5318.
- **Found here and fixed in the library**: with `'fit'`, a plan that ends with its last week had the last percent, a milestone's half and the lines around them cut off
  by the edge; and on a phone the scales were cut to a letter, since the rule that makes them smaller set tokens that only one `size` reads.
- **Not here, and there**: a menu that saves the chart as a picture, a PDF or a spreadsheet, and opens it on the full screen; choosing a stretch of time with the mouse.
  Nobody has asked for them yet.
- **A task with no dates says so.** The original drew it for one day at the start of the project, which nobody had planned.
