/// <reference types="node" />
import { render, screen, fireEvent, act, cleanup } from '@testing-library/react';
import { afterEach, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { ThemeProvider } from './ThemeProvider';
import { useTheme } from './useTheme';
import { PortalScopes } from './PortalScopes';
afterEach(() => { cleanup(); localStorage.clear(); vi.unstubAllGlobals(); delete document.documentElement.dataset.appTheme; });
function State() { const c = useTheme(); return <><span>{c.theme}</span><button onClick={() => c.setPreference('system')}>System</button></>; }
it('resolves bootstrap preference before paint without changing styles/classes', () => {
    for (const pref of ['light', 'dark', 'system', 'invalid']) {
        const root = { dataset: {}, className: 'untouched', style: {} };
        runInNewContext(readFileSync('public/theme-bootstrap.js', 'utf8'), { localStorage: { getItem: () => pref }, document: { documentElement: root }, window: { matchMedia: () => ({ matches: true }) } });
        expect(root).toMatchObject({ className: 'untouched', style: {}, dataset: { appTheme: pref === 'light' ? 'light' : 'dark' } });
    }
});
it('bootstrap tolerates unavailable storage', () => { const root = { dataset: {} }; expect(() => runInNewContext(readFileSync('public/theme-bootstrap.js', 'utf8'), { localStorage: { getItem: () => { throw Error(); } }, document: { documentElement: root }, window: { matchMedia: () => ({ matches: false }) } })).not.toThrow(); expect(root.dataset).toEqual({ appTheme: 'light' }); });
it('system tracks OS changes live, persisted explicit preference wins, cleans listener', () => { const mq = { matches: false, addEventListener: vi.fn(), removeEventListener: vi.fn() }; vi.stubGlobal('matchMedia', () => mq); localStorage.setItem('mega:app-theme', 'dark'); const v = render(<ThemeProvider><State /></ThemeProvider>); expect(screen.getByText('dark')).toBeInTheDocument(); fireEvent.click(screen.getByRole('button')); expect(screen.getByText('light')).toBeInTheDocument(); mq.matches = true; act(() => mq.addEventListener.mock.calls.at(-1)![1]()); expect(screen.getByText('dark')).toBeInTheDocument(); v.unmount(); expect(mq.removeEventListener).toHaveBeenCalled(); });
it('scopes legacy body portals and removes scope on unmount', async () => { const v = render(<ThemeProvider><PortalScopes /></ThemeProvider>); const dialog = document.createElement('div'); dialog.setAttribute('role', 'dialog'); await act(async () => { document.body.append(dialog); }); expect(dialog).toHaveClass('mega-app'); expect(dialog.dataset.theme).toMatch(/light|dark/); v.unmount(); expect(dialog).not.toHaveClass('mega-app'); dialog.remove(); });
