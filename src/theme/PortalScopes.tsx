import { useLayoutEffect } from 'react';
import { useTheme } from './useTheme';
/** Scope existing body portals without editing the frozen authentication modal. */
export function PortalScopes() {
    const { theme } = useTheme();
    useLayoutEffect(() => {
        const owned = new Set<HTMLElement>();
        const apply = () => {
            for (const el of document.querySelectorAll<HTMLElement>('body > [data-radix-popper-content-wrapper],body > [data-radix-portal],body > [role="dialog"],body > [data-state],body > [data-sonner-toaster]')) {
                if (el.id === 'root' || el.closest('#root'))
                    continue;
                if (!el.classList.contains('mega-app')) {
                    el.classList.add('mega-app');
                    owned.add(el);
                }
                if (owned.has(el))
                    el.dataset.theme = theme;
            }
        };
        apply();
        const observer = new MutationObserver(apply);
        observer.observe(document.body, { childList: true, subtree: true });
        return () => {
            observer.disconnect();
            for (const el of owned) {
                el.classList.remove('mega-app');
                delete el.dataset.theme;
            }
        };
    }, [theme]);
    return null;
}
