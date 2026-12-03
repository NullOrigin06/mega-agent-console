import { Context, type ThemePreference, type AppTheme } from './context';
import { useTheme } from './useTheme';
export type { ThemePreference, AppTheme } from './context';
import { useState, useLayoutEffect, type ReactNode } from 'react';
import '../styles/app/index.css';
export function ThemeProvider({ children }: {
    children: ReactNode;
}) {
    const [preference, setPref] = useState<ThemePreference>(() => {
        try {
            const p = localStorage.getItem('mega:app-theme');
            if (p === 'dark' || p === 'light')
                return p;
        }
        catch { }
        return 'system';
    });
    const [theme, setTheme] = useState<AppTheme>(() => document.documentElement.dataset.appTheme === 'light' ? 'light' : 'dark');
    useLayoutEffect(() => { const mq = window.matchMedia?.('(prefers-color-scheme: dark)'); const update = () => { const next = preference === 'system' ? (mq?.matches ? 'dark' : 'light') : preference; document.documentElement.dataset.appTheme = next; setTheme(next); }; update(); mq?.addEventListener('change', update); return () => mq?.removeEventListener('change', update); }, [preference]);
    const setPreference = (p: ThemePreference) => {
        setPref(p);
        try {
            localStorage.setItem('mega:app-theme', p);
        }
        catch { }
    };
    return <Context.Provider value={{ preference, theme, setPreference }}>{children}</Context.Provider>;
}
/** Gallery-only local theme context; does not write document metadata. */
export function ThemePreview({ theme, children }: {
    theme: AppTheme;
    children: ReactNode;
}) { const context = useTheme(); return <Context.Provider value={{ ...context, theme }}>{children}</Context.Provider>; }
