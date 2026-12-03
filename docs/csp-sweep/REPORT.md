# Signed-in CSP sweep — 2026-12-03

## Decision
Retain enforced CSP for the shared app/login document at /, landing-next, and auth-preview. No additional source allowance was required on observed mock paths. Add only X-Frame-Options: DENY to both hosting files, matching existing frame-ancestors 'none'. No report-only fallback was needed. This is bounded mock evidence, not unconditional release approval or proof of pixel-identical animation.

## Method
README mock mode permits local login; mocks/api.ts documents admin-prefixed emails. Submitted synthetic admin@example.invalid credentials through the real new form, without session injection. VITE_API_MODE=mock and AUTH_RELEASE_NO_ENV=1; tested build is system TEMP/console-csp-build, outside repos. Node server parses vercel.json on every request, matches route headers, serves correct MIME types, and binds only 127.0.0.1:5410. Baseline omits CSP only. No external requests were blocked. Server shutdown is in finally; final connection check confirmed port 5410 refused connections.

Real headless Chrome used the supplied _e2e/journey/cdp.mjs driver with hardware D3D11 and software rasterizer disabled. Renderer: ANGLE (Intel, Intel(R) Iris(R) Xe Graphics (0x0000A7A0) Direct3D11 vs_5_0 ps_5_0, D3D11). Viewport 1440×900. A securitypolicyviolation listener runs before application scripts; console, exceptions, request failures and HTTP errors are recorded. Latest complete runtime.json passes supersede earlier aborted harness attempts, which remain recorded.

## Results
- enforced: 49 captures, 0 policy violations, 0 console/exception/request/HTTP errors.
- baseline: 49 captures, 0 policy violations, 0 console/exception/request/HTTP errors.
- enforced: 20 captures, 0 policy violations, 0 console/exception/request/HTTP errors.
- baseline: 20 captures, 0 policy violations, 0 console/exception/request/HTTP errors.

Main comparison: 39 unique paired screens, maximum raw PNG RGB mean absolute difference 3.7264/255. Supplemental: 20 paired screens, maximum 0.1585/255. These are NOT pixel-identical. Animation phase, rotation and mock relative timestamps differ. Highest-difference detailed-twin pair was visually inspected: both render the metallic exploded model and controls. No observed CSP-attributable loss. The earlier audit's blank detailed viewer was not reproduced. Raw metrics and images are retained.

Local fonts, image/model assets, data SVG/PNG textures, blob resources, ambient canvas and WebGL loaded without violations. Separate capability probes in extras.json compiled minimal wasm, ran a blob Worker (42), and fetched its blob in both modes. These probes do not prove every app decoder path. Mock mode made no production API/tunnel calls.

## Coverage
Inventory: cc-audit/docs/frontend-audit/AUDIT.md and SCREEN-INDEX.txt. Main and supplemental entries cover Command Center, chart/table, all three module workspaces, four home twin variants, dashboard, six seeded jobs and every available job tab, GA 3D, CAD output, agent roster/workstation picker/version history, mock drawing download, account menu and all five motion/sound choices, rotate dialog and mock success confirmation, admin unlock/three filters/delete confirmation, and palette.

This build's CAD output directs users to review generated DWG on their paired CAD machine; there is no browser DWG preview modal to open. Offline mock does not prove that external preview.

Main capture names:
- command-center
- twin-heat-exchanger-detailed-
- twin-general-arrangement
- twin-shop-tank
- twin-site-tank
- module-Heat-Exchanger
- module-Shop-Tank
- module-Site-Tank
- jobs
- job-0
- job-0-tab-0
- job-0-agents
- job-0-tab-1
- job-0-tab-2
- job-0-tab-3
- job-1
- job-2
- job-3
- job-4
- job-4-tab-0
- job-4-agents
- job-4-tab-1
- job-4-tab-2
- job-4-tab-3
- job-5
- job-5-tab-0
- job-5-agents
- job-5-tab-1
- job-5-tab-2
- job-5-tab-3
- job-5-tab-4
- settings
- rotate-key
- admin-unlock
- admin-users
- admin-Waiting
- admin-Approved
- admin-Everyone
- palette

Supplemental capture names:
- ambient
- trend-table
- trend-chart
- agent-versions
- drawing-download
- settings
- preference-0
- preference-1
- preference-2
- preference-3
- preference-4
- rotate-key
- rotate-confirm
- admin-unlock
- admin-users
- admin-Waiting
- admin-Approved
- admin-Everyone
- admin-delete-confirm
- palette

Repeated workstation captures originally overwrote the same PNG name; comparison uses its final entry. Harness now names future captures uniquely. runtime.json and extras.json retain full text, canvas sizes, events and violations. comparison.json and extras-comparison.json retain pixel metrics. Reproduce from this worktree with sweep.mjs, extras.mjs, then compare.mjs (COMPARE_EXTRAS=1 for supplemental metrics).

## Final policy
Global enforced policy, unchanged:

default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; font-src 'self'; connect-src 'self' blob: https://*.trycloudflare.com http://localhost:5299; worker-src 'self' blob:; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'

Preview retains its existing SHA256 inline-script hash and data-font allowance. Other enforced headers: nosniff, Referrer-Policy, Permissions-Policy, HSTS, now X-Frame-Options DENY. Local HTTP cannot validate hosted HTTPS HSTS behavior.

## Validation and deviations
Typecheck passed; lint passed with warnings; final Vitest: 45 files, 357 tests passed. Temporary output passed the synthetic build-key sentinel scan. No secrets inspected. No commit, push, merge or deployment. No application source, landing, prototype or backend edits were made by this sweep; pre-existing changes were left alone.

Build deviation: initial npm run build -- --outDir forwarded the option to the compound script's final key guard, not Vite. Vite rebuilt ignored worktree dist before this was caught, violating the requested no-overwrite constraint. Previous dist content cannot be safely reconstructed. The actual tested artifact was subsequently built explicitly with npx vite build --outDir <TEMP>/console-csp-build and scanned separately. Package/source was not modified to work around npm argument routing.

Initial harness attempts encountered a selector quoting error and reused profiles. Corrected complete passes use fresh profiles and have no fatal entries. A header line-ending conversion caused one temporary security-test failure; restoring LF resolved it.

Limits: not all mobile/reduced-motion viewports, injected loading/empty/error screens, live backend endpoints, agent pairing, actual CAD generation, every viewer toolbar permutation, context-loss behavior or production hosting header precedence were exercised. No exact pixel-identity claim is made. The source policy needed no weakening for observed paths; real-mode/deployed-origin verification remains a release gate.
