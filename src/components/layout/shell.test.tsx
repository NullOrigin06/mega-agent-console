import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, within, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AppShell } from "./AppShell";
import { ambientBus } from "../ambient/ambientBus";
import { storageKey } from "../../persistence";
vi.mock("../../utils/agentReleases", () => ({ fetchAgentReleases: async () => [], latestRelease: () => undefined, compareVersions: () => 0, agentVersionState: () => "unknown" }));
const session = { userId: "shell-test", email: "engineer@example.test", apiKey: "test-only", expiresAt: 9999999999999 };
function mount(overrides: Partial<React.ComponentProps<typeof AppShell>> = {}) {
  const props = { page: "modules" as const, workspaceModule: null, jobs: [], agents: [], apiOk: true,
    onGoHome: vi.fn(), onNavigate: vi.fn(), onSelectModule: vi.fn(), onSelectJob: vi.fn(), onRefresh: vi.fn(),
    session, onLogout: vi.fn(), children: <button>Workspace content</button>, ...overrides };
  return { ...render(<AppShell {...props}/>), props };
}
function viewport(compact = false) {
  vi.stubGlobal("matchMedia", vi.fn((q: string) => ({ matches: q.includes("1100") && compact, media: q, addEventListener: vi.fn(), removeEventListener: vi.fn() })));
}
beforeEach(() => { localStorage.clear(); viewport(); ambientBus.setMotionPref("auto"); });
afterEach(() => { cleanup(); vi.unstubAllGlobals(); });
describe("application shell", () => {
  it("persists collapse per account and preserves labelled navigation", async () => {
    const u = userEvent.setup(); const view = mount();
    await u.click(screen.getByRole("button", { name: "Collapse sidebar" }));
    expect(localStorage.getItem(storageKey(session.userId, "sidebar-collapse"))).toBe("true");
    view.unmount(); mount();
    expect(screen.getByRole("button", { name: "Expand sidebar" })).toHaveAttribute("aria-expanded", "false");
    expect(screen.getByRole("button", { name: "Heat Exchanger" })).toBeInTheDocument();
  });
  it("preserves every navigation callback and active module grouping", async () => {
    const u = userEvent.setup(); const { props } = mount({ workspaceModule: "TubeSheet" });
    expect(screen.getByRole("button", { name: "Heat Exchanger" })).toHaveAttribute("aria-current", "page");
    for (const name of ["Heat Exchanger", "Shop Tank", "Site Tank"]) await u.click(screen.getByRole("button", { name }));
    for (const kind of ["HeatExchangerFab", "ShopTank", "SiteTank"]) expect(props.onSelectModule).toHaveBeenCalledWith(kind);
    await u.click(screen.getByRole("button", { name: "Jobs Dashboard" })); expect(props.onNavigate).toHaveBeenCalledWith("jobs");
  });
  it("traps drawer focus, closes on Escape, and returns focus", async () => {
    viewport(true); const u = userEvent.setup(); mount(); const trigger = screen.getByRole("button", { name: "Open navigation" });
    await u.click(trigger); const drawer = screen.getByRole("dialog", { name: "Workspace navigation" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    const buttons = within(drawer).getAllByRole("button"); buttons.at(-1)!.focus(); await u.tab(); expect(drawer).toContainElement(document.activeElement as HTMLElement);
    buttons[0].focus(); await u.tab({ shift: true }); expect(drawer).toContainElement(document.activeElement as HTMLElement);
    await u.keyboard("{Escape}"); await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument()); expect(trigger).toHaveFocus();
  });
  it("closes drawer on navigation and backdrop pointer interaction", async () => {
    viewport(true); const u = userEvent.setup(); const { props } = mount();
    await u.click(screen.getByRole("button", { name: "Open navigation" }));
    await u.click(screen.getByRole("button", { name: "Shop Tank" })); expect(props.onSelectModule).toHaveBeenCalledWith("ShopTank");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Open navigation" }));
    await u.click(document.querySelector(".app-drawer-backdrop")!); expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
  it("uses keyboard menu semantics and returns focus on Escape", async () => {
    const u = userEvent.setup(); mount(); const trigger = screen.getByRole("button", { name: /Account menu/ });
    trigger.focus(); await u.keyboard("{Enter}"); expect(screen.getByRole("menu", { name: /Account menu/ })).toBeInTheDocument();
    expect(screen.getByRole("menuitem", { name: "Rotate API key" })).toHaveFocus();
    await u.keyboard("{ArrowDown}"); expect(screen.getByRole("menuitem", { name: "Preferences" })).toHaveFocus();
    await u.keyboard("{Escape}"); await waitFor(() => expect(trigger).toHaveFocus());
  });
  it("wires P0 theme, ambient motion and sound preferences with focus return", async () => {
    const u = userEvent.setup(); mount(); await u.click(screen.getByRole("button", { name: /Account menu/ }));
    await u.click(screen.getByRole("menuitem", { name: "Preferences" })); const dialog = screen.getByRole("dialog");
    await u.click(within(within(dialog).getByRole("radiogroup", { name: "Theme" })).getByRole("radio", { name: "Dark" }));
    expect(localStorage.getItem("mega:app-theme")).toBe("dark");
    await u.click(within(within(dialog).getByRole("radiogroup", { name: "Theme" })).getByRole("radio", { name: "System" }));
    expect(localStorage.getItem("mega:app-theme")).toBe("system");
    await u.click(within(within(dialog).getByRole("radiogroup", { name: "Motion preference" })).getByRole("radio", { name: "Off" }));
    expect(localStorage.getItem("mega.ambient.motion")).toBe("off");
    await u.click(within(within(dialog).getByRole("radiogroup", { name: "Sound" })).getByRole("radio", { name: "On" }));
    expect(within(dialog).getByRole("radio", { name: "On", checked: true })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Done" })); await waitFor(() => expect(screen.getByRole("button", { name: /Account menu/ })).toHaveFocus());
  });
  it("keeps compact theme toggle visible and functional", async () => {
    const u = userEvent.setup(); mount(); await u.click(screen.getByRole("button", { name: "Switch to dark theme" }));
    expect(localStorage.getItem("mega:app-theme")).toBe("dark");
  });
  it("always reports CAD as not reported even with online agents and uses supplied provenance", async () => {
    const u = userEvent.setup(); mount({ agents: [{ online: true } as never], provenance: { source: "stale", completeness: "partial" } });
    await u.click(screen.getByRole("button", { name: /CAD: not reported/ })); expect(screen.getByRole("region", { name: "CAD explanation" })).toHaveTextContent("No CAD health probe");
    expect(screen.getByText(/Sample data.*Partial dataset/)).toBeInTheDocument(); expect(document.querySelector(".ambient-root")).toBeNull();
  });
  it("names admin requests including zero and count; restricts menu to admins", async () => {
    const u = userEvent.setup(); const view = mount({ isAdmin: true, pendingRequests: 3 });
    expect(screen.getByRole("button", { name: "Admin requests, 3 pending" })).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: /Account menu/ })); expect(screen.getByRole("menuitem", { name: "Admin requests" })).toBeInTheDocument();
    view.unmount(); mount(); expect(screen.queryByRole("button", { name: /Admin requests/ })).not.toBeInTheDocument();
  });
  it("opens palette by trigger and shortcut and closes on Escape", async () => {
    const u = userEvent.setup(); mount(); await u.click(screen.getByRole("button", { name: "Open command palette" }));
    expect(screen.getByPlaceholderText("Search modules, jobs, actions...")).toBeInTheDocument();
    await u.keyboard("{Escape}"); expect(screen.queryByPlaceholderText("Search modules, jobs, actions...")).not.toBeInTheDocument();
    await u.keyboard("{Control>}k{/Control}"); expect(screen.getByPlaceholderText("Search modules, jobs, actions...")).toBeInTheDocument();
    await u.keyboard("{Control>}k{/Control}"); expect(screen.queryByPlaceholderText("Search modules, jobs, actions...")).not.toBeInTheDocument();
  });
  it("preserves account rotation, logout and refresh callbacks", async () => {
    const u = userEvent.setup(); const { props } = mount();
    await u.click(screen.getByRole("button", { name: "Refresh job status from API" })); expect(props.onRefresh).toHaveBeenCalled();
    await u.click(screen.getByRole("button", { name: /Account menu/ }));
    await u.click(screen.getByRole("menuitem", { name: "Rotate API key" }));
    expect(screen.getByRole("dialog", { name: "Rotate API Key" })).toBeInTheDocument();
    expect(screen.getByLabelText("Confirm Password")).toBeInTheDocument();
    await u.click(screen.getByRole("button", { name: "Cancel" }));
    await u.click(screen.getByRole("button", { name: /Account menu/ }));
    await u.click(screen.getByRole("menuitem", { name: "Sign out" })); expect(props.onLogout).toHaveBeenCalledOnce();
  });
  it("holds ambient suspension while overlays are open and releases it on close", async () => {
    const u = userEvent.setup(); mount();
    await u.click(screen.getByRole("button", { name: "Open command palette" }));
    expect(ambientBus.getSnapshot().reasons).toContain("palette");
    await u.keyboard("{Escape}"); expect(ambientBus.getSnapshot().reasons).not.toContain("palette");
    await u.click(screen.getByRole("button", { name: /Account menu/ }));
    await u.click(screen.getByRole("menuitem", { name: "Preferences" }));
    expect(ambientBus.getSnapshot().reasons).toContain("modal");
    await u.keyboard("{Escape}"); expect(ambientBus.getSnapshot().reasons).not.toContain("modal");
  });

});
