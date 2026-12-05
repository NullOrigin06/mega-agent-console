# P4 rendering measurements

MEASURED on the production mock build, Windows 10.0.26300, Intel Core i5-13500H, Intel Iris Xe / ANGLE Direct3D11, Chrome 147.0.7727.138. No SwiftShader. Only loopback port 5454; external HTTP interception blocks non-loopback requests. Browser driver: `scripts/auth-review-cdp.mjs`; exact hosting headers: `scripts/redesign-p4-serve.mjs` reads `vercel.json` unchanged.

## Ambient

`scripts/redesign-p4-measure.mjs`: 1440×900, 500ms settling after preference changes, five-second samples. CPU is the ambient controller's accumulated synchronous JavaScript paint time divided by frame-count delta; it is NOT GPU execution time or whole-app frame time. Long tasks are page PerformanceObserver entries during each sample. Independent runs varied with concurrent build/test load (earlier Auto 3.50ms, On 2.49ms); final samples below are single observations, not benchmarks.

| OS reduced motion | Preference | Frames / 5s | CPU ms/frame | Long tasks |
|---|---|---:|---:|---|
| False | auto | 103 | 0.496 | [] |
| False | on | 165 | 0.536 | [] |
| False | off | 0 | 0.000 | [] |
| True | auto | 0 | 0.000 | [] |
| True | on | 0 | 0.000 | [] |
| True | off | 0 | 0.000 | [] |

Pause checks: zero additional frames over two seconds for off-screen (actual IntersectionObserver, host translated out of view), viewer-active event, and a synthetic hidden-state event. A separate REAL tab activation check (`hidden.json`, `redesign-p4-hidden.mjs`) observes `document.hidden=true` with zero additional frames: this supersedes the synthetic-only limitation. Off mode and all OS-reduced modes above render zero frames. Static SVG remains visible. Screenshots: `motion-{normal,reduced}-{auto,on,off}.png`.

## Jobs

Production QueryClient located through the React provider, then populated with cloned synthetic mock records (unique ids). No application source/fixture changes or network data. 1000-row register retains P3's 100-row pagination. Twenty scroll assignments separated by requestAnimationFrame; fresh search reset before each dataset and search `p4-row-99` dispatched through the native input setter and input event. Filter time ends after two animation frames; recorded resulting tbody rows confirm 1/11 matches. This is a browser event-to-paint scheduling proxy, not React profiler commit duration. `filteredIds` also includes the separate active-running panel, which is intentionally outside the register filter.

| Loaded records | Update wall ms (includes 350ms settle) | 20 scroll frames ms | Scroll frame p95 ms | Filter proxy ms | Result rows |
|---:|---:|---:|---:|---:|---:|
| 100 | 362 | 173.8 | 8.7 | 16.5 | 1 |
| 1000 | 359 | 173.8 | 8.6 | 16.2 | 11 |

Jobs DOM canvas count: **0** at every captured size/theme, also in the performance fixture.

## Bundle comparison

Both branches built with `AUTH_RELEASE_NO_ENV=1 VITE_API_MODE=mock npm run build`, same installed toolchain. origin/main archived locally into ignored cache (no checkout, merge or push). Sizes are bytes; gzip from Node zlib, not CDN transfer. Hashes intentionally ignored when matching chunk stems. Main and every lazy/shared chunk are itemized in `comparison.json`.

| JS/CSS chunk | origin/main raw | P4 raw | Raw delta | origin/main gzip | P4 gzip |
|---|---:|---:|---:|---:|---:|
| GeneralArrangementViewport3D.js | 24313 | 24312 | -1 | 8504 | 8506 |
| HeatExchangerGlbViewport3D.js | 5283 | 5282 | -1 | 2203 | 2203 |
| TankViewport3D.js | 13382 | 13381 | -1 | 4107 | 4109 |
| VesselViewport3D.js | 12166 | 12165 | -1 | 4048 | 4051 |
| ambientController.js | 30914 | 0 | -30914 | 13047 | 0 |
| ambientDemo.js | 905 | 0 | -905 | 424 | 0 |
| dossier.js | 3640 | 3640 | +0 | 1561 | 1560 |
| engine.js | 55159 | 0 | -55159 | 24121 | 0 |
| fallback2d.js | 3973 | 0 | -3973 | 1915 | 0 |
| index.css | 120308 | 162567 | +42259 | 22365 | 29994 |
| index.js | 453561 | 493121 | +39560 | 134097 | 148517 |
| network.js | 16834 | 0 | -16834 | 7277 | 0 |
| rolldown-runtime.js | 716 | 716 | +0 | 428 | 428 |
| scene.js | 201554 | 201554 | +0 | 86562 | 86561 |
| vendor-charts.js | 372436 | 372436 | +0 | 106906 | 106906 |
| vendor-motion.js | 127646 | 0 | -127646 | 41322 | 0 |
| vendor-react.js | 206846 | 207218 | +372 | 64118 | 64268 |
| vendor-three.js | 1081793 | 1081752 | -41 | 291890 | 291870 |


## Accessibility and first paint

`accessibility.json` measures 48 foreground/background token pairs using WCAG relative luminance. Text minimum: dark 5.24:1, light 4.84:1. Focus minimum against four app surfaces: dark 7.15:1, light 4.44:1 (3:1 target). `browser.json.contrast` additionally measures visible rendered text with solid ancestor backgrounds, composites alpha, handles CSS srgb color values and applies large-text thresholds. Gradient/image backgrounds are counted as skipped, not passed. This is not a full accessibility certification.

Bootstrap check records the first 30 animation-frame DOM samples with persisted dark/light preference: root theme correct before signed-in root appears; no sampled wrong-theme root. Transparent HTML color is recorded honestly. Compositor first-frame pixels under slow loading remain UNVERIFIED; this check does not prove the absence of every possible flash. Public auth/landing lock MAE is separately 0.

## Reproduction / limitations

Run production mock build and `node scripts/redesign-p4-serve.mjs`, then `redesign-integration.mjs`, `redesign-p4-measure.mjs`, `redesign-p4-accessibility.mjs`, `redesign-p4-hidden.mjs`. Run captures sequentially, then `redesign-p4-png.mjs` (adaptive indexed PNG, no resizing or stale cache reuse). Stop the server. Diagnostics are measurements with overhead; no power, thermals, GPU timer queries, cross-machine performance claim or production API evidence.
