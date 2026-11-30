# Landing passage recovery — November 29, 2026

Clicking the landing ship now opens the existing cabin and its chair, bar and window secrets. Each room carries an object into Polaroid, Wave26 or Simulation. Closing a world returns to the vessel; Back returns to the cabin; Escape unwinds the current room and then returns to the sky. Parent/frame messages validate both origin and frame identity.

The production entry is `labs/lore-preview/passage.html`. It reuses the study artwork, region geometry and panorama behavior without loading another globe, sky, progress ledger or preview controls. Both the website and app load the same lazy wrapper. Room art loads only when the vessel is opened. The independent lore walkthrough remains available at `labs/lore-preview/`.

The first vessel appears after four active seconds. Passes last ten active seconds; hover, pointer contact or keyboard focus holds it. Hidden pages, offscreen stages and open passages pause the clock. At fifteen orbits the vessel can park between passes. Reduced motion offers a still vessel immediately. The passage log also provides an explicit revisit button.

Distance starts at 1,000 miles per completed orbit and doubles every 2,260 orbits. This retains the interval already prepared in the recovered checkout. The supernova target is one billion, crossed between orbit 19,735 and 19,736. Physical grip, drag sensitivity, coast decay and the bounded 1×–2× release boost remain intact. Existing saved radians/seconds and pilot ownership remain intact. Miles are derived again using the calmer curve; old community snapshots retain their previously published numbers until their owners explicitly publish again. No leaderboard rows are changed by this release.

The prepared twilight Collectibles storefront replaces the entrance image in website, app and portal peek. The older image remains available for history. Existing world routing, cinema work, galleries, football data and Festival Guide are outside this change.

Validation includes pure motion/mileage tests, actual globe-runtime fixtures, three-room interaction fixtures, panorama drag and click suppression, focus restoration, world return, Escape, spoofed frame messages, and the existing landing/portal/collection regression checks. Release hashes now include the shared landing runtime and production passage assets. CI verifies the final combination with the current main branch before merge.

Local HTTP hosting and local-file browser previews were blocked in the execution environment. These checks therefore do not establish physical iPhone/PWA acceptance. The release must be checked at the live homepage, app and direct passage URL after deployment; record any remaining device-specific issues separately.

This release does not modify database access or notification services. The earlier archive access remediation remains completed according to the supplied handoff. Its separate CommandCenter warning correction was not verified as part of this public landing release.
