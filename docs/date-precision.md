# Months and years in `gog-datepicker`

Target: 21.21.0, phase 3 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

```html
<gog-datepicker label="Period" precision="month" [(value)]="month" />
```

## Decisions

1. **Two things, not one.** The title opens months and then years in every calendar, with no input;
   `precision` is for a field whose answer is a month or a year.
2. **`precision`, not `view`.** PrimeNG's `view="month"` names a screen, and the same screen also shows
   on the way to a day. What differs is what the value stands for.
3. **The value stays a `Date`**, the first day. A range's `end` is a first day too: moving it to the
   month's last day would make one mode's dates mean something else.
4. **The format follows by itself.** PrimeNG needs `dateFormat="mm/yy"` beside `view`, and shows a day
   without it. An app's configured format gives the order and the separator.
5. **`disabledDates` is not asked on the way to a day**: a month whose first day is out may still hold
   days that are not. There, only `min` and `max` count.
6. **One grid, whatever `numberOfMonths` says.** A year is one screen.

## For the schematic

`view="month"` and `view="year"` become `precision`. `dateFormat` is translated as for any field, and
dropped where it is only the month and year in the app's own order.
