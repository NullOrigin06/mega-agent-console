# Release checklist

## Before merge (owner only)

- Fetch `origin main` immediately before merging, then run `node scripts/check-runtime-config.mjs`. `public/runtime-config.json` must equal origin/main's value at merge time. Never take this branch's copy; preserve the newest host-managed main configuration. Do not print secrets or tunnel credentials.
- Use the existing Vercel project settings with `VITE_API_MODE=real`; preserve the backend contract setting. Run `npx tsc -b`, `npm run lint`, `npm test`, `node scripts/check-preview-csp.mjs`, and `npm run build`. The browser journey must use this production artifact, with network fixtures outside application source.
- In landing-handoff run `node --test slice/*.test.js`, then `npx vite build --config slice/vite.config.build.js`. From that worktree run `node ../auth-redesign/scripts/build-landing-handoff.mjs`; rebuild the console.
- Start `npx vite preview --port 5400 --strictPort --host 127.0.0.1` in console. Run `node C:/Users/PARTH/source/repos/_e2e/journey/journey.mjs --base http://127.0.0.1:5400`. The checker writes inside its own journey folder and requires write access there. In this sandbox use `node scripts/run-release-journey.mjs http://127.0.0.1:5400`; that copy keeps all assertions and fulfills runtime-config/verification requests offline. Keep the unchanged-checker and fixture results distinct. Stop preview after testing.
- Require all journey checks and visual comparisons to pass. Compare normalized success frames at 0.1, 0.3, 0.5, 0.7 and 0.9. Require whole-frame MAE below 1.5. Pending owner decisions are not approval: resolve rotate-key design, real Command Center, eight-character guidance and reset-account placeholder before claiming the lock gate passes.
- Record the release commit, deployment ID and previous deployment ID/tag. Do not deploy from this repair session.

## After deployment

- Verify response headers using `curl.exe -I` for `/`, `/?signin=1`, `/?signin=signup`, `/landing-next/`, `/auth-preview/`, `/auth-preview/index.html`, reset and verify entry routes. Inspect actual effective CSP: global scripts have no unsafe-inline; preview adds only its prepaint SHA256 and data fonts. Confirm all three legacy redirects and their destinations.
- Load each route in Chrome under actual hosting headers: zero unexpected CSP violations/page errors; correct asset MIME types; fonts, styles, models and workers load; WebGL starts. Run the same journey checker against the deployed origin with an output path inside its journey folder.
- Check instant/finale links, still/calm modes, Back/BFCache, reload, blocked storage, stale frames, app-load failure and both already-signed-in entries. No retained bootstrap image/storage key; native click latency under 150 ms.
- With designated test accounts test login, approval/unverified handling, reset/reload, verification and key rotation. Reset clears the previous local key. Verify Local Agent compatibility and administrator restrictions.
- Recheck locked states at desktop/mobile sizes and cold-cache login readiness/GPU fallback.

## Rollback

Redeploy the previous known-good deployment and tag that rollback. Verify its runtime-config before promotion: an old deployment can restore a dead tunnel. Check backend reachability immediately after promotion or rollback, then repeat header and journey checks.

## Signed-in CSP compatibility gate

- Read [csp-sweep/REPORT.md](csp-sweep/REPORT.md), runtime event logs, and paired screenshots before release. The login and signed-in app share `/`; the global CSP remains enforced. `X-Frame-Options: DENY` supplements `frame-ancestors 'none'`. Do not add unsafe-eval or broad external source allowances to fix a viewer.
- Build mock mode outside the repository. This package's `npm run build -- --outDir ...` forwards flags to the final key guard, NOT Vite. Use `VITE_API_MODE=mock`, `AUTH_RELEASE_NO_ENV=1`, `npx tsc -b`, then `npx vite build --outDir <absolute temporary directory>`. Scan that output with the production sentinel guard; do not assume a guard scanning `dist` validated a different output.
- From this worktree run `node docs/csp-sweep/sweep.mjs`, then `node docs/csp-sweep/extras.mjs`, then `node docs/csp-sweep/compare.mjs`. They use only port 5410, parsed hosting headers, real headless Chrome with D3D11 GPU, real mock form login, and fresh profiles. Server shutdown is in finally. Baseline omits CSP only. Set TEMP to the build directory's parent; the harness expects `console-csp-build` within TEMP. Retain artifacts, remove generated Chrome profiles.
- Require zero unexpected violations, console errors, failed requests, and no CSP-attributable rendering changes. Review animation differences visually; nonzero pixel deltas are not pixel-identical proof. Mock mode does not exercise a production backend, real DWG files, live agent pairing, or every failure permutation. Repeat the same signed-in coverage with designated real accounts on the deployed host before claiming production compatibility.
- If compatibility requires a meaningful relaxation, scope report-only CSP to the `/` app/login document; keep landing-next and auth-preview enforced and all other security headers active. Verify actual effective headers on the hosting platform (do not assume duplicate CSP fields override one another).
