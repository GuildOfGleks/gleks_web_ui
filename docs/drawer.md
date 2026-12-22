# `gog-drawer`

Target: 21.21.0. The owner took it into this version on 2026-12-22, out of the three that were to wait for the
next minor. Status: **done 2026-12-22**, approved by the owner that day, with one addition: `gog-dialog`
gets the same footer, `gogDialogFooter`.

A panel that slides in from an edge of the window: a list's filters, a record beside its table, a phone's
navigation.

```html
<gog-drawer [(open)]="filtering" title="Filters">
  <app-filters [(value)]="filters" />
  <div gogDrawerFooter>
    <gog-button (gogClick)="apply()">Apply</gog-button>
  </div>
</gog-drawer>
```

## What it is made of

It is a dialog in another place. `<gog-drawer>` opens through `DialogService` and is drawn by the same
`<gog-dynamic-dialog />` outlet, as the declarative `gog-dialog` is, so stacking, the focus trap, Escape, the
scroll lock and the focus return stay one implementation. An app with dialogs needs nothing new in its root.

The outlet learns one thing, `DialogConfig.side`, and with it a drawer opens from code too:
`dialogs.open({ component: Order, title: 'Order 42', side: 'end' })`.

It gets its own entry point, `@guildofgleks/ui/drawer`, and its own tokens, `--gog-drawer-*`.

## API

| Input                                                                             | Type                                    | Default               |                                                                   |
| --------------------------------------------------------------------------------- | --------------------------------------- | --------------------- | ----------------------------------------------------------------- |
| `open`                                                                            | `boolean` (model)                       | `false`               |                                                                   |
| `side`                                                                            | `'start' \| 'end' \| 'top' \| 'bottom'` | `'end'`               | `start` and `end` follow the text direction                       |
| `title`, `ariaLabelledBy`                                                         | `string`                                |                       | one of them, for its name                                         |
| `width`                                                                           | `string`                                | `--gog-drawer-width`  | for `start` and `end`; `24rem`, and never the whole window's      |
| `height`                                                                          | `string`                                | `--gog-drawer-height` | for `top` and `bottom`; as tall as the content                    |
| `modal`                                                                           | `boolean`                               | `true`                | `false`: the page stays usable beside it, with no dim and no trap |
| `closable`, `closeOnEscape`, `closeOnBackdrop`, `closeAriaLabel`, `closeIconName` | as on `gog-dialog`                      |                       |                                                                   |

Slot: `gogDrawerFooter`, which stays in sight while the content scrolls.

## Decisions

1. **It lies over the page and does not push it.** A panel that takes its place beside the content is layout: a
   grid column, `gog-splitter`, or `gog-nav-menu` for navigation that collapses.
2. **`side`, not PrimeNG's `position`**, with `start` and `end`: `left` would be on the wrong side in RTL.
3. **It slides out as well as in.** A dialog vanishes at once, and a panel at an edge that does so looks like a
   fault. `animate.leave` does it; the page is unlocked and has its focus back before the motion ends, and under
   `prefers-reduced-motion` there is none. Dialogs stay as they are.
4. **On a narrow window a strip of the page stays in sight**, `--gog-drawer-gap`, to be pressed to close it.
   `width="100vw"` with the gap at `0px` fills the window.
5. **Not in the first version**: a swipe to close, dragging the edge to resize, closing by itself when the route
   changes (a link in it sets `open` to `false`).

## The migration

`migrate-primeng` says nothing about `p-drawer` and `p-sidebar` today, not even that it left them. It will convert
both: `visible` to `open`, `position` to `side` (PrimeNG's default is `left`, so a tag without one gets
`side="start"`), `header` to `title`, `dismissible` to `closeOnBackdrop`, `#footer` to `gogDrawerFooter`. `#headless`
and `fullScreen` are left with a note.

## Steps

| #   | What                                                                                                | Status |
| --- | --------------------------------------------------------------------------------------------------- | ------ |
| 1   | `side` in the outlet, with the motion and the tokens; tests that dialogs did not change             | done   |
| 2   | `gog-drawer` and `gogDrawerFooter` in their entry point, with tests                                 | done   |
| 3   | Showcase page, specimen; a look in Chrome: four sides, RTL, a phone's width, a dialog over a drawer | done   |
| 4   | `migrate-primeng`, `PRIMENG.md`                                                                     | done   |
| 5   | `AGENTS.md`, `README.md`, `CHANGELOG.md`, `TOKENS.md`, `lab-after-publish.md`                       | done   |
| 6   | `npm run check:install` again, with a page for `/drawer`                                            | done   |

## As it finished

- **The shared code is a base class, `GogDialogBase`**, which `gog-dialog` and `gog-drawer` extend. It is exported from
  `/dialog` for that reason only.
- **A footer inside an `@if` with other content is not put in its place**: Angular projects a block by its one root
  node. So `migrate-primeng` writes the footer in an `@if` of its own.
- **The panel's motion is as long as the backdrop's**, because `animate.leave` waits for the animation of the element
  it is on and not for its children's.
- **`npm run check:install` passed on 2026-12-22** with a page for `/drawer`: 14,979 bytes, loaded lazily.
