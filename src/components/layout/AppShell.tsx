import { rosterSummary } from './PresentationStatus';
import {useAmbientBus} from "../ambient/useAmbientBus";
import { PortalScopes } from "../../theme/PortalScopes";
import { ThemeProvider } from "../../theme/ThemeProvider";
import {useTheme} from "../../theme/useTheme";
import { lazy, Suspense } from "react";
const Gallery = import.meta.env.DEV ? lazy(() => import("../ui/Gallery")) : null;
import { useEffect, useState, type ReactNode } from "react";
import * as Tooltip from "@radix-ui/react-tooltip";
import type { JobSummary, ModuleKind } from "../../types/engineering";
import type { PairedAgentInfo } from "../../api";
import type { AuthSession } from "../../utils/authSession";
import { Sidebar } from "./Sidebar";
import { compareVersions, fetchAgentReleases, latestRelease } from "../../utils/agentReleases";
import { Header } from "./Header";
import { PipelineStatusRail } from "./PipelineStatusRail";
import { CommandPalette } from "../common/CommandPalette";
import { RotateKeyModal } from "../auth/RotateKeyModal";
import { AdminRequestsModal } from "../admin/AdminRequestsModal";
import * as Drawer from "@radix-ui/react-dialog";
import { useSidebarCollapse } from "../../persistence";
import type { DataProvenance } from "../../data/view";
import { PreferencesDialog } from "./PreferencesDialog";
import "../../styles/app/shell.css";

import { useAmbientSuspend } from "../ambient/useAmbientBus";
import { useSoundCues } from "../ambient/useSoundCues";

type Page = "modules" | "jobs";

interface AppShellProps {
  page: Page;
  pageTitle?: string;
  provenance?: DataProvenance;
  agentsReported?: boolean;
  workspaceModule: ModuleKind | null;
  /** Module of a running job detail; retained in the sound page key. */
  detailModule?: ModuleKind | null;
  /** True only on the Jobs Dashboard list; distinguishes its header from job detail. */
  jobsDashboard?: boolean;
  jobs: JobSummary[];
  agents: PairedAgentInfo[];
  apiOk: boolean;
  onGoHome: () => void;
  onNavigate: (page: Page) => void;
  onSelectModule: (module: ModuleKind) => void;
  onSelectJob: (jobId: string) => void;
  onRefresh: () => void;
  isRefreshing?: boolean;
  session?: AuthSession | null;
  onLogout?: () => void;
  onSessionUpdate?: (session: AuthSession) => void;
  /** Administrators get a Requests button that opens admin mode. */
  isAdmin?: boolean;
  pendingRequests?: number;
  children: ReactNode;
}

function AppShellContent({
  page,
  pageTitle,
  provenance,
  agentsReported = true,
  workspaceModule,
  detailModule = null,
  jobsDashboard = false,
  jobs,
  agents,
  apiOk,
  onGoHome,
  onNavigate,
  onSelectModule,
  onSelectJob,
  onRefresh,
  isRefreshing,
  session,
  onLogout,
  onSessionUpdate,
  isAdmin = false,
  pendingRequests = 0,
  children,
}: AppShellProps) {
  const { theme } = useTheme();
  const { motionPref } = useAmbientBus();
  const [collapsed, setCollapsed] = useSidebarCollapse(session?.userId ?? "workspace");
  const [compact, setCompact] = useState(() => window.matchMedia?.("(max-width: 1100px)").matches ?? false);
  const [preferencesOpen, setPreferencesOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia?.("(max-width: 1100px)");
    const update = () => { setCompact(mq?.matches ?? false); setMobileNavOpen(false); };
    mq?.addEventListener("change", update);
    return () => mq?.removeEventListener("change", update);
  }, []);
  const [showRotateKey, setShowRotateKey] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // The palette and modals blur what's behind them - hold the ambient
  // background on a static frame while they're open instead of re-blurring
  // a moving one every frame.
  useAmbientSuspend("palette", paletteOpen);
  useAmbientSuspend("modal", preferencesOpen || mobileNavOpen || ((showRotateKey || showAdmin) && Boolean(session)));

  // Optional UI sounds (off by default; silent while ambient motion is paused).
  useSoundCues({ pageKey: `${page}|${jobsDashboard}|${workspaceModule ?? ""}|${detailModule ?? ""}`, jobs });

  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setPaletteOpen((o) => !o);
      }
    };
    document.addEventListener("keydown", handler);
    return () => document.removeEventListener("keydown", handler);
  }, []);

  const [latestAgentVersion, setLatestAgentVersion] = useState<string | undefined>();
  useEffect(() => {
    let alive = true;
    void fetchAgentReleases().then((r) => alive && setLatestAgentVersion(latestRelease(r)?.version));
    return () => {
      alive = false;
    };
  }, []);

  // The version to show is that of the oldest online agent that reports one: that is the one that may be missing something.
  const onlineVersions = agents.filter((a) => a.online && a.version).map((a) => a.version as string);
  const agentSummary = {
    online: agentsReported ? rosterSummary(agents).online : undefined,
    total: agents.length,
    version: onlineVersions.sort(compareVersions)[0],
    latest: latestAgentVersion,
  };

  // Navigation closes the modal drawer; desktop collapse persists independently.
  const closeMobileNav = () => setMobileNavOpen(false);

  const sidebar = (<Sidebar
          page={page}
          workspaceModule={workspaceModule}
          onGoHome={() => {
            onGoHome();
            closeMobileNav();
          }}
          onNavigate={(p) => {
            onNavigate(p);
            closeMobileNav();
          }}
          onSelectModule={(m) => {
            onSelectModule(m);
            closeMobileNav();
          }}
          collapsed={compact ? false : collapsed}
          onToggleCollapsed={() => setCollapsed((c) => !c)}
          agentSummary={agentSummary}
          mobileOpen={mobileNavOpen}
          onClose={compact ? closeMobileNav : undefined}
        />);

  if (Gallery && new URLSearchParams(location.search).has("ui-gallery")) return <Tooltip.Provider><PortalScopes/><div className="mega-app" data-theme={theme} data-motion={motionPref}><Suspense fallback={null}><Gallery/></Suspense></div></Tooltip.Provider>;

  return (
    <Tooltip.Provider delayDuration={300}>
      <PortalScopes/>
      <div className="mega-app" data-theme={theme} data-motion={motionPref}>
      <a className="app-skip" href="#app-main">Skip to content</a>
      <div className="app-shell">
        {!compact && sidebar}
        {compact && <Drawer.Root open={mobileNavOpen} onOpenChange={setMobileNavOpen}>
          <Drawer.Portal><div className="mega-app app-drawer-scope" data-theme={theme} data-motion={motionPref}>
            <Drawer.Overlay className="app-drawer-backdrop" />
            <Drawer.Content className="app-drawer" aria-describedby={undefined} onCloseAutoFocus={e => { e.preventDefault(); document.querySelector<HTMLButtonElement>(".mobile-menu-btn")?.focus(); }}>
              <Drawer.Title className="app-sr-only">Workspace navigation</Drawer.Title>
              {sidebar}
            </Drawer.Content>
          </div></Drawer.Portal>
        </Drawer.Root>}
        <div className="app-shell-body">
          <Header
            title={pageTitle ?? (workspaceModule ? ({ GeneralArrangement: "General Arrangement", HeatExchangerFab: "Heat Exchanger", ShopTank: "Shop Tank", SiteTank: "Site Tank", TubeSheet: "Tube Sheet", BonnetFlange: "Bonnet Flange" }[workspaceModule]) : page === "jobs" ? (jobsDashboard ? "Jobs Dashboard" : "Job detail") : "Command Center")}
            section={workspaceModule ? "Engineering" : page === "jobs" ? "Operations" : "Workspace"}
            onlineAgents={agentSummary.online}
            mobileNavOpen={mobileNavOpen}
            onOpenPalette={() => setPaletteOpen(true)}
            onOpenPreferences={() => setPreferencesOpen(true)}
            session={session}
            onLogout={onLogout}
            onRefresh={onRefresh}
            isRefreshing={isRefreshing}
            onOpenMobileNav={() => setMobileNavOpen(true)}
            onOpenRotateKey={() => setShowRotateKey(true)}
            isAdmin={isAdmin}
            pendingRequests={pendingRequests}
            onOpenAdmin={() => setShowAdmin(true)}
          />
          <PipelineStatusRail agentsReported={agentsReported} jobs={jobs} agents={agents} apiOk={apiOk} provenance={provenance} />
          <main id="app-main" tabIndex={-1} className="main-content">{children}</main>
        </div>
      </div>

      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        onNavigate={onNavigate}
        onSelectModule={onSelectModule}
        onSelectJob={onSelectJob}
        onRefresh={onRefresh}
        onOpenRotateKey={() => setShowRotateKey(true)}
        onLogout={onLogout}
        jobs={jobs}
      />

      <PreferencesDialog open={preferencesOpen} onOpenChange={setPreferencesOpen} />

      {showAdmin && session && isAdmin && <AdminRequestsModal onClose={() => setShowAdmin(false)} />}

      {showRotateKey && session && (
        <RotateKeyModal
          session={session}
          onClose={() => setShowRotateKey(false)}
          onKeyRotated={(updated) => onSessionUpdate?.(updated)}
        />
      )}
      </div>
    </Tooltip.Provider>
  );
}

export function AppShell(props: AppShellProps) { return <ThemeProvider><AppShellContent {...props} /></ThemeProvider>; }
