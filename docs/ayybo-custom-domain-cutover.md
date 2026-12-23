# Where’s AYYBO custom-domain cutover

Preferred approved address: `https://wheresayybo.ola-hq.com/`.
Legacy hyphen alias: `https://wheres-ayybo.ola-hq.com/`.
Both are already attached to the same existing public Sites project
`appgprj_6b1f0c547ac88191b1aa2df8e955a73b`; do not create another Site.

As checked 2026-12-17, both native bindings are pending, certificate status is
`pending_validation`, and neither hostname resolves in public DNS. S24’s retained
Cloudflare Add record attempt reached **No access** and was handed to the user.
This packet does not retry that session, write DNS or claim an active migration.

The readiness change permits only these two exact bound custom origins plus the
existing platform origin in client and collector. All use the same canonical
`/ola-hq/gdb-tracker/` namespace. Tracker origins cannot query reports or submit
other worlds’ paths; JWT, RLS, DNT/GPC and opt-out remain unchanged. Browser storage
is per-origin: this does not migrate saved state or identify one person across
origins. The native Site must receive the matching analytics.js on its current
source before activation; the shared parent copy alone does not change it.

Finish in order:

1. Deploy the matching native client and existing collector-origin readiness update
   while keeping public entrances on the working platform URL.
2. DNS administrator adds the preferred hostname’s CNAME and both verification
   TXT records returned by the existing Sites binding; use DNS-only for CNAME.
3. Refresh native custom-domain status until provider and SSL are active; verify
   a test event on the custom hostname without broadening report access.
4. Confirm homepage, rooms, assets and query/hash links retain the custom host.
5. Change the existing `wheres-ayybo/` parent launcher/canonical links and approved
   short alias to the preferred hostname through the normal shared release lane.
   S24/W1 own the wider flagship alias map; do not duplicate that routing unit.
6. Check every public University/Labs entrance and preserve existing addresses.

Until DNS and HTTPS are verified, the existing platform launcher stays working.
Do not hardcode a pending hostname into public entrances or claim a redirect to
ChatGPT fulfills the branded-domain request. DNS record values are retained in
the task’s handoff artifact, not this public source document.
