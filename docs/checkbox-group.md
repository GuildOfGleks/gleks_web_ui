# `gog-checkbox` group mode

**Target: the minor `docs/primeng-migration.md` is building, phase 3's first item.** The surveyed
PrimeNG app writes `<p-checkbox [value]="x" formControlName="tags">` in 38 files, 156 bindings:
several checkboxes, anywhere in a template, sharing one array-valued control. `gog-checkbox` is
binary only — one boolean per control — so each of those is a hand-written `(checkedChange)` that
adds or removes an item.

## Decisions

1. **One new input, `value`.** Set, the checkbox is a member of a group: its form value is an
   array, and checking or unchecking it adds or removes its own `value`. Unset — the default — it
   is the boolean checkbox it has always been. No `binary` input: the presence of `value` is the
   switch, as it is in PrimeNG, and a second input saying the same thing would be one more way to
   disagree with itself.
2. **No `gog-checkbox-group` component, for now.** A container with `[options]`, like
   `gog-radio-group`, would suit a vertical list of choices, but the migration's checkboxes sit in
   table cells, cards and form rows of the consumer's own layout — the per-checkbox `[value]` is
   what those templates need. A group component can come later on top of this, with no change to
   it.
3. **Each change is computed from the control's live value, never from a cached copy.** Reactive
   Forms calls `writeValue` on every accessor of a control when the _model_ changes, but when one
   accessor reports a change it sets the value with `emitModelToViewChange: false` — the siblings
   are not told. A checkbox that kept its own copy of the array would, on the next press, write
   back a list missing whatever its sibling just added. Reading `NgControl.value` at the moment of
   the press is the fix, and the only one that needs no registry between siblings.
4. **Membership uses `isSameOptionValue`**, as `gog-select` and `gog-radio-group` do: primitives
   compare as strings (`'1'` matches `1`), objects by identity.
5. **The array is never mutated.** A press emits a new array: the old one minus the value, or the
   old one with the value appended. Order is the order of pressing, which is also PrimeNG's.
6. **A control holding something other than an array or `null` renders unchecked and warns once
   in dev mode** — a group checkbox bound to a boolean control is a wiring mistake that otherwise
   fails silently.
7. **`checked` stays meaningful.** In group mode it mirrors membership, so `(checkedChange)` still
   fires per checkbox and `[(checked)]` remains the path for an app without forms.

## Status

| Step                                                          | State |
| ------------------------------------------------------------- | ----- |
| `value` input and the group branch of the value accessor      | done  |
| Specs: siblings on one control, live value, equality, warning | done  |
| Showcase example                                              | done  |
| `AGENTS.md`, README, CHANGELOG, `lab-after-publish.md`        | done  |
