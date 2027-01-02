# Native cursor restoration · December 1, 2026

## Current owner decision

Jonathan's latest direct Cinema message (01a2340f-2923-7f40-9012-db0726dcd288) says: “For now, let's just remove the wheel.” A possible wave-only cursor is an idea for later, not the selected replacement. S2 assigned this immediate native-restoration step to the existing sole shared-cursor lane.

## Scope

Remove only the `html` image-cursor declaration from `assets/shared/world-cursor.css`. Ordinary page areas return to the browser's native cursor. Keep the existing zero-specificity native keyword hints for interactive controls and typing/media/disabled fields, and preserve each world's authored grab, grabbing, zoom, wait, resize and drag behavior. There is no universal override, forced `!important`, replacement image, overlay, trail, listener or new cursor system.

The shared stylesheet still arrives through the existing versioned public build, including nested worlds and the app's own document/child frames. Retaining that path also makes a normal refreshed page receive the native-only rules. Existing open/cached pages may need their normal refresh; no service-worker or browser-cache purge is introduced. Touch, forced-colors and reduced-motion behavior are not changed.

Both earlier cursor artwork assets, original brand files, private native-size comparison and release receipts are preserved. No artwork is deleted. The previous simplified-wave and real-emblem art choices are intentionally retired from active cursor styling. The untracked local ` 2` copies remain outside the tracked-source export and are not touched.

## Integration and verification

Prepare from fresh main with Cinema101 preserved. Cinema's active room/gesture/marquee/wiggle work remains in its owner lane. Confirm release order before merging and use only the existing guarded publisher with an expected-head check; no competing deployment, project or Cinema source changes.

Acceptance records in the existing audit workspace (`work/shared-wave-cursor/native-restoration/`) distinguish a prepared branch from an actual published/read-back source. Check native background/typing/hand/media/disabled values, the HQ globe's grab cursor, an actual Cinema review, Wave26 and the loaded app child at desktop and phone sizes. Confirm the deployed stylesheet contains no image-cursor rule and that the relevant public files match the exact released source.

Physical hardware, OS cursor rendering, native drag/resize gestures, screen readers and other browser engines remain explicit acceptance limits. The retained intermittent URL-less MutationObserver frame-load error and existing publisher media-size warning are not claimed fixed by this CSS-only removal. No zero-console-errors or whole-site hardware certification is implied.

Rollback only through a scoped reviewed change and the normal publisher; do not reset main or overwrite newer Cinema work. Reinstalling an image cursor requires a new owner decision.
