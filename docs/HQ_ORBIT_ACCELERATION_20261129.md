# OLA HQ · Your current · 2026-11-29

Jon asked for both increased mileage per rotation and stronger physical spin, while preserving control. This release changes the shared website and app entrance, plus the existing opt-in pilot board. The separate labs/lore-preview checkpoint is not integrated by this release.

## Progression

Actual quaternion travel remains the source of truth. One orbit is 2π radians travelled, in any direction; direct manipulation and its coast count. Idle/hidden/offscreen time, pose reset and opening a page do not earn distance. Existing saved radians and active seconds remain intact under ola-hq-orbit-v1; earlier rotations are valued using the same new progression. Historical public leaderboard snapshots are unchanged until the pilot explicitly publishes again.

Start at 1,000 fictional space miles per orbit. The rate doubles every 26 completed orbits, with a maximum rate multiplier of 2^26. Completed tiers are summed; the current tier includes fractional travel. A trillion miles is crossed between orbit 653 and 654 (formerly one billion orbits). Distances saturate at 10^15, matching the existing server limit. Actual orbit counts are never multiplied. Existing time-based discoveries keep their active-motion thresholds.

Flick gain rises by 1/104 per completed orbit, from 1× to 2× by orbit 104. Gain is sampled on release, never imposed on a held globe. Final angular speed is capped at 36 radians/second, preserving direction. The existing 1.45-second exponential decay, direct drag sensitivity, one-finger mobile gesture handling, desktop input, press/hold stop, Escape, reset and hidden/offscreen stops remain. This cap keeps each 80ms physics step below π radians so the shortest-path quaternion counter cannot alias a fast rotation. Missing or broken optional boost observers fall back to normal release.

## Integration and privacy

hq-orbit-progress.js is the single scoring source used by the log, rewards and explicit Publish action. Website, app and standalone board load the same versioned helper before their consumers. Board consent, ownership and access controls are unchanged; no database or Edge Function changes. Supernova still returns to the page without deleting the pilot's progress. Previously earned moments initialize quietly on reload; they do not all replay after recalculation.

## Verification

75 focused globe, cosmos and board tests pass, including native touch runtime integration with/without reduced motion; faster coasting; contact stop; bounded diagonal velocity; equal distance across frame cadences; tier boundaries; persisted journeys; trillion threshold and idle exclusion. The existing HQ release guard passes. The existing publisher performs broader checks and live byte/revision verification before publication is considered complete. Local managed browser QA was unavailable in this environment; subsequent public UI checks are reported in the release receipt. Physical iPhone Safari acceptance remains Jon's device check, not a claim made from emulation.
