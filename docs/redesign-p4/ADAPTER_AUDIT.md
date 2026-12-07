# P4 additive drawing-status adapter audit

Scope: `JobSummary`, `JobDetail` and `extraDrawings` consumers under `src`. Search: `rg -l "JobSummary|JobDetail|drawingStatus|gaDrawingStatus|extraDrawings" src`. Inventory below includes tests and producers as well as runtime consumers.

## Additive-only proof (MEASURED / SOURCE)

`git diff origin/main -- src/api/realApi.ts src/types/engineering.ts` adds optional boolean presence metadata only. Existing property values, default `not_generated`, URLs, errors, selection, POST bodies, fetch methods, retry, polling and agent communication functions are unchanged. `Object.hasOwn` means presence, including a present null; it does not claim a valid status. Missing evidence fields remain compatible with mock fixtures and old callers. List results retain their raw legacy fields, whereas detail continues its old normalization. Client-created failed rows explicitly report no raw evidence.

`App.presentationJobView` alone translates false flags into omitted raw evidence for frozen `jobView`. Unknown becomes “Not reported” in Command Center/Jobs presentation. Existing JobDetailView keeps its original status semantics; this is intentional to preserve generation workflows. No frozen view-model contract was changed.

`adapter-evidence.test.ts` covers absent/present list/detail/extra flags. `adapter-invariance.test.ts` proves serialized legacy detail defaults match across absent/explicit default payloads and serialized list fields remain byte-identical to EACH corresponding raw payload (absence and explicit status were already different before P4). It exercises both evidence cases for eligibility, selection, retry request bodies, submission bodies, agent lookup and failed download endpoints. The original boundary, download, jobs, polling and submission suites are untouched and run in the full gate. Existing success-download test verifies file naming, authenticated fetch and blob revocation. No real backend, Local Agent or generation engine was invoked.

## Consumer disposition

All existing generation readers still read the original status/URL fields. Type additions do not enter serialized submission bodies: request builders enumerate the same request values as before. CAD/ambient consumers receive the same original job properties. Only the signed-in composition reads the optional flags. Source review plus unchanged workflow suites establish preservation; this is not exhaustive backend output equivalence testing.

| Consumer | Audit disposition |
|---|---|
| `src/App.tsx` | Presentation bridge reads optional presence flags; query wiring only. |
| `src/api/realApi.ts` | Producer: additive flags; original fields and request builders preserved. |
| `src/mocks/api.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/data/view/index.ts` | Frozen raw-evidence projection; no source changes. |
| `src/mocks/api.ts` | Unchanged synthetic producer; optional metadata permits existing fixtures. |
| `src/api/index.ts` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/data/view/index.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/mocks/fixtures.ts` | Unchanged synthetic producer; optional metadata permits existing fixtures. |
| `src/__regression__/boundary.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/__regression__/adapter-invariance.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/__regression__/adapter-evidence.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/__regression__/submission.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/__regression__/jobs.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/types/engineering.ts` | Optional type additions only; no required field changed. |
| `src/__regression__/integration.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/modules/useTankActivity.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/ambient/AmbientBackground.tsx` | Unchanged activity/motion reader; original job semantics. |
| `src/components/modules/TwinInspection.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/modules/TankWorkspace.tsx` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/ambient/ambientController.ts` | Unchanged activity/motion reader; original job semantics. |
| `src/components/modules/command-center.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/ambient/JobStreamBackground.tsx` | Unchanged activity/motion reader; original job semantics. |
| `src/components/ambient/jobStream.ts` | Unchanged activity/motion reader; original job semantics. |
| `src/components/modules/ModuleWorkspace.tsx` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/modules/ModulesHome.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/ambient/useAmbientSignals.ts` | Unchanged activity/motion reader; original job semantics. |
| `src/components/modules/ModuleCard.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/ambient/useSoundCues.ts` | Unchanged activity/motion reader; original job semantics. |
| `src/components/modules/DurationTrendChart.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/ambient/__tests__/AmbientBackground.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/layout/AppShell.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/layout/PipelineStatusRail.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/ambient/__tests__/ambientController.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/common/CommandPalette.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/ambient/__tests__/useAmbientSignals.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/ambient/__tests__/useSoundCues.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/jobs/DrawingView.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/common/CommandPalette.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/jobs/EngineeringDataView.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/EngineeringDataView.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/jobs/JobDetailView.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/JobExpansion.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/JobList.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/JobRow.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/jobs-dashboard.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/jobs/JobsStatistics.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/jobs/RunningJobPanel.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/cad/gaSpec.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/jobs/TankDataViews.test.tsx` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |
| `src/components/jobs/TankDataViews.tsx` | Presentation reader; original job fields retained; no metadata-driven generation behavior. |
| `src/components/cad/useGaTwinSpec.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/cad/useTankTwinSpec.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/cad/useTwinVesselSpec.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/cad/vesselSpec.ts` | Engineering/workflow reader; unchanged source, original status/URL semantics. |
| `src/components/cad/__tests__/gaSpec.test.ts` | Coverage consumer; original generation regression suites unchanged; P4 tests additive. |

## Provenance limitation

`realApi.listJobs` can resolve client-session rows after a failed HTTP/network request, hiding failure from React Query. P4 deliberately cannot label a jobs-query success “live”: it passes `canConfirmNetwork=false`. Observation timestamps describe cache observations only. Refresh errors visible to Query retain cached/stale/error taxonomy. A transport result envelope would be required to distinguish an unreported fallback from a genuine success; backend/adapter follow-up outside this additive authorization. Protected-call 401 handling remains unchanged.


## Pre-deployment audit: agent presence and presentation consumers

Owner-authorized addition (2026-12-07): `PairedAgentInfo` in `src/types/auth.ts` adds only optional `onlineReported` and `pairedAtReported` booleans. `realApi.listAgents` sets them with `Object.hasOwn` for online/isOnline and pairedAt/registeredAt respectively, with usable-value guards (boolean connectivity and a non-null pairing value). Explicit null cannot turn a normalized fallback into a reported fact. Existing online=false and pairedAt=now defaults, aliases, name/version mapping, pairing requests and refresh intervals are unchanged. No new agent requests occur.

`src/data/presentation.ts` bridges these flags to frozen `agentView`; App uses it only for Command Center workstations. Missing online is unknown/“Not reported”, including the title-block count, while explicit false/true remain offline/online. Missing pairedAt does not become a reported pairing date. Legacy shell/rail/sidebar `rosterSummary`, DrawingView selection/generation, AgentPairingPanel, ambient signals/controller and mock API continue reading the original normalized fields. Thus legacy online counts and pairing behavior remain unchanged; they intentionally differ from the evidence-aware Command Center count when evidence is absent.

Agent consumer audit: `src/api/index.ts` forwards list/pair/unpair; `src/types/engineering.ts` re-exports the auth type; `src/mocks/api.ts` produces explicit mock roster values; App owns the existing agents query; AppShell/Sidebar/PipelineStatusRail read the existing roster summary and version; DrawingView/AgentPairingPanel read online/pairedAt for existing selection and display; JobList forwards the roster to RunningJobPanel (which does not infer readiness); AmbientBackground/ambientController/useAmbientSignals consume the original normalized roster. None reads the additive evidence except the new presentation bridge. Existing P0 boundary, pairing, polling and workflow tests remain green.

Drawing presentation audit: JobRow, JobExpansion (primary, GA, TS and BF), JobList filtering/sorting, ModuleCard latest/strips, ModulesHome recent/aggregate strips, and App's jobViews now all use `presentationJobView`. The helper moved out of App to avoid component-to-App circular imports; its App export is retained for existing regression consumers. Frozen P0 `jobView` and all generation readers remain untouched. The previous raw-roster limitation described in the report is superseded by this authorized additive evidence.
