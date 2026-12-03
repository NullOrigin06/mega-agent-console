const KEY = "mega:auth-reason";
export function recordAuthReason(reason: "expired" | "credential-invalid" | "signed-out") {
  try { sessionStorage.setItem(KEY, reason); } catch { /* storage unavailable */ }
}
export function authReason(): string | null {
  try { return sessionStorage.getItem(KEY); } catch { return null; }
}
export function clearAuthReason() {
  try { sessionStorage.removeItem(KEY); } catch { /* storage unavailable */ }
}
