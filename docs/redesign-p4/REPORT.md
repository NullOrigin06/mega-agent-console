# P4 integration and refinement report

Continuation of committed P4 wiring/evidence work (`618c158`). Frontend only; no push, merge, deploy, production calls or credential use. Synthetic mock session. Port 5454 only. No commit attempted; index-lock handling was not exercised.

## What changed

The existing commit wires Command Center resume/recent navigation, session label, roster, provenance, retry and job view models; Jobs receives loading/query evidence and retry; shell receives provenance. Optional raw-status-presence booleans distinguish omitted drawing status from explicit `not_generated`, without changing legacy defaults or generation readers. See [ADAPTER_AUDIT.md](ADAPTER_AUDIT.md).

Continuation adds height-scoped compatibility CSS in `src/styles/app/integration.css`. Populated module cards originally ended at y=785.48 and Open actions at y=771.48 in a 657px inner viewport. Hero/title block, reference-art height and card rhythm are now compact only below 801px at desktop widths. All three complete cards end at **641.48px**, actions at **630.48px**, in BOTH themes at 1366×768 and 1366×657. Measurement asserts three cards/actions and nonnegative top edges, not merely bottoms. At 1440×900+ original spacing is preserved.

Jobs heading/statistics/running band spacing is tighter at short desktop heights. Light legacy category headers, material tags, BOM totals, ready badges and agent-version notices now use readable scoped colors; failed-agent and delete labels are corrected. No engineering layout or behavior changed.

## MEASURED evidence by requirement

| Requirement | Evidence and actual result |
|---|---|
| A fold | `browser.json`, 4 theme/1366 cases, 3 cards/actions fully inside viewport, screenshots listed below. |
| B screens | Both themes: Command Center, Jobs; actual detail tabs Values, Specifications, BOM, Drawing and 3D; three workspaces; palette, account, preferences, rotate, delete, twin. Admin prompt/Waiting/Everyone in measurement run. The actual app has no standalone Agents tab: paired agents appear in Drawing. Active detail tab/panel text is recorded to prevent duplicate-tab false evidence. |
| C responsive | 28 page/theme/size cases (six requested sizes plus 1366×657); zero page overflow. Jobs canvas count 0 in every case. Mobile drawer expanded=true; Escape and both theme captures. Register uses existing mobile columns/internal responsive behavior; page remains 390px. |
| D contrast | Token text minima dark 5.24:1/light 4.84:1; focus minima 7.15:1/4.44:1. Rendered visible solid-background text audit: zero recorded failures after corrections. Gradient/image/canvas content skipped, not certified. |
| D keyboard/ARIA | `accessibility.json`: 20 sequential shell Tabs per theme; keyboard palette/preferences/delete Escape with returned focus; account Enter/Escape in `measurements.json`; sorting keyboard activation, one main, sort/expanded/live attributes recorded. Existing component suites cover dialogs, twin routes and focus behavior. Not a screen-reader usability certification. |
| D motion | OS reduce + Auto/On/Off, real production preferences, six captures; reduced modes and Off render zero frames. Off-screen/viewer/REAL hidden tab all zero new frames. |
| E performance | [MEASUREMENTS.md](MEASUREMENTS.md), `measurements.json`, `hidden.json`, `comparison.json`: real Iris Xe GPU; per-frame CPU, long tasks, pauses, 100/1000-row timing proxies, every main/lazy/shared bundle size and bootstrap samples. |
| F public lock | Lock tooling, origin/main production mock build, 1440×900: login **MAE 0**, signup **0**, landing hero **0**, zero changed RGB channels. Source auth/landing untouched. |
| F journey | Same supplied checker copied unmodified into ignored writable cache. origin/main **67 PASS / 4 FAIL**; P4 **67 PASS / 4 FAIL**, identical failed check names. Three cinematic-handoff evidence failures plus `finale 375 health` aborted request. No new failures. Verify-token POST interception artifact is documented by checker; verify passed in these runs. |
| F CSP | Exact headers from unchanged vercel.json on production mock build; securitypolicyviolation listeners before page scripts. Screen sweep **0**, motion/worker/admin run **0**. No external HTTP requests in signed-in sweep. Fonts, theme bootstrap, lazy viewers, workers and images loaded under that policy. |
| F gates | Final full suite **488/488, 60 files**; tsc, lint, production build/key guard exit 0. Lint has existing warnings, zero errors. `gates.json`, logs. Original generation boundary/download/jobs/polling/submission suites unchanged and green. |

## SUBJECTIVE review

Compared actual desktop Command Center/Jobs with approved hybrid `shots-final` light/dark previews and reviewed contact sheets plus key native captures. Retains engineering artwork, title strips, layered surfaces, restrained gold/copper and quiet register. Live fixture data and existing logo/copy differ from preview sample data. Rich 900px+ rhythm remains; short viewports deliberately trade illustration height for reachable module actions. Workspaces/viewers retain their established layout. Legacy 3D canvas remains a dark studio surface in light theme, with surrounding controls legible. Indexed PNGs preserve dimensions; visual evidence is quantized for compactness, not used for MAE.

## UNVERIFIED / limitations / follow-up

- Full AA across gradient, transparent overlay, canvas and every scrolled legacy row is not certified; solid-background samples and palette/focus measurements are documented precisely. No external assistive-technology session was run.
- Theme first-frame samples prove correct bootstrap DOM attributes before signed-in render. Compositor pixel ordering under cold/slow loading remains unverified.
- Large-row filter/scroll measurements are single browser scheduling proxies, not a service-level performance claim. QueryClient synthetic injection is browser-only.
- RealAPI jobs fallback can mask failed refreshes. Jobs success therefore stays unknown rather than falsely live. Raw roster absence/default evidence is also unavailable; P0 agentView conservatively says unknown, so known-online count in Command Center can differ from the shell's legacy adapted count. A raw transport/agent-evidence envelope needs separately authorized backend/adapter follow-up.
- Existing twin viewers retain their original autoplay policy; Motion preference controls localized Command Center rendering, not a rewrite of frozen viewer engines. Backend/CAD/Local Agent execution, real auth expiry delivery and production CSP at deployment were not invoked.
- One full run during concurrent browser work had an assertion failure in the untouched mock two-drawing lifecycle test (expected generating, observed undefined). The failure log is retained as `tests-transient.log`; focused recheck passed 17/17, and final full recheck passed 488/488; both are recorded separately. No mock implementation or frozen regression was edited.
- The four baseline journey failures remain unresolved because auth/landing are locked. Warnings from Three deprecation/shader precision remain in viewer captures. No errors in signed-in production sweep.

## Review resolutions

Fresh reviewer identified stale PNG cache reuse, missing drawer selector, empty action-array pass, persistent filter state, duplicated tab names and overbroad contrast/flash claims. Harness now reads current captures, asserts actual tab content/card count/top/bottom, uses correct drawer/filter/scroll selectors and resets search. Mislabeled old detail screenshots removed. Measurements distinguish DOM, CPU, GPU capability and skipped contrast surfaces.

## Screenshot index

All PNGs below are real production mock-app captures; adaptive 256-color PNG, native dimensions, each <300 KB. `command-*`/`jobs-*` cover both themes at 1920×1080, 1440×900, 1366×768, 1366×657, 1024×768, 768×1024, 390×844. Supplementary detail/workspace/dialog/twin/motion/drawer states use 1440×900 except mobile drawers. Raw lock images stay in ignored cache; MAE JSON is retained.

- [account-dark.png](account-dark.png) (55,765 bytes)
- [account-light.png](account-light.png) (54,083 bytes)
- [admin-everyone-dark.png](admin-everyone-dark.png) (53,198 bytes)
- [admin-everyone-light.png](admin-everyone-light.png) (53,221 bytes)
- [admin-prompt-dark.png](admin-prompt-dark.png) (34,261 bytes)
- [admin-prompt-light.png](admin-prompt-light.png) (33,222 bytes)
- [admin-users-dark.png](admin-users-dark.png) (44,543 bytes)
- [admin-users-light.png](admin-users-light.png) (44,307 bytes)
- [command-dark-1024x768.png](command-dark-1024x768.png) (62,234 bytes)
- [command-dark-1366x657.png](command-dark-1366x657.png) (60,668 bytes)
- [command-dark-1366x768.png](command-dark-1366x768.png) (67,262 bytes)
- [command-dark-1440x900.png](command-dark-1440x900.png) (88,841 bytes)
- [command-dark-1920x1080.png](command-dark-1920x1080.png) (120,491 bytes)
- [command-dark-390x844.png](command-dark-390x844.png) (36,963 bytes)
- [command-dark-768x1024.png](command-dark-768x1024.png) (72,512 bytes)
- [command-light-1024x768.png](command-light-1024x768.png) (62,930 bytes)
- [command-light-1366x657.png](command-light-1366x657.png) (59,732 bytes)
- [command-light-1366x768.png](command-light-1366x768.png) (66,653 bytes)
- [command-light-1440x900.png](command-light-1440x900.png) (86,287 bytes)
- [command-light-1920x1080.png](command-light-1920x1080.png) (120,630 bytes)
- [command-light-390x844.png](command-light-390x844.png) (36,942 bytes)
- [command-light-768x1024.png](command-light-768x1024.png) (74,086 bytes)
- [delete-dark.png](delete-dark.png) (53,943 bytes)
- [delete-light.png](delete-light.png) (53,754 bytes)
- [detail-3D-ViewInteractive-dark.png](detail-3D-ViewInteractive-dark.png) (77,827 bytes)
- [detail-3D-ViewInteractive-light.png](detail-3D-ViewInteractive-light.png) (73,761 bytes)
- [detail-Bill-of-Materials5-Items-dark.png](detail-Bill-of-Materials5-Items-dark.png) (56,712 bytes)
- [detail-Bill-of-Materials5-Items-light.png](detail-Bill-of-Materials5-Items-light.png) (54,055 bytes)
- [detail-CAD-Drawing-OutputReady-dark.png](detail-CAD-Drawing-OutputReady-dark.png) (65,243 bytes)
- [detail-CAD-Drawing-OutputReady-light.png](detail-CAD-Drawing-OutputReady-light.png) (63,357 bytes)
- [detail-Calculated-ValuesActual-vs-Estimated-dark.png](detail-Calculated-ValuesActual-vs-Estimated-dark.png) (58,814 bytes)
- [detail-Calculated-ValuesActual-vs-Estimated-light.png](detail-Calculated-ValuesActual-vs-Estimated-light.png) (54,722 bytes)
- [detail-Specifications-Nozzles2-Nozzles-dark.png](detail-Specifications-Nozzles2-Nozzles-dark.png) (63,108 bytes)
- [detail-Specifications-Nozzles2-Nozzles-light.png](detail-Specifications-Nozzles2-Nozzles-light.png) (60,657 bytes)
- [drawer-dark.png](drawer-dark.png) (16,992 bytes)
- [drawer-light.png](drawer-light.png) (13,376 bytes)
- [jobs-dark-1024x768.png](jobs-dark-1024x768.png) (29,409 bytes)
- [jobs-dark-1366x657.png](jobs-dark-1366x657.png) (39,881 bytes)
- [jobs-dark-1366x768.png](jobs-dark-1366x768.png) (48,446 bytes)
- [jobs-dark-1440x900.png](jobs-dark-1440x900.png) (54,410 bytes)
- [jobs-dark-1920x1080.png](jobs-dark-1920x1080.png) (68,793 bytes)
- [jobs-dark-390x844.png](jobs-dark-390x844.png) (19,411 bytes)
- [jobs-dark-768x1024.png](jobs-dark-768x1024.png) (39,738 bytes)
- [jobs-light-1024x768.png](jobs-light-1024x768.png) (28,817 bytes)
- [jobs-light-1366x657.png](jobs-light-1366x657.png) (37,288 bytes)
- [jobs-light-1366x768.png](jobs-light-1366x768.png) (45,325 bytes)
- [jobs-light-1440x900.png](jobs-light-1440x900.png) (50,677 bytes)
- [jobs-light-1920x1080.png](jobs-light-1920x1080.png) (64,635 bytes)
- [jobs-light-390x844.png](jobs-light-390x844.png) (19,090 bytes)
- [jobs-light-768x1024.png](jobs-light-768x1024.png) (39,052 bytes)
- [motion-normal-auto.png](motion-normal-auto.png) (90,943 bytes)
- [motion-normal-off.png](motion-normal-off.png) (86,795 bytes)
- [motion-normal-on.png](motion-normal-on.png) (90,594 bytes)
- [motion-reduced-auto.png](motion-reduced-auto.png) (86,641 bytes)
- [motion-reduced-off.png](motion-reduced-off.png) (86,891 bytes)
- [motion-reduced-on.png](motion-reduced-on.png) (86,968 bytes)
- [palette-dark.png](palette-dark.png) (44,517 bytes)
- [palette-light.png](palette-light.png) (44,586 bytes)
- [preferences-dark.png](preferences-dark.png) (58,618 bytes)
- [preferences-light.png](preferences-light.png) (56,434 bytes)
- [rotate-dark.png](rotate-dark.png) (39,346 bytes)
- [rotate-light.png](rotate-light.png) (38,411 bytes)
- [twin-dark.png](twin-dark.png) (82,569 bytes)
- [twin-light.png](twin-light.png) (77,697 bytes)
- [workspace-Heat-Exchanger-dark.png](workspace-Heat-Exchanger-dark.png) (52,080 bytes)
- [workspace-Heat-Exchanger-light.png](workspace-Heat-Exchanger-light.png) (49,474 bytes)
- [workspace-Shop-Tank-dark.png](workspace-Shop-Tank-dark.png) (55,876 bytes)
- [workspace-Shop-Tank-light.png](workspace-Shop-Tank-light.png) (54,157 bytes)
- [workspace-Site-Tank-dark.png](workspace-Site-Tank-dark.png) (59,541 bytes)
- [workspace-Site-Tank-light.png](workspace-Site-Tank-light.png) (59,092 bytes)

## Post-review fixes

Freshness presentation now uses locale hour/minute formatting, title-case human labels and explicit Sample data in mock mode. API wording follows confirmed provenance. Jobs network confirmation uses a successful HTTP resource entry during the list request, so a resolved client-session fallback alone cannot claim Live. Browsers that do not expose responseStatus remain Not confirmed. No adapter, polling interval or engineering behavior changed.

Command Center now receives the same online values as shell/rail/sidebar. Unknown online values render Not reported, including mixed rosters; regression covers 2/3 and unknown across all three surfaces. Existing adapter-defaulted false values remain indistinguishable from explicit false; raw API absence cannot be recovered by presentation code.

Production CSP sweep rerun: zero recorded violations, no page overflow. Additional 40 loading/empty/offline/stale/error cases cover Command Center and Jobs in both themes at 1440×900 and 1366×657 (`post-review-states.json`); no page overflow or CSP violations. Account/preferences recaptured by the production sweep. Native short-height populated Command Center and stale Jobs captures inspected; states are retained in ignored cache. PNGs refreshed/quantized below 300 KB.

Public lock comparison rerun against retained origin/main captures: login/signup/landing MAE 0. Unmodified journey checker: 70 PASS / 1 FAIL (`finale 375 health`, pre-existing aborted-request class); no new failed check names. Typecheck, production build/key guard and lint (warnings, zero errors) rerun. Full Vitest: 496/496 tests in 61 files; results are in `post-review-tests.log`. No commit/push/merge/deploy; no index lock attempted. Server stopped at handoff.
