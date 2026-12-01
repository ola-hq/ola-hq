# Wave26 shared recording engagement

The owner's request adds likes, dislikes and actual playback counts, beginning with To AI or Not and sharing the same recording record across the existing music surfaces.

## Behavior

- All 118 catalog recordings have stable registry IDs. Album rows, library rows, show-audio cuts, the current boombox track and the active album mini-player use those exact IDs. The app embeds the same page and uses the same storage origin. Floating controls operate the same audio session; Open player exposes its reactions.
- Like and Dislike are mutually exclusive, changeable browser responses. Clicking the selected response again clears it. Reactions and totals persist in the existing Ola HQ Supabase project, separate from Cinema rows. The local browser identifier remembers the visitor; counters are not localStorage counters.
- A play requires 30 audible wall-clock seconds AND 30 seconds of distinct heard audio, or half a shorter recording. Measurement starts after the server acknowledges a listen attempt. Pauses, mute/zero volume, seek jumps, buffering, decode errors and long unobserved clock gaps earn no time. Looping two seconds repeatedly does not earn 30 distinct seconds.
- A server-clock threshold prevents immediate qualification. Repeated submission of one listen UUID is idempotent. The server admits at most one play per browser/recording in a rolling 30 minutes. A new browser/device or cleared storage represents a different anonymous browser; this is not a royalty-grade or verified-human metric. Network failure may undercount; playback itself remains usable.
- Automatic counts respect the existing analytics opt-out, Do Not Track and Global Privacy Control. Deliberate reactions can still be sent when the visitor chooses. No external playlist click, sound pad, personal local-file upload or visualizer view is credited to a catalog audio recording. Those videos may be different edits and are not silently equated with a WAV master.
- Summaries refresh on opening a music view (30-second cache), returning to the tab, reconnecting and another same-browser tab's reaction change. Every visible instance updates after a successful response. Unavailable totals stay unavailable, not zero; reaction failure leaves the last confirmed choice intact.

## Backend

`wave26-engagement` uses the existing public anonymous JWT and verifies JWTs. It accepts the canonical site origin, validates input, hashes browser identifiers and daily source/IP values with a server-side key, and uses the existing pinned Supabase client. Raw tables have RLS with no public/anon/authenticated table or RPC access. Only the Edge service role reads/writes these rows. Functions are SECURITY INVOKER with explicit empty search paths.

The provider-applied migration is `wave26_recording_engagement_20261130`; `scripts/supabase/wave26-engagement/schema.sql` retains its reviewed SQL. The schema and gateway do not change any Cinema, wedding, analytics or personal-finance data. Source and site publication continue through the existing sole publisher.

Counts start with this release; no historical clicks are backfilled as listens. Backend transactional verification rolls back its test data. Live browser verification receipts identify only the generated verification records for cleanup.

## Prepared-release verification

- Eight focused engagement tests pass, alongside all 18 existing Wave26 player checks and Cinema community regression checks. The release/navigation guard and workflow ownership checks pass.
- Hosted gateway: public summary 200, preflight 204, unapproved origin 403, absent JWT 401. Transactional backend checks cover like → dislike → clear, early listen rejection, one qualified play, retry idempotency, 30-minute suppression and another visitor seeing shared totals. Tests rolled back; raw reaction/listen tables remained empty.
- RLS and privilege queries confirm anonymous users cannot access raw tables or invoke the RPCs. The after-change security advisor adds only the three intentional RLS-with-no-policy informational notices: raw tables are service-role-only. No new warning/error advisory.
- Local Chrome: album AI renders 12 reaction bars; playback continues through its album deck; reaction tap targets are at least 44px high. No horizontal overflow at 390×844, 844×390 and 768×1024. No captured JavaScript errors. Local preview deliberately disables shared mutations and labels that state. Live persistence/playback verification follows publication.
