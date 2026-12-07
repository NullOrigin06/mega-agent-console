# P0 ownership contract — 2026-12-03

All paths are repository relative. The integration owner lands P0 first, freezes its exported contracts, then accepts P1, P2 and P3 in that order before P4 verification. No package merges another package's branch. The owner alone authorizes merging or deployment. This worktree is not to be pushed, merged or deployed.

## Exact package allowlists

P1 may modify these existing files only:
- `src/components/layout/AppShell.tsx`
- `src/components/layout/Sidebar.tsx`
- `src/components/layout/Header.tsx`
- `src/components/layout/PipelineStatusRail.tsx`
- `src/components/common/CommandPalette.tsx`
- `src/components/common/CommandPalette.test.tsx`

P1 may create only `src/components/layout/AccountMenu.tsx`, `src/components/layout/PreferencesDialog.tsx`, `src/components/layout/shell.test.tsx`, `src/styles/app/shell.css`, `src/styles/app/preferences.css`.

P2 may modify these existing files only:
- `src/components/modules/ModulesHome.tsx`
- `src/components/modules/DurationTrendChart.tsx`

P2 may create only `src/components/modules/ModuleCard.tsx`, `src/components/modules/ReferenceArt.tsx`, `src/components/modules/TwinInspection.tsx`, `src/components/modules/CommandCenterAmbient.tsx`, `src/components/modules/command-center.test.tsx`, `src/styles/app/command-center.css`, `src/styles/app/module-art.css`. Ambient localisation belongs in the new wrapper: no changes to the shared ambient engine or controller. Disable Command Center Duty Field in the P2 presentation composition; preserve twin controls and suspension. Any necessary AppShell wiring is submitted to P1/P4 rather than edited by P2.

P3 may modify these existing files only:
- `src/components/jobs/JobList.tsx`
- `src/components/jobs/RunningJobPanel.tsx`

P3 may create only `src/components/jobs/JobRow.tsx`, `src/components/jobs/JobExpansion.tsx`, `src/components/jobs/JobFilters.tsx`, `src/components/jobs/JobsStatistics.tsx`, `src/components/jobs/jobs-dashboard.test.tsx`, `src/styles/app/jobs-dashboard.css`.

P4 may modify `src/App.tsx` ONLY for signed-in presentation composition/provenance plumbing, `src/styles/app/index.css` ONLY to add approved component stylesheet imports, `docs/REDESIGN_OWNERSHIP.md`, `docs/redesign-p0/REPORT.md`, and may create `src/__regression__/integration.test.tsx`, `scripts/redesign-integration.mjs`, `docs/redesign-integration/REPORT.md`. It resolves wiring requests by asking the owning package to update its own files. It cannot change shared contracts to make integration pass.

## Frozen after P0

`src/data/view/index.ts` (all model types/functions), `src/components/ui/index.tsx` (all exported props), `src/theme/ThemeProvider.tsx`, `src/theme/context.ts`, `src/theme/useTheme.ts`, `src/theme/PortalScopes.tsx`, `src/persistence/index.ts`, `public/theme-bootstrap.js`, `index.html`, every P0 test under `src/__regression__/`, `src/data/view/`, `src/theme/`, `src/persistence/`, `src/components/ui/`, and all existing `src/styles/app/*.css` except the import-only P4 exception above. `src/components/ui/Gallery.tsx` remains dev-only. Shared contract changes require a separate owner-reviewed P0 revision before consumers proceed.

## Forbidden for every package

All files outside the allowlists are read-only. In particular: `src/api/**`, `src/types/**`, `src/mocks/**`, `src/constants/**`, engineering validation/calculation code, `src/components/cad/**`, `src/ambient/**`, all workbooks and backend/desktop/Local Agent files. Existing `src/components/modules/ModuleWorkspace.tsx`, `TankWorkspace.tsx`, `useTankActivity.ts`, and all job views/editors other than the two P3 files remain frozen. Preserve generation eligibility, drawing selection, payloads, timestamps, URLs, polling and retry semantics.

Authentication and landing are forbidden: `src/components/auth/**`, `public/landing-next/**`, `public/handoff-bootstrap.js`, `src/main.tsx`, `src/utils/urlToken*`, `authSession*`, `authReason*`, `handoff*`, `src/api/authContract*`, authentication styles, `vercel.json`, `public/_headers`. No secrets, live production calls, CAD/DWG/BOM/Excel/nozzle/geometry/automation changes.

## CSS and disjointness verification

Every new component stylesheet lives in its own file under `src/styles/app/`, with selectors under `.mega-app[data-theme]` or `.mega-app` and app-prefixed classes/variables. Never edit `src/index.css`. Do not apply broad element resets to existing screens. Use theme-scoped portal wrappers for new overlays. Imported styles must not depend on import order to override legacy auth rules.

The existing-file lists above were checked against `rg --files src/components/layout src/components/modules src/components/jobs src/components/common`. P1, P2, P3 and P4 have no intersecting writable paths; no directory-wide wildcard grants exist. New file lists are also disjoint. This narrow contract intentionally excludes engineering views and workspace submission code even when their folder contains presentation files.


## P4 owner-authorized extension and final state (2026-12-05)

BUILD_P4.md authorizes App signed-in composition/provenance, AppShell, import-only app index CSS, docs/tests/scripts, and additive raw presence metadata in realApi.ts/engineering.ts. Continuation additionally authorizes integration.css/command-center.css and modules for the short-height fold fix only. This extension supersedes the narrower initial P4 map above; frozen auth/landing/engineering/backend/Local Agent and hosting headers remain untouched.

Continuation final code edits: integration.css compatibility/fold rules; additive adapter-invariance regression test; diagnostic capture/measurement scripts. P4 evidence is in docs/redesign-p4/REPORT.md, MEASUREMENTS.md and ADAPTER_AUDIT.md. Full suite 488 tests/60 files passes; public lock MAE 0; journey matches origin/main; zero recorded CSP violations. See report for measured versus subjective versus unverified scope, retained baseline failures, roster/fallback metadata and frozen-viewer follow-up. No push/merge/deploy; no commit attempted. Port 5454 test server is stopped at handoff.


## Pre-deployment audit fix authorization (2026-12-07)

The owner's direct audit-fix request supersedes the earlier narrow lists for the named Jobs/Command Center presentation consumers, typed CommandCenterAmbient, App observation/provenance, shared presentation bridge, optional agent fields in auth.ts and additive realApi roster evidence, tests/docs/scripts. Engineering/workflow defaults and logic remain frozen. Verification uses port 5470 only; no push/merge/deploy or commit requested.
