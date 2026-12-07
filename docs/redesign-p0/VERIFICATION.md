# Regression coverage and review instructions

The first nine characterization tests ran green before P0 data/view code was created; `characterization.log` records this. Subsequent tests exercise the same unchanged production paths. Nothing in `src/api`, engineering request builders, drawing selection or job views was modified.

Permanent suites under `src/__regression__/`:
- `boundary.test.ts`: exact submission body, selected drawing/agent POST, selection eligibility, deduplication/default body, encoded download URL, download failure, deletion 404, pairing lookup, erased raw agent defaults; fetch is mocked.
- `jobs.test.tsx`: queued/running polling at 1s, completion/list refresh, drawing polling at 3s, failure retention and unmount cleanup, completed-first-fetch handling, error search and two-click deletion; API is mocked.
- `polling.test.tsx`: actual App React Query configurations (5s in-flight/60s settled, background polling disabled, agent 15s, me retry false), and the shared client's one retry with call count.
- `submission.test.tsx`: actual ModuleWorkspace form construction, defaults and no direct shellId, one submit call and completion callback at API boundary.
- `download.test.ts`: successful authenticated download, browser anchor filename, one click and object URL revocation.

Existing drawingSelection, workspaceValidation, realApi outage/relocation, authTransport and mock lifecycle tests remain intact. Live CAD generation, actual file validity, hardware Local Agent communication, all backend responses and every possible module/input combination are not characterized end-to-end: doing so would require forbidden generation/production/hardware operations. Frontend API arguments and mock calculation transitions are characterized. No real workbook is opened or changed.

Open the gallery only in a development build, signed into mock mode, at `http://127.0.0.1:5450/?signin=1&ui-gallery`. It is a replacement review surface, not navigation. Production output contains no gallery chunk or gallery query handling. It exercises the existing motion bus; changes to its radios are real local preferences. P0 does not adopt the controls on existing screens.

Capture scripts use the existing auth-review CDP driver, GPU D3D11, block all non-local requests, synthetic mock-only sessions, and port 5450. For a baseline, run capture against the original checkout; after capture against P0. Public landing is requested as `/landing-next/index.html?view=still` because Vite's public-directory shorthand otherwise falls back through app routing. Lock capture uses the existing capture-clock instrumentation, fixed random seed/time, reduced motion and blurred focus. After fonts load the viewport briefly resizes and returns to 1440x900, letting the static canvas redraw with loaded fonts. Metrics compare original 1440x900 RGB pixels before compression. PNG review artifacts are quantized/downscaled, all below 400 KB. Original metric inputs are retained only in ignored `node_modules/.cache/redesign-p0/`.

`metrics.json` is the authoritative MAE result. Login, landing and existing signed-in app all have full-frame MAE 0 in the final controlled captures. An earlier login capture differed at 533 background pixels because its static canvas text was drawn before the font finished loading. Waiting for fonts and triggering normal viewport resize/redraw eliminated that difference without changing authentication code. Other auth/landing viewports/states were not re-certified.

Portal audit: existing Sidebar and ambient tooltips, Header and DrawingView dropdowns, AdminRequestsModal, RotateKeyModal and cmdk CommandPalette use body portals. `PortalScopes` scopes existing Radix body wrappers/dialogs/overlays and the toaster while the signed-in shell is mounted, cleans up on unmount, and tracks theme changes. This avoids editing the frozen auth modal. New controls carry explicit theme wrappers. Unit tests verify scope and focus return.

No API metadata was instrumented: where raw fallback/presence cannot be proven, the presentation remains unknown as documented in DATA_LIMITATIONS.md. No automatic upgrade to live/complete is made merely because React Query resolved.
