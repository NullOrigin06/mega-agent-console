import * as Menu from "@radix-ui/react-dropdown-menu";
import type { AuthSession } from "../../utils/authSession";
import { useTheme } from "../../theme/useTheme";
import { useAmbientBus } from "../ambient/useAmbientBus";
export function AccountMenu({ session, onOpenRotateKey, onOpenPreferences, isAdmin, onOpenAdmin, onLogout }: {
  session?: AuthSession | null; onOpenRotateKey?: () => void; onOpenPreferences?: () => void;
  isAdmin?: boolean; onOpenAdmin?: () => void; onLogout?: () => void;
}) {
  const { theme } = useTheme(); const { motionPref } = useAmbientBus();
  return <Menu.Root><Menu.Trigger asChild><button className="app-shell-button app-account-trigger"
    aria-label={`Account menu${session ? ` for ${session.email}` : ""}`}><span aria-hidden="true">{session?.email.slice(0, 2).toUpperCase() ?? "ME"}</span><span aria-hidden="true">⌄</span></button></Menu.Trigger>
    <Menu.Portal><div className="mega-app" data-theme={theme} data-motion={motionPref}>
      <Menu.Content className="app-account-menu" align="end" sideOffset={10} aria-label="Account actions">
        <Menu.Label className="app-account-label">{session?.email ?? "Account"}<small>{isAdmin ? "Administrator" : "Engineering workspace"}</small></Menu.Label>
        {session && <Menu.Item onSelect={onOpenRotateKey}>Rotate API key</Menu.Item>}
        <Menu.Item onSelect={onOpenPreferences}>Preferences</Menu.Item>
        {session && isAdmin && onOpenAdmin && <Menu.Item onSelect={onOpenAdmin}>Admin requests</Menu.Item>}
        {onLogout && <><Menu.Separator/><Menu.Item onSelect={onLogout}>Sign out</Menu.Item></>}
      </Menu.Content>
    </div></Menu.Portal>
  </Menu.Root>;
}
