# Homepage orbital composition

The December 15 correction restores the three ring radii (1.45, 1.67, 1.88) and plane tilts (0.62, 1.12, -0.92 radians) from before bb84d579. That earlier change enlarged and flattened all three rings while correcting the globe mask. The corrected mask radius, 1/0.77, is retained.

Ring clearance must be checked in three dimensions. Tilted atom-like rings intentionally cross the globe in projection: the near segment stays visible and the far segment is hidden by the depth mask. Requiring every projected point to clear the globe forces an outside halo and changes the intended composition. The tube and glow retain more than 0.08 scene units of spatial clearance.

The globe model, artwork, spaceship, flight path, interaction clock, reduced-motion behavior, constellations and neighboring worlds are unchanged. The shared renderer is loaded by the homepage and HQ app; both entry cache pins must match its SHA-256 prefix.

Rendered acceptance must inspect a complete precession cycle at 320, 390 and 1440 pixels. A still or an idle wait is insufficient: the production phase advances only with deliberate globe travel. A deterministic phase sweep must be identified as a QA-controlled render, separately from native-input/coast and reduced-motion observations.
