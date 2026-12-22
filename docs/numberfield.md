# `gog-numberfield`

Target: 21.21.0, the first P1 item of phase 4 in `docs/primeng-migration.md`. Approved by the owner on
2026-12-16; done.

```html
<gog-numberfield label="Amount" formControlName="amount" currency="EUR" />
<gog-numberfield label="Weight" [(value)]="weight" [fractionDigits]="3" suffix=" kg" />
<gog-numberfield label="Quantity" [(value)]="quantity" min="1" max="99" showButtons />
```

## Decisions

1. **`number | null`, everywhere.** No text leaves the component.
2. **Formatted at rest, plain while edited.** PrimeNG formats on every key, which moves the caret and
   makes deleting a separator a special case. The caret lands on the digit that was pressed.
3. **It draws itself with a `gog-inputfield`**, so the box, floating labels, icons, addons and
   `gog-input-group` need nothing of their own. The two talk through `GOG_NUMBER_HOST`, an internal
   token. `type="number"` on the text field stays, for a number with no format.
4. **A comma and a point both type the locale's separator.** In pasted text one of them may be grouping:
   the last of two kinds is the decimal one, and a lone one is grouping only where the locale groups
   with it and three digits follow.
5. **Bounds and rounding apply on leaving and on Enter**, never to a value that was not typed into.
6. **No digit is dropped by default.** `Intl` rounds to three; here only `fractionDigits` or a currency
   rounds.
7. **Home and End go to `min` and `max`** where there is one, as a spinbutton's do; otherwise they move
   the caret. The wheel does nothing.

A code from an SMS is not a number (`012345`), and is a component of its own.

## For the schematic

`<p-inputnumber>` → `<gog-numberfield>`. `mode="currency" currency="X"` → `currency="X"`;
`minFractionDigits` / `maxFractionDigits` → `[fractionDigits]="{ min, max }"`; `useGrouping` →
`grouping`; `locale`, `prefix`, `suffix`, `min`, `max`, `step` and `showButtons` keep their names.
`showClear` → `clearable`. `buttonLayout`, `currencyDisplay` and the button icons have no counterpart.
**PrimeNG's default allows no fraction** (`mode="decimal"` with no digits set): write
`[fractionDigits]="0"`.
