# Auth scene comparison

The source audit and intentional integration exceptions are recorded in `docs/auth-scene-match/metrics.json`. All PBR finishes, materials, lighting, lens/framing, grade, exposure, effects, atmosphere and tier defaults are identical to the approved prototype. The pre-existing scene index differs only in its React unmount cancellation guard. Dossier differs only in its relative import path. Pointer sheen is copied from the approved source with complete listener cleanup.

Still review URL: `http://127.0.0.1:5390/?signin=1&still=1`. This freezes the existing renderer at its approved 4.2-second pose, disables pointer effects and freezes Dossier animation. It does not choose a mock account or bypass real authentication. Without the flag, the dark room fades into the live scene at its approved exposure.

Reproduce from the worktree root with dependencies installed:

1. `node src/components/auth/review/server.mjs --prototype`
2. In another terminal, `node src/components/auth/review/capture.mjs prototype`; stop the server.
3. `AUTH_RELEASE_NO_ENV=1 node src/components/auth/review/server.mjs` (PowerShell: set `$env:AUTH_RELEASE_NO_ENV='1'` first).
4. `node src/components/auth/review/capture.mjs console`
5. `node src/components/auth/review/metrics.mjs`
6. `python src/components/auth/review/compress.py`
7. `node src/components/auth/review/check.mjs`; stop the server.

The capture helper uses the prototype's real Chrome/ANGLE D3D11 driver, with off-origin HTTPS blocked. Browser profiles and raw PNGs stay in ignored `.qa/`. No application endpoints are submitted to. Contact sheets have prototype left and console right, downsampled/palettized to stay under 400 KB; metrics use unmodified full-resolution raw WebGL pixels outside the plate, not those compressed sheets. The five sign-in pairs cover all requested sizes; other state content is intentionally the real application's, with the same shared framing math.

Validation: typecheck, lint (existing warnings), all 336 Vitest tests and production build with environment files disabled. The footer test fails with the original separator markup and passes with the fix. Browser check covers mobile signup/back, no punctuation, GPU context loss/restoration and reduced motion with zero WebGL contexts. Viewports emulate devices on the desktop GPU; these are not physical phone/tablet captures.
