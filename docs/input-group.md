# `gog-input-group`

Target: 21.21.0, the last item of phase 3 in `docs/primeng-migration.md`. Approved by the owner on
2026-12-16; done.

```html
<gog-input-group ariaLabel="Phone">
  <gog-select [options]="codes" ariaLabel="Country code" [(value)]="code" />
  <gog-inputfield ariaLabel="Number" [(value)]="phone" />
  <gog-button>Check</gog-button>
</gog-input-group>
```

## Decisions

1. **Controls go in as they are.** `p-inputgroup` wants a `p-inputgroup-addon` around every button and
   word; here only text needs an element, because text has no box of its own.
2. **`size` through `GOG_CONFIG`.** The group provides the configuration again with its own
   `control.size`, so every control takes it the way it takes an app's, and none had to change.
3. **Global rules, in `styles/input-group.css`,** as for the card's slots: they reach into projected
   components. The corners go through each control's own radius token.
4. **Each field keeps its own error.** One line for the group would need an owner for it.
5. **`:has()` for what depends on a neighbour** — which field has a label above, an error, an open
   panel. The floor is Firefox 113 and `:has()` is 121, so those rules sit in an `@supports` with a
   `@legacy` marker; without them the row is joined all the same.

## For the schematic

`p-inputgroup` becomes `gog-input-group`. A `p-inputgroup-addon` (or `.p-inputgroup-addon`) around one
control is removed; around text or an icon it becomes `<span gogInputGroupText>`. A group of one field
and one text or icon is better as that field with `gogInputAddonStart`/`End`, and the report says so.
