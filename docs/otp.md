# `gog-otp`

Target: 21.21.0, beside phase 4 of `docs/primeng-migration.md`. Asked for and approved by the owner on
2026-12-16; done.

```html
<gog-otp label="Code from the SMS" [(value)]="code" (gogComplete)="verify($event)" />
```

## Decisions

1. **Not a mode of `gog-numberfield`.** A code is a string: `012345` keeps its zero, and it has no
   bounds, step or currency.
2. **One input under drawn cells.** PrimeNG has an input to a cell, so a paste, Backspace and the phone's
   suggestion from an SMS each need code, and a screen reader meets six fields for one value.
3. **A press and the arrows take a whole cell**, and a key replaces it. With free cells left a key
   inserts, as in any text field.
4. **`gogComplete` is for what the reader did**, so a value set from code submits nothing.
5. **An incomplete code is `{ gogOtp: { actual, required } }`** on the form control; an empty one is
   `Validators.required`'s.
6. **The cells read `--gog-input-*`**, as they are text fields to look at. Three tokens are its own.
7. **`masked` makes the input a password**, so a screen reader does not read a PIN out. Give a PIN its own
   `autocomplete`.

## For the schematic

`<p-inputotp>` → `<gog-otp>`. `[length]` keeps its name, but **PrimeNG's default is 4**: write
`length="4"`. `integerOnly` is the default here, and its absence is `type="alphanumeric"`; `mask` →
`masked`. Its `pTemplate="input"` has no counterpart.
