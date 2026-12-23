# Lessons

What closed work taught, kept because it will recur. Collected on 2026-12-23 from the backlog's closed entries and from
`docs/next-session.md`; the entries themselves are in git (`git show 5b5eb50c:docs/backlog.md`).

## Checks

- **A list whose entries match nothing looks the same, from outside, as a library with no defects.** Three checks here passed for weeks
  while reading nothing. Make a check fail when it matched nothing, and give its patterns cases with known answers.
- **A check whose findings are half wrong is worse than none**, because the findings are what gets acted on. Do not believe the first run.
- **Verify the effect and not the declaration.** Thirty-five line-height tokens passed their check and no stylesheet read them.
- **Read the declaration that paints, not the token you believe it resolves to.** A preset can point the component's token elsewhere.
- **A check that resolves at one density is true at one density.** Resolve at 1 and at 0.85.
- **When two checks disagree, the newer one is usually wrong.**
- **An exception that says why is documentation; a threshold loosened until it passes is a check that stopped checking.**
- **Findings must not depend on the order of the visit.** The showcase keeps its theme and density; give each route its own browser context.
- **Measure before gating.** "A colour ramp is monotonic in lightness" fails eight good palettes of eleven.

## CSS

- **A relative unit belongs to the element that carries the property.** `em` and `ch` on a parent and on a child are different lengths;
  this has cost four defects. Put a mark's font size and its box on one element.
- **A custom property inherits, so half a set of theme knobs borrows the rest** from whatever theme is outside. All or none.
- **A token's comment is not proof of its use.** One said nothing read it for layout; a layout decision did.
- **A spacer in a list with a `gap` takes the gap on both sides of itself.**

## Finding what reads a thing

- **A component that inherits its config reads it in a base class**, and one that renders another component passes it on. A grep for readers finds
  neither. Trace the shared classes.
- **Count class tokens, not strings**: `class="card"` misses `class="card wide"`.
- **A justification for not doing something deserves the same scrutiny as the thing.** Two such notes here were wrong.
- **Fix one of a family, then look at the rest of the family.** The progress bar's fill got its edge two releases before its buffer.

## Measuring in a browser

- **A hidden Chrome tab pauses `requestAnimationFrame` and CSS animations.** A scripted check there reads the initial value and reports it as
  measured. Keep the tab in front, or drive Chrome through Playwright, as `check:glyph-box` does.
- **`getComputedStyle` returns `color-mix()` as `color(srgb 0.98 …)`**, with channels from 0 to 1. Resolve a colour through a canvas.
- **Measure a colour on both the page's background and the surface's.**
- **After `history.pushState`, elements of the last route are still there for a moment.** Confirm a finding with a real page load.
- **Orca hears nothing of Chrome started before it.** Start Chrome after Orca, with `--force-renderer-accessibility` and
  `toolkit-accessibility` on.

## Angular

- **Inside an effect, a method call subscribes to everything the method reads.** `gog-table`'s reset effect cleared its own measurement.
- **`TestBed` runs `afterNextRender` inside `detectChanges()`**, so a test cannot see the frame before it.

## Habits

- **`prettier --write docs/*.md` reformats unrelated plans.** Name the files.
- **`check:install` compares exports, not selectors.** A renamed tag is invisible to it.
- **The specimen page needs every component and directive at least twice**, or the showcase tests fail.
- **Read the changelog, not only the checklist, when the lab catches up.**
