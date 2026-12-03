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
import { AmbientBackground } from "../ambient/AmbientBackground";
import { JobStreamBackground } from "../ambient/JobStreamBackground";
import { useAmbientSuspend } from "../ambient/useAmbientBus";
import { useSoundCues } from "../ambient/useSoundCues";

type Page = "modules" | "jobs";

interface AppShellProps {
  page: Page;
  workspaceModule: ModuleKind | null;
  /** Module of the job open in Job detail, when that job is running (ambient glow). */
  detailModule?: ModuleKind | null;
  /** True only on the Jobs Dashboard list - the one page with the job-stream background. */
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
  const [collapsed, setCollapsed] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [showRotateKey, setShowRotateKey] = useState(false);
  const [showAdmin, setShowAdmin] = useState(false);
  const [paletteOpen, setPaletteOpen] = useState(false);

  // The palette and modals blur what's behind them - hold the ambient
  // background on a static frame while they're open instead of re-blurring
  // a moving one every frame.
  useAmbientSuspend("palette", paletteOpen);
  useAmbientSuspend("modal", (showRotateKey || showAdmin) && Boolean(session));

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
    online: agents.filter((a) => a.online).length,
    total: agents.length,
    version: onlineVersions.sort(compareVersions)[0],
    latest: latestAgentVersion,
  };

  // Below the sidebar's mobile breakpoint it's off-canvas by default (see
  // index.css's `@media (max-width: 900px)` rule) - any navigation there
  // should also close it again, same as a click on the backdrop.
  const closeMobileNav = () => setMobileNavOpen(false);

  if (Gallery && new URLSearchParams(location.search).has("ui-gallery")) return <Tooltip.Provider><PortalScopes/><div className="mega-app" data-theme={theme} data-motion={motionPref}><Suspense fallback={null}><Gallery/></Suspense></div></Tooltip.Provider>;

  return (
    <Tooltip.Provider delayDuration={300}>
      <PortalScopes/>
      <div className="mega-app" data-theme={theme} data-motion={motionPref}>
      <div className="app-shell">
        <AmbientBackground
          page={page}
          workspaceModule={workspaceModule}
          detailModule={detailModule}
          jobs={jobs}
          agents={agents}
          apiOk={apiOk}
        />
        {jobsDashboard && <JobStreamBackground jobs={jobs} apiOk={apiOk} />}
        <Sidebar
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
          collapsed={collapsed}
          onToggleCollapsed={() => setCollapsed((c) => !c)}
          agentSummary={agentSummary}
          mobileOpen={mobileNavOpen}
        />
        {mobileNavOpen && (
          <div className="sidebar-backdrop" onClick={closeMobileNav} aria-hidden="true" />
        )}
        <div className="app-shell-body">
          <Header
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
          <PipelineStatusRail jobs={jobs} agents={agents} apiOk={apiOk} />
          <main className="main-content">{children}</main>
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
