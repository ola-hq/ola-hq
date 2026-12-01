# Wave26 — actual Great Wave and illustrated world

The owner's latest direction explicitly prefers the actual Hokusai Great Wave and the dense cream/navy illustrated language already used in the Wave26 banner and boombox. This supersedes the November 30 night-ocean treatment. That prior work is preserved, but its dark scene and gold glimmer are intentionally retired from the public page.

## Implementation

- The Music Library shows the actual museum scan of Hokusai's Great Wave, complete at its natural aspect ratio. There is no dark overlay, filter, generated redrawing or cover crop. Boats, Mount Fuji, the crest and the original inscriptions remain visible. A simple artist/work link leads to the source record.
- The surrounding world uses a new all-over cream/indigo ornament based on the two approved existing Wave26 art references: waves, clouds, gulls, stars, moons, palms and winged-heart flourishes. This is the supporting pattern, not the museum print. Patterned frames and flowing navy headings carry that language across home, library, album pages, cards and footer.
- Existing main Wave26 cover and boombox artwork are retained. All album art, audio sources, metadata, queues, engagement backend and visitor privacy preferences are unchanged. The previously fixed focus rings, touch targets, immediate page navigation, one shared audio element and quiet motion lifecycle remain.

## Original artwork source

Katsushika Hokusai, The Great Wave, ca. 1830–32. The Metropolitan Museum of Art, JP1847 / object 45434. Official record: https://www.metmuseum.org/art/collection/search/45434 . Official API: https://collectionapi.metmuseum.org/public/collection/v1/objects/45434 . The API returned `isPublicDomain: true`; the source page labels the image Public Domain. Download: https://images.metmuseum.org/CRDImages/as/original/DP130155.jpg . Original downloaded bytes and source metadata are preserved in `work/wave26-great-wave/` outside the public checkout. Public derivatives use resizing and WebP compression only (2000×1344 and 1000×672).

## Supporting pattern provenance

Generated with the built-in image-generation tool, using `assets/worlds/wave-26-brand-live.jpg` and `assets/wave26/wave26-boombox-20261126.webp` as style references. Original output retained at `/Users/jonathanlizardi/.codex/generated_images/01a22ba2-02b4-7d60-b933-b3a3c9a821c5/exec-bc88bd73-3cbf-4f28-9449-48f24f645f33.png`; workspace master copied to `work/wave26-great-wave/ink-world-master.png`. Public derivatives: `assets/wave26/ink-world-20261130.webp` and `assets/wave26/ink-world-mobile-20261130.webp`.

Final generation prompt:

> Create a NEW supporting ornamental illustration based on the two reference images. Image 1 is the approved Wave26 banner: use its warm ivory paper, deep indigo/navy ink, dense Japanese-inspired wave/cloud ornament, gulls, stars and palm silhouettes as the visual language. Image 2 is the approved Wave26 boombox: match the painted navy-and-cream world around the device, not its metallic realism. Output a landscape 3:2 all-over drawn world/pattern with high, playful, interlocking doodle density: many small rolling foam curls, scalloped cloud bands, gulls, starbursts, moons, palms and a few winged-heart flourishes already present in the references, linked by rhythmic contour lines. Bold confident navy outlines, areas of flat indigo, small pale-blue accents, warm cream negative spaces, light printed-paper texture. Evenly detailed edge to edge, no empty night-sky area, no central hero, no border around the whole image, no lettering, no numbers, no wordmark, no fake Japanese characters, no watermarks. It should feel like walking into the illustrated world of that exact Wave26 banner, with playful continuous doodle energy. No gradients, no cosmic space, no gold stardust, no teal night sea, no instruments or boombox depicted. The ACTUAL Hokusai Great Wave museum scan will be used unchanged as the website's main art separately; do NOT paint a new imitation Great Wave hero. This output is only supporting ornamental linework for page frames and the surrounding illustrated world. Keep the original two reference files unchanged.

## Verification before publication

Home, Library and AI album checked at 1440×1000, 320×740, 360×800, 390×844, 768×1024 and 844×390; no horizontal overflow or header/nav overlap. The complete print kept its natural ratio at each width. All nine album routes checked on phone; counts and titles retained. Search returned one matching song; notes expanded; album play/next/pause and visible 3px keyboard search focus were checked. No captured JavaScript errors. Focused 29-test player/engagement/motion suite passed, with full regressions and sole-publisher checks recorded in the release evidence. Live and app checks follow publication. No new Suno downloads or audience-counter mutations. Physical devices are not claimed.
