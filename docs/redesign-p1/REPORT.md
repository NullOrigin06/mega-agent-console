P1 delivers the themed MEGA shell, approved navigation/icons, animated selection, account-scoped persistent collapse, modal responsive drawer, contextual header, palette trigger, account menu and preferences. Full-page ambient mounts are removed; sound, motion and overlay suspension retain the existing bus. CAD always says “not reported”.

Preserved: all navigation/home callbacks, module grouping, agent counts/version guidance, refresh, every palette command, Ctrl/Cmd+K, unchanged RotateKeyModal/session callback, administrator gating/modal flow and sign-out. Twelve shell tests cover persistence, navigation, drawer trapping/backdrop/Escape, menu keyboard/focus return, theme/motion/sound, CAD/provenance, admin count naming, account actions, palette toggling and suspension. CommandPalette tests pass.

Validation: typecheck, production build and all 451 tests across 55 files pass, including P0 regressions. Lint passes with six existing warnings outside P1. Inspected real Intel Iris Xe GPU screenshots cover all six required sizes in both themes; PNGs are below 400 KB. No page overflow remains. Shell text contrast: dark muted 5.38:1, light muted 5.69:1, active dark 6.10:1, active light 12.10:1.

Scoped shell.css compatibility: legacy palette aliases; light chart labels/status badges/running banner; portalled account dialog placement/surfaces/inputs; mobile twin teaser sizing. Workspaces, job detail and rotation dialogs were inspected in both themes.

P4: supply query evidence through optional AppShell.provenance; absent evidence stays unknown. Optional pageTitle supports finer context. No frozen-contract changes requested. P2/P3 content remains unchanged. Preview deviations: retained logo and refresh. Nothing pushed, merged or deployed; server stopped.
