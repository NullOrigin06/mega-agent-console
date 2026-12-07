import { useState, type Dispatch, type SetStateAction } from 'react';
export type StorageLifetime = 'local' | 'session';
export function storageKey(account: string, name: string) { return `mega:ui:${encodeURIComponent(account)}:${name}`; }
export function readStored<T>(lifetime: StorageLifetime, key: string, fallback: T, validate: (v: unknown) => v is T): T {
    try {
        const s = lifetime === 'local' ? localStorage : sessionStorage;
        const value = JSON.parse(s.getItem(key) ?? 'null');
        return validate(value) ? value : fallback;
    }
    catch {
        return fallback;
    }
}
export function writeStored(lifetime: StorageLifetime, key: string, value: unknown) {
    try {
        (lifetime === 'local' ? localStorage : sessionStorage).setItem(key, JSON.stringify(value));
    }
    catch { /* Preference is still usable in memory. */ }
}
export function usePersistedUI<T>(account: string, name: string, lifetime: StorageLifetime, fallback: T, validate: (v: unknown) => v is T): [
    T,
    Dispatch<SetStateAction<T>>
] {
    const key = storageKey(account, name);
    const [entries, setEntries] = useState<Record<string, T>>(() => ({ [key]: readStored(lifetime, key, fallback, validate) }));
    const value = Object.hasOwn(entries, key) ? entries[key] : readStored(lifetime, key, fallback, validate);
    const setValue: Dispatch<SetStateAction<T>> = next => { setEntries(prev => { const old = Object.hasOwn(prev, key) ? prev[key] : value; const result = typeof next === 'function' ? (next as (p: T) => T)(old) : next; writeStored(lifetime, key, result); return { ...prev, [key]: result }; }); };
    return [value, setValue];
}
const boolean = (v: unknown): v is boolean => typeof v === 'boolean';
export const useSidebarCollapse = (account: string) => usePersistedUI(account, 'sidebar-collapse', 'local', false, boolean);
export interface RegisterState {
    filters: Record<string, string>;
    sort: string;
    density: 'comfortable' | 'compact';
    scrollTop: number;
}
const initial: RegisterState = { filters: {}, sort: 'submitted-desc', density: 'comfortable', scrollTop: 0 };
export function isRegisterState(v: unknown): v is RegisterState {
    if (!v || typeof v !== 'object')
        return false;
    const s = v as RegisterState;
    return !!s.filters && typeof s.filters === 'object' && Object.values(s.filters).every(x => typeof x === 'string') && typeof s.sort === 'string' && (s.density === 'compact' || s.density === 'comfortable') && Number.isFinite(s.scrollTop) && s.scrollTop >= 0;
}
export const useJobsRegisterState = (account: string) => usePersistedUI(account, 'jobs-register', 'session', initial, isRegisterState);
