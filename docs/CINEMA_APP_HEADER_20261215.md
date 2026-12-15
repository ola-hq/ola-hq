# Cinema app header consolidation

Cinema Home, Reviews, Discover, Journal and Club share the app toolbar: OLA HQ app home on the left, the existing coloured Cinema crest and wordmark linking to Cinema Home, and Open for the current destination.

The existing same-origin frame ownership bridge is extended only to those five public tab routes (directory/index aliases, query/hash preserved). It installs the child-owned, hash-pinned `app-frame-navigation.css` under `html[data-ola-app-frame="owned"]` and removes both stylesheet and marker when released. The stylesheet hides repeated inner utility/world/header controls. Home retains its scene-positioning header box; the other four tabs lose empty navigation space. Standalone source HTML and its styles remain unchanged. Bottom tabs, film/review/journal/club data, saved state, immersive card stage and hero art remain unchanged.

The new stylesheet is included in normal protected release hashes. Focused tests exercise all five route forms, origin/credential/private/lookalike refusals, root/project-base URL binding, query preservation, install/destroy cleanup, and unchanged other-world behavior. Actual phone/desktop standalone and embedded navigation/render checks remain required before publication.
