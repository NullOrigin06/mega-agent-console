export function authContractV2(): boolean { return import.meta.env.VITE_AUTH_CONTRACT === "v2"; }
/** v1 compatibility boundary. v2 codes can be enabled independently of transport migration.
 * Browser-session v2 issuance still requires the separate storage/header migration.
 */
export type AuthCode = "invalid_credentials" | "approval_pending" | "email_unverified" | "account_revoked" | "rate_limited" | "artifact_invalid" | "invalid_request" | "service_unavailable";
export type AuthOperation = "login" | "signup" | "verify" | "reset" | "forgot" | "resend";
export class AuthHttpError extends Error {
  status: number;
  retryAfter: string | null;
  code?: string;
  constructor(status: number, message: string, retryAfter: string | null = null, code?: string) {
    super(message); this.status = status; this.retryAfter = retryAfter; this.code = code;
  }
}
export function adaptAuthError(error: unknown, operation: AuthOperation, version = authContractV2() ? "v2" : "v1"): { code: AuthCode; retrySeconds: number } {
  const e = error instanceof AuthHttpError ? error : null;
  const text = error instanceof Error ? error.message : "";
  const retry = e?.retryAfter;
  const seconds = retry ? (/^\d+$/.test(retry) ? Number(retry) : Math.ceil((Date.parse(retry) - Date.now()) / 1000)) : 60;
  const retrySeconds = Number.isFinite(seconds) ? Math.max(1, Math.min(3600, seconds)) : 60;
  let code: AuthCode = "service_unavailable";
  if (version === "v2" && e?.code) {
    const map: Record<string, AuthCode> = { invalid_credentials: "invalid_credentials", approval_pending: "approval_pending", signup_pending: "approval_pending", email_unverified: "email_unverified", account_revoked: "account_revoked", account_quarantined: "account_revoked", rate_limited: "rate_limited", artifact_invalid: "artifact_invalid", password_policy_failed: "invalid_request", invalid_request: "invalid_request" };
    code = map[e.code] ?? "service_unavailable";
  } else if (e?.status === 429) code = "rate_limited";
  else if (e?.status === 403 && /waiting for administrator approval|pending approval/i.test(text)) code = "approval_pending";
  else if (operation === "signup" && e?.status === 403 && /account created/i.test(text)) code = "approval_pending";
  else if (e?.status === 403 && /email not verified/i.test(text)) code = "email_unverified";
  else if (e?.status === 403 && /revoked|restricted|disabled|quarantined/i.test(text)) code = "approval_pending";
  else if ((operation === "verify" || operation === "reset") && (e?.status === 400 || e?.status === 401 || e?.status === 404 || e?.status === 410)) code = "artifact_invalid";
  else if (operation === "login" && (e?.status === 400 || e?.status === 401 || e?.status === 403 || /invalid|incorrect|not found/i.test(text))) code = "invalid_credentials";
  else if (e?.status === 400 || e?.status === 409 || e?.status === 422) code = "invalid_request";
  return { code, retrySeconds };
}
