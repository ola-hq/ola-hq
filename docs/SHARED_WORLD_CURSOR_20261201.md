# Shared OLA world cursor · December 1, 2026

Artwork direction superseded by [the real-art replacement decision](SHARED_REAL_ART_CURSOR_20261201.md). The behavior contract and this original release history are retained; the simplified cream/gold SVG is retired from the active stylesheet.

Approved scoped direction, relayed by the coordinating chat: a small cream/gold wave on ordinary desktop backgrounds across La Ola worlds; precise hotspot; native interactive, text, media, drag, resize and disabled cues; no trail and no touch replacement. This replaces no world artwork, player, catalog, permission, private portal or Cinema component.

## Inventory and implementation

The current source contains 396 tracked HTML documents. Main/app worlds include HQ, La Ola de Amor and its festival guide, Wave26, Our Polaroid Project, Cinema Club, FPL/Arsenal, Collectibles, Simulation, GDB, and smaller root waves reached through Deeper Waves. Nested film reviews and photo/event galleries are included. The app loads these same public documents in its iframe: both its shell and those documents must receive the shared style. External destinations are outside this site's control.

The pre-change cursor inventory found authored `pointer`, `default`, `grab`, `grabbing`, `wait`, `not-allowed` and `zoom-in` rules; no existing image cursor or cursor-following system. The globe and cabin use grab/grabbing, Cinema recaps have drag handles, galleries use zoom, and players/forms have native controls. Preserve those declarations.

`assets/shared/world-cursor.css` supplies one 28×28 SVG with hotspot 3,3, through inherited `html` cursor only. It is active only when the primary pointer is fine and can hover, with forced colors off. The fallback is the browser's `auto` cursor. Zero-specificity control exceptions preserve native hands, text carets and browser-selected control cues; existing author rules keep priority. No universal selector, `!important`, JavaScript, custom element, listener, animation, trail or hit-target overlay is introduced. Reduced motion has no animation to disable; forced-colors and touch input use native cursors.

`scripts/shared-world-style.mjs` adds a versioned relative stylesheet link during the existing tracked public projection. This covers nested routes without manually maintaining hundreds of copies. It is idempotent and skips refresh redirects, fragments without a head, analytics admin and password-protected private-tools admin. Source page content is untouched. Cursor CSS/SVG join the release's protected hashes. The existing sole publisher remains unchanged.

The festival guide's existing offline service worker can continue to serve a previously cached HTML shell until its normal update; it is deliberately not reset just for decoration. A missing/uncached cursor asset falls back to the native cursor and never blocks guide functionality. No claim of an offline cache migration is made.

## Review and rollback

Projection tests cover root, app, nested review and deep event paths, exactly one link, preserved content, and exclusions. Browser acceptance receipts and route/viewport evidence are retained privately in the existing audit workspace under `work/shared-wave-cursor/` and `outputs/`.

Local acceptance: all 377 injected public HTML links resolve to the one shared CSS asset; 17 published redirects/admin pages are intentionally excluded. The existing release guard, 397 world/projection tests and 97 publishing/data/analytics tests passed, along with the Letterboxd parser and workflow ownership checks. No publisher or workflow configuration changed.

Browser review used a separate hidden in-app browser tab, leaving the shared native Chrome session to its current owner. Desktop 1440×1000 checks covered the six main worlds, HQ, Deeper Waves, all eight smaller/app-listed destinations, an actual Cinema film review, LIB 2026 gallery, Festival Guide, hidden transit cabin and the app's Wave26 iframe. Phone-sized 390×844 checks covered HQ, the six main worlds and app; Wave26 additionally passed 320×740, 768×1024 and landscape 844×390 with no horizontal overflow. Search typing, album navigation and keyboard focus were exercised without starting music or adding audience engagement.

The private control fixture confirmed computed native cursors for links/buttons, text/search/number/textarea/editable fields, disabled controls, media, range/date/select controls and draggable items, plus retained authored grab/zoom/wait/not-allowed cursors. HQ globe and its canvas retained `grab`. The SVG loaded at 28×28; hotspot is 3,3. Artwork screenshots show the asset at actual size and enlarged; browser screenshots do not capture the operating system pointer itself.

Acceptance limits: viewport resizing does not emulate coarse touch input, forced colors or OS reduced-motion settings in this browser. Their exclusion/no-animation behavior was checked in the stylesheet; physical touch, operating-system cursor rendering, native resize/drag gestures, VoiceOver and other browser engines were not physically tested. Two URL-less MutationObserver errors were captured by the browser tool across the local session; this CSS-only change adds no observer or script, and no claim of a clean whole-site console audit is made. External HOME BASE/Arsenal Academy sites use separate sources and are not modified by this repository release.

Rollback this scoped change by reverting its reviewed merge through the normal publisher. Do not reset main or overwrite concurrent Cinema/portal changes. Both cursor assets are additive; current artwork, audio, engagement and data remain unchanged.

Technical references: [MDN cursor](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/cursor) and [primary hover media feature](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/hover).
