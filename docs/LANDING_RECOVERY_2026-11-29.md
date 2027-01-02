# Sky timing and alternating visitors — latest revision

This section supersedes the previous minute timing below.

- The four constellations unlock at **0:26, 1:26, 2:26 and 3:26** of cumulative actual globe motion, including coasting. The log shows the exact times and a minutes:seconds countdown. Existing saved motion carries forward.
- **10:16** adds **The Home Current**, an independent sixteen-second homecoming: the four familiar symbols spiral into balance, luminous bridges meet at a golden wave of rings, and a small procession circles their shared light. It is replayable only after earning it. Reduced motion shows a finite still scene. It does not depend on reaching a billion miles.
- Successive finite couriers alternate between the existing teal/gold ship and a new silver/violet visitor, flying opposite directions. One arrives after twelve visible sky seconds, makes two laps in sixteen seconds, then leaves; another follows after 30–50 visible sky seconds. Only the current visitor can open the cabin. Catching consumes that pass. The larger resident remains scenery.
- The billion-mile supernova retains its stronger twelve-second ignition. Special events queue when another modal is open. Closing restores focus; actual rotation and saved history are preserved.
- **Pacing calculation:** the existing 1,000-mile starting rate, doubling every 2,260 orbits, reaches a billion at 19,735.078125 orbits. Simulated medium-to-strong repeated flicks take roughly **80–170 minutes** of active play. The observed saved journey (659 orbits over 230 active seconds) projects to about **115 minutes**. This depends on flick strength/cadence and prior progress, not a guaranteed duration. 10:16 will ordinarily arrive before the billion. The mileage curve is unchanged; the billion remains a long-term discovery.

Validation includes exact boundaries, idle exclusion, saved history, the independent 10:16 trigger, finite modal duration/focus/cleanup, alternating visitor direction and catch windows, responsive drawing geometry, and shared website/app references. Both exact special scenes are available on the isolated sky review page without changing progress.

---

# Landing sky revision — minute milestones and a catch-only courier

The earlier implementation notes below describe the first recovery release. This revision supersedes its fast achievements and permanently accessible vessel.

- Four constellations now unlock at 60, 120, 180 and 240 cumulative seconds of actual rotation/coasting. Waiting, hidden time and open-room time earn no motion credit. Existing saved radians and seconds remain the source of truth; prior time carries forward without a reset.
- The large resident vessel enters near the top center, then makes an occasional small excursion. It is decorative, non-interactive and omitted from the accessibility tree.
- A distinct gold-and-teal courier appears after 12 active seconds, completes two elliptical laps over 16 active seconds around the whole sky, and leaves. Another pass begins after 30–50 active seconds. Only a successful catch during the visible pass opens the existing cabin. The old log shortcut, parked access and hover/focus freeze are removed. Closing the cabin restores focus to the globe. Reduced motion preserves the same finite window with a still courier.
- The billion-mile goal, mileage curve and physical spin remain. The supernova is now a twelve-second sequence: four constellations collapse into an accretion core, a single ignition bloom releases layered shockwaves and stellar ejecta, a nebula and star tunnel expand, and the sky reforms. Reduced motion uses a still scene; Escape, Return, page hiding and the finite duration all cleanly exit. No audio was added.
- `hq-sky-events.js` shares the encounter timing, responsive paths and stellar renderer. The isolated review page `labs/lore-preview/sky-review.html` previews the exact finale without awarding miles, changing achievements or opening the cabin. The main site exposes the replay only after the billion-mile achievement.

Validation covers minute boundaries, saved history, finite catch windows and cooldowns, both motion preferences, full responsive orbital bounds, all stellar drawing geometry, cancellation/focus/cleanup, the actual sky runtime with two distinct vessel roles, and the existing globe/cabin/portal/release regressions. Browser acceptance and deployment are recorded in the recovery report after the release.

---

# Landing passage recovery — November 29, 2026

Clicking the landing ship now opens the existing cabin and its chair, bar and window secrets. Each room carries an object into Polaroid, Wave26 or Simulation. Closing a world returns to the vessel; Back returns to the cabin; Escape unwinds the current room and then returns to the sky. Parent/frame messages validate both origin and frame identity.

The production entry is `labs/lore-preview/passage.html`. It reuses the study artwork, region geometry and panorama behavior without loading another globe, sky, progress ledger or preview controls. Both the website and app load the same lazy wrapper. Room art loads only when the vessel is opened. The independent lore walkthrough remains available at `labs/lore-preview/`.

The first vessel appears after four active seconds. Passes last ten active seconds; hover, pointer contact or keyboard focus holds it. Hidden pages, offscreen stages and open passages pause the clock. At fifteen orbits the vessel can park between passes. Reduced motion offers a still vessel immediately. The passage log also provides an explicit revisit button.

Distance starts at 1,000 miles per completed orbit and doubles every 2,260 orbits. This retains the interval already prepared in the recovered checkout. The supernova target is one billion, crossed between orbit 19,735 and 19,736. Physical grip, drag sensitivity, coast decay and the bounded 1×–2× release boost remain intact. Existing saved radians/seconds and pilot ownership remain intact. Miles are derived again using the calmer curve; old community snapshots retain their previously published numbers until their owners explicitly publish again. No leaderboard rows are changed by this release.

The prepared twilight Collectibles storefront replaces the entrance image in website, app and portal peek. The older image remains available for history. Existing world routing, cinema work, galleries, football data and Festival Guide are outside this change.

Validation includes pure motion/mileage tests, actual globe-runtime fixtures, three-room interaction fixtures, panorama drag and click suppression, focus restoration, world return, Escape, spoofed frame messages, and the existing landing/portal/collection regression checks. Release hashes now include the shared landing runtime and production passage assets. CI verifies the final combination with the current main branch before merge.

Local HTTP hosting and local-file browser previews were blocked in the execution environment. These checks therefore do not establish physical iPhone/PWA acceptance. The release must be checked at the live homepage, app and direct passage URL after deployment; record any remaining device-specific issues separately.

This release does not modify database access or notification services. The earlier archive access remediation remains completed according to the supplied handoff. Its separate CommandCenter warning correction was not verified as part of this public landing release.
