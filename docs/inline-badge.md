# `gog-badge`

Target: 21.21.0, phase 4 of `docs/primeng-migration.md`. Approved by the owner on 2026-12-16; done.

```html
Orders <gog-badge [value]="12" />
<gog-badge value="NEW" variant="success" />
<gog-badge dot variant="warning" ariaLabel="Unsaved changes" />
```

## Decisions

1. **A component beside the `gogBadge` directive**, in the same `@guildofgleks/ui/badge`. The directive
   pins a badge to something; this one stands in the text.
2. **A zero is shown**, where the directive hides it. `null`, `undefined` and `''` take no room.
3. **`neutral`** is the muted text colour as a fill under the surface colour, a pair every theme
   already keeps at 4.5:1. `badgeVariant` takes it too: the two share their variant classes.
4. **`md` is 24px, not the directive's 20px.** It fits a 16px line of text; `sm` is the directive's
   size. A dot has one size.
5. **`gog-tag` stays the way to say a status in words.**

## For the schematic

`<p-badge [value] [severity]>` → `<gog-badge [value] [variant]>`. `success`, `info` and `danger` keep
their names; `warn` → `warning`; `secondary` and `contrast` → `neutral`. No severity is PrimeNG's
primary: `neutral` is the closest, and must be written out, as the default here is `danger`.
`badgeSize` `small` / `large` / `xlarge` → `sm` / `lg` / `slg`. A `<p-badge>` with no value is a `dot`.
`<p-overlaybadge>` and `pBadge` are the directive.
