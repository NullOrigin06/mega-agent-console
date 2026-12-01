import { readUrlToken } from "./urlToken";

/** The public landing page (cinematic scroll story), built from the mega-landing-next project into public/landing-next/.
 *  Older landing pages were removed; their URLs redirect here (vercel.json, public/_redirects). See docs/LANDING_NEXT.md. */
export const LANDING_PATH = "/landing-next/";

/** Query flag the welcome page's Sign in buttons use to ask for the login screen. */
export const SIGN_IN_PARAM = "signin";

/** Which auth tab a landing-page link asked for: `?signin=signup` (Request access) opens Create Account. */
export function requestedAuthMode(): "login" | "signup" {
  return new URLSearchParams(window.location.search).get(SIGN_IN_PARAM) === "signup" ? "signup" : "login";
}

/**
 * True when a visitor with no session should see the welcome page first.
 * Not for password-reset / email-verification links (they must reach the auth
 * screen), not once Sign in was chosen on the welcome page, and not in tests.
 * Set VITE_LANDING=off to disable (for example for a kiosk or a dev setup).
 */
export function shouldShowLanding(hasSession: boolean): boolean {
  if (hasSession) return false;
  if (import.meta.env.MODE === "test") return false;
  if (String(import.meta.env.VITE_LANDING ?? "").toLowerCase() === "off") return false;
  if (readUrlToken()) return false;
  return !new URLSearchParams(window.location.search).has(SIGN_IN_PARAM);
}
