# Authentication redesign

Concept E uses an engraved brass Instrument Plate over the iris. Concept F uses the same accessible DOM forms over a drawing-sheet Dossier. Neither form construction nor matched-frame rendering waits for WebGL.

## Architecture

- `AuthScreen.tsx`: React state screens, labeled forms, password confirmation, strength estimate, generic recovery copy, cooldown deadlines, focus and live feedback. The existing eight-character minimum is retained; the API remains the password policy authority.
- `InstrumentPlate.tsx`: scoped plate treatment, rivets, engraving, measured dimensions.
- `AuthStage.tsx`: keeps the scene mounted when a valid login installs the session. The Command Center becomes interactive immediately. The stamp precedes the iris opening; the overlay disappears within 1.1 seconds. Any pointer/key skips. Reduced effects uses a short fade.
- `AuthBackdrop.tsx`: synchronous handoff read, deferred WebGL probe and dynamic scene import. `scene/` ports the approved prototype geometry, PBR finishes, lighting, film, quality tiers, governor and context recovery. The initial form bundle has no static import of the scene implementation. `dossier.js` is canvas 2D; a CSS sheet remains if canvas also fails.
- `auth.css`: scoped to authentication and the key dialog; serif font is local. No prototype controller, mock accounts, developer panel, or replacement Command Center is shipped.

## API boundary and flags

`src/api/authContract.ts` owns the v1 status/English-text mapping. `AuthHttpError` preserves status, Retry-After and optional structured code; realApi request paths, payloads and legacy session issuance remain unchanged. The v2 opt-in adds contract negotiation headers and pending-signup handling. JSON parsing uses a response clone so plain-text errors remain readable. Empty 429 responses use a conservative 60-second local wait. Resend and forgot waits are 30/60 seconds; these UI waits do not replace server throttling. Signup 403 “Account created…” is pending success and never installs credentials.

`VITE_AUTH_CONTRACT=v1` is the default. `v2` switches to structured codes, sends X-Mega-Auth-Contract: 2, and consumes 202 signup_pending acknowledgments without installing credentials. Unknown codes fail safely. This is an adapter seam, **not** activation of the future browser-session transport: v2 session storage, rememberMe, bearer headers, device enrollment still require the API migration described in sections 10–12 of the migration document.

Other flags remain unchanged: `VITE_API_MODE=mock|real`, `VITE_LANDING=off`. Real mode calls the existing API. No backend was changed. Session expiry and protected-request 401s record a reason in sessionStorage. App adds the existing `?signin` flag for session-ended flows; Startup now captures tokens before asynchronous work and immediately scrubs them; App keeps the flow in stable state. Reset and verify tokens retain precedence, including for signed-in browsers. Reset results never install a session.

## Effects and landing handoff

System reduced motion or the visible Reduce effects toggle selects the Dossier without allocating WebGL. The preference is stored locally. Software renderers and missing/limited WebGL also use the Dossier. Save-Data renders a still/Dossier; the governor sheds expensive effects under sustained load. Both engines pause while hidden. Context loss switches to Dossier and restore rebuilds the iris.

The optional sessionStorage entry `mega:landing-handoff` must be `{v:1,t,jpeg,w,h}` with a JPEG data URL, integer dimensions from 1 to 2048, a serialized size at most 200,000 characters, and an epoch timestamp no older than 120 seconds (future timestamps rejected). The entry is removed after reading, including invalid entries; storage errors fall back safely. The image is present in the first render and fades when the live scene is ready or fallback is selected. Missing, invalid or blocked storage paints the dark room. No synthetic handoff image is substituted. The auth-handoff landing build is integrated into public/landing-next; see the release notes for the repeatable build.

## Local review

Install dependencies, then run from this worktree in PowerShell:

```powershell
$env:VITE_API_MODE='mock'
npx vite --port 5350 --strictPort
```

Open `http://localhost:5350/?signin`, `?signin=signup`, `?resetToken=local-review`, or `?verifyToken=local-review`. Explicitly use mock mode for review. The existing mock API provides local successes; adapter/component tests inject status outcomes for pending, restricted, unverified, invalid token and rate-limit screens. No new production account simulation or debug query routing was added. Real integration was not exercised.

Run `npx tsc -b`, `npm run lint`, `npm test`, `npm run build`. Generated preview assets are excluded from source lint as the landing assets already were. Browser review used headless Chrome on the local GPU, with off-origin fetches blocked, plus a reduced-motion 375px viewport. It is not a substitute for real mobile, Safari, screen-reader, password-manager or per-pixel contrast testing. The compiler emitted a GPU shader precision warning; it did not prevent rendering.

## Validation constraints

Dependencies were unavailable in this worktree and registry access was denied. Validation used local installed package copies; the added dependencies and lock entries came from the approved prototype. The worktree Git metadata resides outside the writable sandbox, so Git could not create its index lock and commits could not be made. No push or merge was attempted.

## Results

## December 2 GPU review

Run `node scripts/auth-review-matrix.mjs` to start mock Vite on port 5350, drive
Chrome through ANGLE D3D11, and stop both processes. Browser-only module
interception supplies offline outcomes and blocks off-origin HTTP requests.
The PNG sheet is `docs/auth-review/index.html`; `report.json` records browser
assertions, renderer, requests and console issues. `AUTH_REVIEW_REFRESH=1`
refreshes success frames and browser assertions while retaining the matrix.

Review fixes: explicit fallback selection without WebGL, drawing serial prefix,
dimension arrows and bore centre lines. Success now uses a static React InstrumentPlate with Access granted and Your workspace is ready. No form is cloned or serialized.

Remaining gaps: state-specific account tables, revision notes, field leaders and
elaborate annotation callouts are not fully ported. The existing password policy
and Command Center remain integration differences. Real password-manager,
screen-reader and device testing remains outstanding. Shader precision warnings
remain. Git staging and committing were denied because the worktree metadata
is outside the writable sandbox; no push or merge was attempted.

Final validation: TypeScript project build passed; production Vite build passed; source lint passed with warnings; all 315 tests in 39 files passed. No API integration, real password-manager, screen-reader, real-device GPU performance, or comprehensive contrast audit was performed. No push or merge occurred.

## WS1 security follow-up — December 2, 2026

[SECURITY_RELEASE_NOTES.md](SECURITY_RELEASE_NOTES.md) supersedes earlier descriptions of the snapshot, handoff, contract and validation above. The success plate is static React. Handoffs are bounded and consumed. URL tokens are captured before React and scrubbed immediately. The production API-key fallback is removed. Legacy pending/revoked accounts share an inactive screen; v2 opt-in now sends the contract header and handles pending signup acknowledgments without installing credentials.

The combined landing and console artifact enforces the hosting CSP in preview. Local font/style assets are emitted without data URLs. Typecheck passes; lint has five warnings and no errors; all 335 tests in 42 files pass; production build and synthetic-key guard pass. Chrome reports zero CSP violations and zero console errors for landing, live iris, JPEG handoff, success and app. One existing GPU precision warning remains. API replies were offline fixtures, not backend validation. Git index.lock creation was denied; changes remain uncommitted, with no push, merge or deployment.
