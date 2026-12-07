import { IconRefresh, IconList, IconLock } from "../common/Icon";
import { API_MODE } from "../../api";
import type { AuthSession } from "../../utils/authSession";
import { useTheme } from "../../theme/useTheme";
import { Tooltip } from "../ui";
import { AccountMenu } from "./AccountMenu";
interface HeaderProps {
  title?: string; section?: string; onlineAgents?: number; mobileNavOpen?: boolean;
  onOpenPalette?: () => void; onOpenPreferences?: () => void;
  onRefresh: () => void; isRefreshing?: boolean; session?: AuthSession | null;
  onLogout?: () => void; onOpenMobileNav?: () => void; onOpenRotateKey?: () => void;
  isAdmin?: boolean; pendingRequests?: number; onOpenAdmin?: () => void;
}
export function Header({ title = "Command Center", section = "Workspace", onlineAgents,
  mobileNavOpen, onOpenPalette, onOpenPreferences, onRefresh, isRefreshing = false,
  session, onLogout, onOpenMobileNav, onOpenRotateKey, isAdmin = false,
  pendingRequests = 0, onOpenAdmin }: HeaderProps) {
  const { theme, setPreference } = useTheme();
  return <header className="console-header">
    <button type="button" className="mobile-menu-btn app-shell-button" onClick={onOpenMobileNav}
      aria-label="Open navigation" aria-expanded={mobileNavOpen}><IconList size={18}/></button>
    <div className="app-page-context"><div className="app-breadcrumb">MEGA / {section}</div><h1>{title}</h1></div>
    <div className="header-actions">
      <button className="app-palette-trigger app-shell-button" onClick={onOpenPalette} aria-label="Open command palette">
        <span>Find anything</span><kbd>{/Mac|iPhone|iPad/.test(navigator.platform) ? "⌘ K" : "Ctrl K"}</kbd></button>
      <Tooltip label={onlineAgents === undefined ? "Local Agent online status was not reported. Agent connectivity never confirms CAD is installed, running or ready." : `${onlineAgents} Local Agents report online. This reports agent connectivity only; it does not confirm CAD is installed, running or ready.`}>
        <button className="app-workstation app-shell-button" aria-label={onlineAgents === undefined ? "Workstation online status not reported" : `${onlineAgents} workstations online`}><span className="app-connectivity-dot"/>{onlineAgents ?? "Not reported"} <span>workstations</span></button></Tooltip>
      {session && isAdmin && onOpenAdmin && <button className="app-shell-button app-admin" onClick={onOpenAdmin}
        title="Review sign-up requests (asks for your password)" aria-label={`Admin requests, ${pendingRequests} pending`}>
        <IconLock size={16}/><span>Requests</span><b>{pendingRequests}</b></button>}
      <Tooltip label={`Switch to ${theme === "dark" ? "light" : "dark"} theme. System theme is available in Preferences.`}>
        <button className="app-shell-button app-theme-toggle" aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
          onClick={() => setPreference(theme === "dark" ? "light" : "dark")}>{theme === "dark" ? "☼" : "◐"}</button></Tooltip>
      <button className="app-shell-button app-refresh" onClick={onRefresh} disabled={isRefreshing} aria-label="Refresh job status from API" title="Refresh job status from API">
        <IconRefresh size={16} className={isRefreshing ? "animate-spin" : ""}/></button>
      {(session || onLogout) && <AccountMenu session={session} onLogout={onLogout} onOpenRotateKey={onOpenRotateKey}
        onOpenPreferences={onOpenPreferences} isAdmin={isAdmin} onOpenAdmin={onOpenAdmin}/>}
    </div><span className="app-api-mode">{API_MODE === "real" ? "API" : "MOCK"}</span>
  </header>;
}
