# P0 implementation report

Added scoped styles/tokens, external theme bootstrap, ThemeProvider/useTheme and portal scoping; shared UI components and dev-only gallery; presentation view models; account-scoped persistence; permanent regression tests; capture/metrics scripts and review evidence. Existing changes: `index.html` (one external script), `AppShell.tsx` (signed-in scope/provider/gallery), `scripts/security.test.ts` (CRLF-normalized assertion only). Engineering, API contracts/behavior, authentication, landing, headers and CSP remain untouched.

Baseline: 357 tests, 356 passed and one existing CRLF-sensitive security assertion failed. Final: **439/439 tests, 54 files passed**. Typecheck, lint, production build and production-key guard passed. Lint retains six existing warnings, none in P0 code. Regression tests cover selection/eligibility, completion, polling termination, retries, downloads, form payload construction, pairing HTTP arguments, deletion and filtering. Actual CAD/Local Agent hardware operations and every module/input permutation were not exercised; see VERIFICATION.md.

GPU: Intel Iris Xe / ANGLE D3D11; no browser exceptions or external requests. At 1440×900, original RGB **login MAE 0; landing MAE 0; signed-in mock app MAE 0**. Font-ready canvas redraw resolved an earlier capture timing difference. Five compact review PNGs are each below 400 KB. Gallery is excluded from production output.

Bundle delta: JS **+1.60 KB raw / +0.63 KB gzip**; CSS **+5.75 KB raw / +1.35 KB gzip**.

Unknown limitations: detail/GA/extra drawing defaults erase raw presence; agent defaults erase online/pairing evidence; session-only list fallback cannot be proven from returned arrays. Models preserve uncertainty; no API changes attempted. A separate sidecar/envelope proposal is documented in DATA_LIMITATIONS.md.

Ownership: exact, disjoint P1 shell, P2 Command Center, P3 Jobs and P4 integration allowlists; shared contracts frozen; new CSS stays under `src/styles/app/`. No push, merge, deploy or commit performed.
