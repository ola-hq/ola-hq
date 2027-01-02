# Shared cursor · actual approved artwork · December 1, 2026

This artwork release is historical. Jonathan subsequently asked to remove the wheel for now; [native cursor restoration](NATIVE_CURSOR_RESTORATION_20261201.md) supersedes active use of the emblem. The artwork, comparison and publication history are retained.

## Latest owner direction

Jonathan saw the first live simplified cursor and asked for the actual Great Wave artwork or the actual La Ola Cinema reel/wave mark. The coordinating chat relayed this as a replacement in the existing shared-cursor lane. The earlier simplified cream/gold artwork approval is superseded; no cursor behavior was reported broken. No new artwork generation, tracing or abstract stand-in is authorized or used.

## Native-size comparison and selection

Compared direct image reductions at 28 and 32 pixels on cream and dark navy backgrounds, with the same pixels enlarged 4× for inspection:

- **Cinema:** the complete approved transparent emblem, reduced without recoloring, redrawing, masking or cropping its content. Its navy/gold rim and reel silhouette remain recognizable at native size.
- **Great Wave:** an actual square crop of the Met's original scan, preserving its paper and original pixels. At cursor size the detailed crest becomes less distinct, and the opaque paper crop reads as a small square stamp.

Selected the original Cinema emblem at 32×32. Its original transparency gives a clear edge over both backgrounds. The hotspot is **16,15**, at the navy center of the gold flower/reel hub. No arrow or other substitute graphic is added. A native `auto` fallback remains. The private comparison board, both candidates, exact derivation and selection receipt are preserved in the existing audit workspace at `work/shared-wave-cursor/real-art/` and `outputs/shared-cursor-real-art-comparison.png`.

## Source provenance and exact operation

Selected source: `la-ola-cinema-club/assets/brand/01-emblem-unchanged-transparent.png`, 1254×1254 RGBA, SHA-256 `e6bcc8ea22c45cb47a4ddbaae64ad09f07619dd2837e2812af93666188e4a04a`. This is the original approved transparent Cinema emblem; its existing public WebP counterpart is used by `la-ola-cinema-club/assets/living-world.js`.

Operation: Pillow 11.3.0, convert to RGBA, reduce the entire image to 30×30 with Lanczos, center at (1,1) on a transparent 32×32 RGBA canvas, save lossless optimized PNG. Existing alpha is resampled along with the original image; no background is filled. Both fully transparent and fully opaque pixels remain, and the hotspot is nontransparent (alpha 253/255). The source file is untouched. Production requires no Pillow/runtime dependency; the final PNG is a tracked static asset.

Alternative source: Katsushika Hokusai, *Under the Wave off Kanagawa*, Met object 45434 / JP1847, verified public domain in the existing Great Wave provenance record. Original image `https://images.metmuseum.org/CRDImages/as/original/DP130155.jpg`, 3859×2594 RGB, SHA-256 `cbb9988f2f18b9180a1cc0cf5dbb0e3bbf8f2e85d17930cf6ca9ab36fac36303`. Crop box (360,135,2315,2090), reduced to 30×30 and transparently padded to 32×32. The original opaque paper inside that crop is preserved. Official record: <https://www.metmuseum.org/art/collection/search/45434>.

## Scope and acceptance

Only the active shared CSS image URL/hotspot and its protected static asset change. Primary hover/fine-pointer and forced-colors gating, native hand/text/media/select/range/disabled cursors, existing grab/zoom/wait/resize/drag cues, no trail/animation/listener, app embedding, and touch behavior remain as previously implemented. The superseded SVG is retained as historical source and is no longer referenced by the active CSS.

Fresh main is integrated before review/release so concurrent Cinema work is preserved. The sole guarded public publisher remains in place. Private review images/notes are not public pages. Untracked local files, including preexisting ` 2` copies, are not staged or exported by the tracked-source build.

Acceptance must distinguish browser-computed styles and phone-size layout from physical pointer/touch/OS checks. The original URL-less MutationObserver warning remains recorded as an unresolved intermittent app/frame-load observation from the previous audit; this image replacement adds no script and makes no zero-console-errors claim. Physical devices, OS cursor rendering/resize/drag and other browser engines remain explicit limits. Exact local/live source, job and file-comparison receipts are retained privately with this replacement's review.

Rollback: revert this scoped reviewed change through the existing publisher; do not reset main or overwrite newer Cinema changes.
