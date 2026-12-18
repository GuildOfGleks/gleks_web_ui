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
4. **No autoplay.** Content that moves by itself needs a pause control (WCAG 2.2.2) and hides what the reader
   was about to press.
5. **The viewer is a native modal `<dialog>`**, not a `DialogService` window. Its top layer covers everything
   from wherever the tag stands, including inside a `gog-dialog` or a `contain`ed box; the rest of the page is
   inert, the focus returns by itself, and it needs no outlet. The page behind does not scroll because the
   stage takes the wheel and the touches, so `body` is not touched.
6. **The viewer is dark in every theme**; its colours are literals in `theme.css`.
7. **The player's bar stands under the picture.** Over it, it would hide the captions and need an auto-hide and
   a scrim. On the full screen there is nowhere else, so there it lies over the picture and goes away after 3
   seconds of a playing video.
8. **Captions and speed are native selects.** A panel of the library's own is appended to `<body>`, which
   nothing shows while another element is on the full screen.
9. **`<source>` and `<track>` are projected**, so several formats and captions need no types of our own, and
   `media` is the `<video>` itself for what has no input: resuming at a second, picture-in-picture.
10. **Eight glyphs moved to the eager icon set** (`check:icon-core`), because components draw them now: 37 of 141. That is the cost of these components for an app that does not use them.

Left out: autoplay of the carousel, dragging it with a mouse, rotation and download in the viewer, quality
levels, streaming formats and picture-in-picture in the player. None has a case yet.

## Checked

Specs, and in Chrome 149 on the prerendered showcase: moving by the arrows, dots, keys and a scroll, in RTL
and across a resize; the viewer's wheel, drag, double click, swipe, focus return and a broken image; the
player's keys, selects, captions, seek and the real full screen. `npm run check:install`
passed on 2026-12-18. **Not checked**: a real phone, Safari and
Firefox, and a screen reader.

## For the schematic

Not written. `<p-carousel [value] [numVisible] [circular]>` → `[items]`, `[itemsPerView]`, `loop`, with its
`#item` template as `gogCarouselItem`; `<p-galleria [value] [(visible)] fullScreen>` → `gog-image-viewer`;
`<p-image [preview]>` needs a state in the class, so a `TODO`.
