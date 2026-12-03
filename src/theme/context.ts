import { createContext } from 'react';
export type ThemePreference = 'light' | 'dark' | 'system';
export type AppTheme = 'light' | 'dark';
export const Context = createContext<{
    preference: ThemePreference;
    theme: AppTheme;
    setPreference: (p: ThemePreference) => void;
}>({ preference: 'system', theme: 'dark', setPreference: () => { } });
