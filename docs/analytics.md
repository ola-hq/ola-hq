# OLA visitor and click analytics

The public build injects the shared `analytics.js` into every HTML entrypoint, excluding redirects, the report and the privacy page. Reports: `/ola-hq/analytics/`, using the existing Jon/Bri La Plática host password. Raw events and the reporting RPC have no anon/authenticated access; report requests authenticate against active host token hashes. Codex can query the same table and `ola_analytics_report` through the connected Supabase project.

Apply `scripts/supabase/migrations/ola_analytics.sql`, then deploy `scripts/supabase/ola-analytics/index.ts` as `ola-analytics` with JWT verification enabled. Browser requests use the existing public anon JWT. Server credentials stay in Edge environment variables.

Counts begin when this release is live. Visitor = anonymous browser ID; visit = 30-minute inactivity session. App visitors use the Festival Guide / OLA HQ app routes. Installed app visits use standalone display mode. `appinstalled` is observed only where the browser supports it, so it is not an exact installation total. Reports use server-validated event timestamps; daily buckets use America/Mexico_City. The source page and link targets omit query strings. Button labels use static IDs/data attributes, never form values or user text. Stored referrers contain hostnames only. IP addresses become daily server-keyed digests for rate limiting, not raw stored addresses. Known bot user agents are ignored.

Browser choices: `olaAnalyticsDisabled=true` opts out. Do Not Track and Global Privacy Control also disable collection. The report and privacy pages are never tracked. Analytics failure never blocks navigation. Offline event queues are bounded to 100 records and seven days and replay with idempotent event UUIDs. Test events use `is_test=true` and are excluded from every report. No wedding-week data is backfilled.

Validation: `node --test scripts/analytics.test.mjs`; run the repository release checks before publishing. Verify a live page view/click in the database and the private report, confirm unauthenticated report and direct public table access are rejected, then delete verification events.

### GDB University and Where’s AYYBO? (2026-12-17)

The canonical AYYBO Site uses the same private collector, mapped to
`/ola-hq/gdb-tracker/`. Only that exact origin is allowed, it cannot submit another
world’s paths, and reporting remains restricted to the existing host origins and
a valid host token. JWT verification and database RLS remain unchanged.

`assets/shared/gdb-engagement.js` loads only on University and the tracker. It
reports static catalog IDs, foreground section dwell, actual interest-cart changes,
optional-size selection presence and known Jotform signup-link intent. No field
values, email addresses, typed searches or captions are collected. Native media
and API-enabled YouTube embeds report play starts, visible advancing playback
seconds, pause, watched-time quartiles and completion. Hidden, buffered and seeking
time is excluded; playback rate cannot inflate elapsed watch time. YouTube uses
the official IFrame API on already opened embeds. Instagram and external music
embeds only support the existing open/link measurements. An external form open is
neither a confirmed submission nor proven abandonment.

Page active time, section dwell and media time overlap. `extended.active_seconds`
now includes only `active_seconds`, preventing double counting. The `gdb` scope
includes University, tracker and legacy GDB entry pages. Its summary is explicitly
based on the newest 10,000 detail rows, including when an audience filter is used.
For uncapped period aggregates, use the private **GDB · University + AYYBO tracker**
Supabase notebook. It groups owner/internal/unclassified traffic separately and
excludes test events. Per-origin identifiers are separate; combined browser
estimates are not deduplicated people and historical missing watch time cannot be
reconstructed. Existing DNT, GPC and local opt-out choices apply to both collectors.

Validation: portable collector/report/domain/classroom/store regressions plus
`node --test scripts/gdb-engagement.test.mjs`; actual DOM source execution also
checked cart persistence/removal, known concept details, seek/hidden behavior and
the official-player adapter. Live coverage must be confirmed after each frontend
publication; source tests alone do not prove a served release.
