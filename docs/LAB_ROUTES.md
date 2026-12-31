# OLA Labs routes

The public name is **OLA Labs**. Its canonical URL is **https://ola-hq.com/lab/** (singular `lab`). Current public navigation uses this family.

| Document | Canonical URL | Existing URL behavior |
| --- | --- | --- |
| Labs hub | `/lab/` | `/studio/` and `/studio/index.html` redirect to Lab |
| Between Worlds study | `/lab/001/` | `/studio/001/` and its index redirect to the Lab study |
| Wave Relay | `/lab/wave-relay/` | `/studio/wave-relay/` redirects to the canonical game |
| Arcade | `/lab/arcade/` | `/studio/arcade/` and its index remain functional app documents |

Hub and study redirects preserve the query string and fragment through `location.replace`. A static refresh and visible link provide the fixed destination without JavaScript; dynamic query/fragment forwarding without JavaScript is not claimed. Ordinary directory handling supplies the trailing slash. The Arcade compatibility entry is not redirected, preserving existing bookmarks, open tabs and installed shortcuts.

## Build and future changes

The source directory remains `studio/` to preserve published assets and historical references. `scripts/lab-routes.json` is the closed public-file/document contract. `scripts/lab-document-projection.mjs` creates actual Lab documents/assets from that source after private/test/documentation pruning, creates the legacy redirects, and rewrites known document navigation attributes throughout the published HTML. It refuses unknown/missing public files, symlinks and a preexisting Lab output directory. Add new public Lab files deliberately to this contract and its tests.

Only known hub, study and Arcade document URLs are canonicalized. External destinations, private tools, API/backup paths, downloads, asset source URLs, scripts and historical immutable files are retained. The unrelated plural `/labs/lore-preview/` namespace is unchanged. The HQ launcher registry uses `lab/`; existing `?path=studio/` hub launch links resolve to Lab. Legacy child routes stay usable.

Exactly `lab/arcade/index.html` and `studio/arcade/index.html` are excluded from shared cursor, HQ return, analytics and frontend HTML transformations. Similar names and nested documents do not inherit this exemption. All 59 reviewed Arcade runtime files remain byte-identical on both routes after compilation, and both closures are protected in the release manifest. Never publish QA seeds, private records, test scripts or review documents with them.

## Data and offline compatibility

Both app entries run on the same HTTPS origin. They use the existing IndexedDB database `ola-arcade`, version 1, store `log`, key `main`, with unchanged version-3 data and backup validation. There is no copy, clear, rekey or schema migration. The existing atomic disk-signature check rejects stale-tab writes across both routes. Changing scheme, hostname or port would change the storage origin and is not a data migration.

Controller and worker gates allow only the exact `/lab/arcade/` and `/studio/arcade/` production paths, with the retained loopback QA exception. Registration, manifest start URL and manifest scope remain relative `./`. There is no root-, Lab- or Studio-wide worker. The Lab cache family `ola-arcade-lab-shell-` is disjoint from the published legacy family `ola-arcade-shell-`; each worker cleans only its own family. Preserve all previously published immutable aliases and their exact hashes. Private/query/API/non-GET/foreign requests remain outside interception.

The unchanged relative manifest has no explicit ID. Existing installed shortcuts keep their functional legacy target; no automatic installed-identity upgrade or physical Safari/install acceptance is inferred. Native sharing remains a separate optional user action; its prior automated PermissionDenied is not retried by this migration.

## Verification and release

Focused source tests cover the closed projection, known-document URL boundaries, query/fragment preservation, exact two-entry privacy exceptions and immutable app-byte guards. Combined disposable-origin browser QA must check an old legacy installation, shared synthetic data/photo, current controllers and disjoint caches, stale-tab refusal, offline root/index entries and responsive canonical pages. Source/VM checks alone do not establish actual browser, installation or live acceptance.

Normal current-head CI, publication and protected served-file/FPL verification govern release. Saved migration receipts record the actual commit, review, browser outcomes and production run. Earlier failed contexts and historical release evidence remain historical, not acceptance of a later candidate.

## Wave Relay public game

Arcade Play links to the browser games shelf at the same-window native `../../lab/games/` URL. Selecting a shelf entry opens a preview; its explicit Open action enters the chosen inline game or follows the existing Classic/Flight destination. Wave Relay Classic is distinct from native Game Boy Color editions. Its canonical child is `/lab/wave-relay/`, outside both Arcade worker scopes. It is never in either Arcade static cache/allowlist and has no access to the journal database. Its visible `../games/` link returns to the games shelf. Browser Back and known-source returns restore the selected edition, focus and scroll through short-lived shelf navigation state. The shelf’s Round One tracker link returns to the journal, which uses a separate scoped session key to restore its view, opener and scroll. Direct arrivals use the visible navigation; no game save or journal record is stored in these navigation keys.

The exact single public HTML is source-bound in `lab-routes.json`; its inline artwork, script and style stay unchanged through compilation. Only that canonical game document is separately excluded from shared cursor/HQ/analytics/frontend injection. This does not broaden the two Arcade app classifiers; lookalikes receive ordinary transforms. `verifyPublicGames` fails if any compiled game byte changes. The legacy game alias is a fixed redirect.

The only game storage is the local best-score key `ola.wave.relay.v3`. A completed run offers user-chosen local SVG medal and JSON replay downloads. It has no account, uploads, journal data, email/win notification, physical-prize entitlement or fulfillment backend. Its digital keepsake message is not a merchandise promise. The game is online-only; Arcade offline acceptance does not imply offline game availability.

## OLA Arcade World

`/lab/games/` is the playable hub. `/lab/arcade/` remains the separate Round One journal and tracker. `/lab/wave-relay-pocket/` offers three OLA-authored browser adaptations with explicit edition queries: `original`, `ordered`, `link`. These are not handheld ROMs or replacements for Browser Classic or experimental Flight. They require an online connection; the journal cache does not include these games.

Home, Deeper Waves and App Worlds open the same hub. The globe discovers its peer card. App classifies the hub, Classic, Flight and Pocket pages as Arcade while the journal stays in Labs. Ordinary in-page Pocket return can carry a one-shot, 60-second same-tab hint tied to the original allowlisted edition, shelf scope and two-hour launch record; it contains no scores or journal records. Modified clicks and unavailable storage retain a usable canonical shelf link. History/referrer recovery remains available.
