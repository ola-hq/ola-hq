# Homepage orbital composition

The December 15 correction restores the three ring radii (1.45, 1.67, 1.88) and plane tilts (0.62, 1.12, -0.92 radians) from before bb84d579. That earlier change enlarged and flattened all three rings while correcting the globe mask. The depth mask is 0.87/0.77: the actual closed body radius from the indexed material-0 vertices of the v7 GLB, divided by the orbital-to-globe scale. A unit-sphere mask hides back arcs before they reach the smaller visible body.

Ring clearance must be checked in three dimensions. Tilted atom-like rings intentionally cross the globe in projection: the near segment stays visible and the far segment is hidden by the depth mask. Requiring every projected point to clear the globe forces an outside halo and changes the intended composition. The tube and glow retain more than 0.08 scene units of spatial clearance. An outer ring may clear the body in projection; the system must include near and far crossings without forcing every individual plane to cross the solid sphere.

The globe model, artwork, spaceship, flight path, interaction clock, reduced-motion behavior, constellations and neighboring worlds are unchanged. The shared renderer is loaded by the homepage and HQ app; both entry cache pins must match its SHA-256 prefix.

Rendered acceptance must inspect a complete precession cycle at 320, 390 and 1440 pixels. A still or an idle wait is insufficient: the production phase advances only with deliberate globe travel. A deterministic phase sweep must be identified as a QA-controlled render, separately from native-input/coast and reduced-motion observations.
