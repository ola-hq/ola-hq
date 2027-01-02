# GDB Monthly: three-page bulletin integration

Status: **SOURCE ASSETS COMPLETE / FRESH CI AND NORMAL PUBLICATION PENDING.**

W1 matched all three approved originals by full hash, size and dimensions, composed the reader with the latest six-page copy/share source, and retained the full33-second Dean film. The earlier missing-original handoff below is preserved as history; it is now resolved. Native hosted publication remains with its existing owner.

The prior hosted portal installed only page 01. University had its older media noticeboard and no GDB Monthly issue. This source adds the complete visual reader, with a University homepage entry and a dedicated `media.html#bulletin` section ahead of the artist feed. The exact same component/CSS/JS is prepared in the existing hosted Site; it is not a second Site.

## Required bounded original-asset handoff

Only page 01 is presently available in this Cloud checkout. The original art owner must add approved pages 02 and 03 to `gdb-university/assets/bulletin-202611/` under the names and full SHA256/byte bindings in `manifest.json`. Do not regenerate, crop, split page 01, substitute the old magazine/PDF, or publish broken image URLs.

Run `node scripts/verify-gdb-bulletin.mjs` before publication. It deliberately blocks the release while either original is missing. After intake, the hosted owner copies those same verified bytes into the existing Site's `dist/assets/`, then publishes through its normal native Site workflow.

## Reader behavior

Three full-aspect page previews open a keyboard-accessible native dialog. Horizontal scroll/snap supports touch and trackpad navigation; Previous/Next and arrow keys select pages. Full-size artwork remains accessible with ordinary links even without JavaScript. Escape/Close returns focus. Reduced-motion preference is respected. The original artwork is never cropped. The existing monthly Jotform signup remains separate from tour signals. Page views use the existing `ola:gdb` section-view event.

The shared campus viewer does not double-bind this reader (`data-no-room`). Artist feeds, campus films, Pop Quiz, records, gallery, store, shared script pins and existing forms are preserved. The University homepage insertion is additive before the campus directory, after the existing dispatch/video unit; retain W1's freshest film and copy work during integration.

## Verification so far

Hosted interaction/regression suite: **37 tests passed**, including the new reader selection, controls, keyboard navigation, tracking and focus-return test. This does not verify the two missing image files or claim browser visual QA. Original-asset verifier currently blocks as expected on pages 02/03. No incomplete publication was made.

## Parent publication ownership

W1 remains sole parent publisher. Rebase/integrate on fresh main after current film/share/copy units, review exact additive changes, then run normal CI/protected-asset publication. GDB2 owns existing native Site deployment. Coordination comments are on PR 428; no acknowledgement or completed handoff is implied by posting them.
