# `gog-carousel`, `gog-image-viewer` and `gog-video-player`

Target: 21.21.0. Asked for by the owner on 2026-12-18 (`docs/backlog.md`, Features 9); done.

## Decisions

1. **Three components, not one.** A carousel is also used for cards, a viewer is also opened from a grid of
   thumbnails or a single photo, and a video needs neither. The first two share `GogImage` and
   `[(activeIndex)]`, so joining them is one line in the app. Each has its own entry point and the root
   re-exports it, as for every component since `docs/component-entry-points.md`.
2. **The carousel is a native scroller with `scroll-snap`.** The swipe, the trackpad, momentum and RTL come
   from the browser, and the server renders the finished layout. It does not use `gog-scroll`: it has no
   scrollbar to draw, and snapping is the component. `activeIndex` follows `scrollend`, so passing over
   slides on the way to one does not report them.
3. **`itemsPerView` is an input** although it only reaches CSS, because the number of positions, and so the
   dots and the ends, depend on it.
4. **`loop` is an endless row, off by default**; the owner asked for both on 2026-12-18. A few copies stand past
   each end, and when the row rests on one, or before a move, it is shifted by its whole length, which nobody
   can see. The copies are `inert` unless one is in view in place of its original, and are drawn only in the
   browser, so that the server's page starts with the first slide.
5. **Autoplay is off by default**, `autoplayInterval` in milliseconds; the owner asked for the option on
   2026-12-18. It comes with a button that stops it, which WCAG 2.2.2 requires and no input hides. It waits under
   the pointer, under the keyboard's focus, in another tab, out of sight and behind a modal: a viewer opened from
   the carousel shares its `activeIndex`, and would change its photo.
6. **The viewer is a native modal `<dialog>`**, not a `DialogService` window. Its top layer covers everything
   from wherever the tag stands, including inside a `gog-dialog` or a `contain`ed box; the rest of the page is
   inert, the focus returns by itself, and it needs no outlet. The page behind does not scroll because the
   stage takes the wheel and the touches, so `body` is not touched.
7. **The viewer is dark in every theme**; its colours are literals in `theme.css`.
8. **The player's bar lies over the picture**, as on YouTube; the owner asked for it on 2026-12-18, in place of a
   bar under the picture. It goes away after 3 seconds of a still pointer while the video plays, and stays while
   it is paused. The captions are lifted over it by each cue's `line`. A finger cannot hover, so its first tap
   brings the bar back instead of pausing. Shortcuts go by the key's place where the layout has no Latin letters.
9. **One settings menu inside the player** for quality, captions and speed, and a button beside it that turns the
   captions on and off; the owner asked for YouTube's shape on 2026-12-18. It is not a `gog-menu`, whose panel is
   appended to `<body>`: nothing there is shown while another element is on the full screen.
10. **`<source>` and `<track>` are projected**, so several formats and captions need no types of our own, and
    `media` is the `<video>` itself for what has no input: resuming at a second, picture-in-picture.
11. **Ten glyphs moved to the eager icon set** (`check:icon-core`), because components draw them now: 39 of 142. That is the cost of these components for an app that does not use them.
12. **Quality is a list of files**, `qualities`. The player changes `src` and goes on from the same second; there is no "auto", which needs a streaming library. One can still fill the list: an entry without a `src` only reports the choice.
13. **The buttons over a photo come and go**: in the carousel with the pointer, in the viewer with a still mouse. They stay for a finger, which cannot hover, and for the keyboard. The viewer's arrows are placed by the window, and the caption's row is kept for every image, so nothing moves under the pointer.

Left out: dragging the carousel with a mouse, rotation and download in the viewer, streaming
formats and picture-in-picture in the player. None has a case yet.

## Checked

Specs, and in Chrome 149 on the prerendered showcase: moving by the arrows, dots, keys and a scroll, in RTL
and across a resize; the viewer's wheel, drag, double click, swipe, focus return and a broken image; the
player's keys, selects, captions, seek and the real full screen. `npm run check:install`
passed on 2026-12-18. **Not checked**: a real phone, Safari and
Firefox, and a screen reader.

## In the schematic

`migrate-primeng` converts `p-carousel`, with its `#item` template. `numScroll` past 1, `responsiveOptions` and a
vertical one become a `TODO`. `p-galleria` and `p-image` are done by hand: their preview needs a state in the class.
