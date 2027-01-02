# OLA HQ repository startup and handoff

This repository is the public visitor projection. Read [README.md](README.md) and [the release verification contract](docs/RELEASE_VERIFICATION.md) before changing it.

## Establish the actual source
- Record the repository remote, checked-out branch, full commit, current default-branch head, working-tree changes, and the exact paths in scope. A chat title or an old receipt does not identify the current source.
- Identify the existing owner and authoritative source for the affected surface. Parent editorial templates are maintained in the authorized private master; individual worlds and the app can have separate sources. Follow the existing project source map rather than assuming every public file is generated from the same template.
- Compare the current public file with its authorized editorial counterpart when applicable. Preserve later public-only changes. Never restore a whole page from an older template, reconstruct missing source from screenshots, or export private folders to synchronize repositories.
- A missing instruction file, unavailable source, or uncertain source mapping is a specific coverage gap to report, not permission to invent the missing content.

## Continue work without losing it
- Read the relevant project instructions, open PRs and current diffs before starting another implementation. Keep pending commits, approved assets, working files and prior evidence; reconcile overlapping paths with their current owner.
- Use an isolated task branch. Do not assume another chat, account, machine or checkout inherited uncommitted changes, attachments, credentials, tool connections, browser control or the saved model setting.
- Keep a handoff with the exact repository/ref, affected paths, authoritative source, completed and unfinished changes, pending commit/PR references, validation and release receipts, blockers, and the named owner accepting any transfer. Keep private evidence in its authorized home; do not put it in this public repository.
- Report prepared, committed, tested, merged, deployed and live-verified states separately. A sent message, successful preview or historical receipt is not current completion.

## Check capabilities and preserve boundaries
- Check the relevant read capability against the exact authorized repository/file or service. Verify write capability through the actual authorized branch/PR operation, never a dummy write. An account connection or metadata role does not prove source-edit, deployment, private-data or administration access.
- Keep credentials, account identifiers, private originals, browser records and local policy documents out of public commits and logs. Do not change settings, invitations, permissions or security rules as a side effect of continuity work.
- If an action is denied, retain its exact action and reason. Do not retry or route around that denial through another account, tool, operator, host or reconstructed source. Preserve specific privacy, access, browser and release holds.

## Integrate and release
- W1 is the sole shared-site source integrator/publisher. Other owners prepare isolated changes and hand them over; a generic auditor acknowledgment is not a routine execution gate.
- Follow the current PR checks and publisher in [.github/workflows/publish-site.yml](.github/workflows/publish-site.yml) and [scripts/build-public-site.mjs](scripts/build-public-site.mjs). Keep the existing reviewed destination/hash manifest and all protected paths; do not weaken checks to make a transfer pass.
- Immediately before merge, bind fresh main, the expected PR head, relevant peer changes and the actual serial publication boundary. Reconcile a changed head; do not force-push or overwrite a peer's work.
- Record the actual source and terminal checks. Claim deployment or protected-file verification only from that evidence, and distinguish it from real browser, device, form, audio or other behavioral acceptance.
