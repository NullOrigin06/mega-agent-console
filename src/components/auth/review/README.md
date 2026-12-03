# Locked auth comparison

The authoritative rerun is `docs/lock-match/metrics.json`. It supersedes the older scene-only comparison in `docs/auth-scene-match/`, which excluded the plate. No regions are excluded in the new measurements. All 37 requested state/viewport combinations use the approved mockup PNGs directly, real headless Chrome, Intel Iris Xe ANGLE D3D11, and deviceScaleFactor=1. SSIM is the mean of 8x8 luminance windows with population variance (C1=6.5025, C2=58.5225). Full-resolution RGB inputs are never resized or quantized for metrics.

Reproduce from this worktree in PowerShell:

1. `$env:AUTH_RELEASE_NO_ENV='1'; node src/components/auth/review/lock-server.mjs`
2. In a second terminal: `node src/components/auth/review/lock-capture.mjs`
3. `node src/components/auth/review/lock-metrics.mjs`
4. `python src/components/auth/review/lock-compress.py`
5. `python src/components/auth/review/lock-report.py`
6. `node src/components/auth/review/check.mjs`
7. Stop the server with Ctrl+C.

The review-only Vite plugin initializes state fixtures and supplies local login/rotation responses; it is never imported into the application or production build. Mock API mode is the default with environment-file loading disabled. Chrome blocks all HTTP(S) requests outside http://127.0.0.1:5390. No real accounts or credentials are used. Profiles, capture metadata and unmodified full-frame captures remain ignored under review/.qa/lock/. This harness exercises the actual React components; it does not substitute prototype markup or reference screenshots.

For success, the actual console handoff is paused at CSS animation positions 0.30/0.75s and iris success values 0.30/0.75; the timeout is held by the review-only transform. This is **not equivalent** to the prototype's coordinated GSAP timeline. That timing discrepancy is included in the measured error, not masked. Command and key-rotation captures show the console's actual workspace/dialog, which remain different from the prototype demo. They are failures against the requested visual target.

Only five Sign in contact sheets plus states above MAE 1.0 are retained. Sheets alone are downsampled, labeled and palette-compressed below 400KB. The JSON includes per-state min/max summaries, plate/outside-plate diagnostics and the twelve largest-error 8x8 tiles for each capture. Region diagnostics do not affect whole-frame metrics.

Known differences and reasons are enumerated in metrics.json. The source of the approved PNGs' bright one-pixel frame perimeter remains unresolved. This is not an authorized design deviation. Neither are missing annotation details, differing layouts or the real-app transition/dialog differences. The requested MAE/SSIM gate has not passed.

Validation: typecheck via `tsc -b`, `npm run lint`, full `npm test`, production `npm run build` with environment files disabled; browser signup/back navigation, GPU context loss/restoration, and reduced motion without allocating WebGL. No prototype, landing, backend or other repository files were changed. Git staging/commit failed because the worktree index.lock is outside the writable workspace and returned Permission denied; changes remain uncommitted.
