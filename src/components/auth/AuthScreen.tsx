import { useEffect, useRef, useState } from "react";
import { login, signup, forgotPassword, resetPassword, verifyEmail, resendVerification } from "../../api";
import { adaptAuthError, type AuthOperation } from "../../api/authContract";
import { setAuthSession, getAuthSession, type AuthSession } from "../../utils/authSession";
import { authReason, clearAuthReason } from "../../utils/authReason";
import { readUrlToken, clearUrlToken } from "../../utils/urlToken";
import { requestedAuthMode, LANDING_PATH } from "../../utils/landing";

import { InstrumentPlate } from "./InstrumentPlate";
import "./auth.css";

type Screen = "login" | "signup" | "forgot-password" | "forgot-sent" | "reset-password" | "reset-done" | "verify-email" | "verify-ok" | "verify-failed" | "verify-sent" | "pending" | "revoked";
const titles: Record<Screen, string> = { login: "Sign in", signup: "Create account", "forgot-password": "Reset password", "forgot-sent": "Check your email", "reset-password": "New password", "reset-done": "Password updated", "verify-email": "Verifying your email", "verify-ok": "Email verified", "verify-failed": "Link did not work", "verify-sent": "Check your email", pending: "Account not active", revoked: "Access restricted" };
export function AuthScreen({ onLoginSuccess, initialToken }: { onLoginSuccess: (session: AuthSession) => void; initialToken?: ReturnType<typeof readUrlToken> }) {
  const [token] = useState(() => initialToken === undefined ? readUrlToken() : initialToken);
  useEffect(() => { if (token) clearUrlToken(); }, [token]);
  const [screen, setScreen] = useState<Screen>(token?.mode ?? requestedAuthMode());
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [fields, setFields] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [limited, setLimited] = useState(false);
  const [reason] = useState(authReason);
  const [systemReduced, setSystemReduced] = useState(() => window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false);
  const [effects, setEffects] = useState(() => { try { return localStorage.getItem("mega:reduce-effects") === "1"; } catch { return false; } });
  const reduced = systemReduced || effects;
  const root = useRef<HTMLDivElement>(null);
  const verified = useRef(false);
  const cooldown = Math.max(0, Math.ceil((deadline - now) / 1000));
  useEffect(() => {
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    const update = () => setSystemReduced(mq?.matches ?? false);
    mq?.addEventListener("change", update);
    return () => mq?.removeEventListener("change", update);
  }, []);
  useEffect(() => { if (!deadline) return; const id = setInterval(() => setNow(Date.now()), 1000); return () => clearInterval(id); }, [deadline]);
  useEffect(() => { root.current?.querySelector<HTMLElement>(".plate-title")?.focus(); }, [screen]);
  useEffect(() => { if (error) root.current?.querySelector<HTMLElement>('[aria-invalid="true"], [role="alert"]')?.focus(); }, [error, fields]);
  function move(next: Screen) { clearUrlToken(); setScreen(next); setError(""); setNotice(""); setFields({}); setPassword(""); setConfirm(""); setReveal(false); }
  function wait(seconds: number) { setNow(Date.now()); setDeadline(Date.now() + seconds * 1000); }
  function failure(err: unknown, op: AuthOperation) {
    const result = adaptAuthError(err, op);
    if (result.code === "approval_pending") { setScreen("pending"); setPassword(""); }
    else if (result.code === "email_unverified") { setScreen("verify-sent"); setPassword(""); wait(30); }
    else if (result.code === "account_revoked") { setScreen("revoked"); setPassword(""); }
    else if (result.code === "rate_limited") { setLimited(true); if (op === "verify") setScreen("verify-failed"); wait(result.retrySeconds); setError("Too many attempts. Please wait before trying again."); }
    else if (op === "verify") { setScreen("verify-failed"); setError("This link may have expired or already been used."); }
    else if (result.code === "invalid_credentials") { setFields({ email: "Check email or password.", password: "Check email or password." }); setError("That email and password did not match. Check both and try again."); }
    else if (result.code === "artifact_invalid") setError("This link may have expired or already been used. Request a new link.");
    else if (result.code === "invalid_request") setError("Please check your entries and try again. If you already registered, sign in or recover your password.");
    else setError("Unable to complete the request. Please try again.");
  }
  useEffect(() => {
    if (token?.mode !== "verify-email" || verified.current) return;
    verified.current = true; setBusy(true);
    verifyEmail(token.token).then(() => { clearUrlToken(); setScreen("verify-ok"); }).catch(err => failure(err, "verify")).finally(() => setBusy(false));
    // The ref protects single-use tokens during StrictMode effect replay.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    const mood = busy ? "auth" : limited && cooldown ? "hold" : screen === "revoked" ? "hold" : ["pending", "verify-sent", "forgot-sent", "verify-failed"].includes(screen) ? "review" : error ? "fail" : "idle";
    window.dispatchEvent(new CustomEvent("mega:auth-mood", { detail: mood }));
  }, [screen, busy, limited, cooldown, error]);
  const entry = screen === "login" || screen === "signup";
  const newPassword = screen === "signup" || screen === "reset-password";
  const mail = entry || screen === "forgot-password" || screen === "verify-failed" || screen === "verify-sent";
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (busy || (limited && cooldown)) return;
    setError(""); setFields({}); setNotice("");
    const errs: Record<string, string> = {};
    if (mail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errs.email = "Enter a valid email address.";
    if ((entry || newPassword) && (!password || (newPassword && password.length < 8))) errs.password = newPassword ? "Use at least 8 characters." : "Enter your password.";
    if (newPassword && password !== confirm) errs.confirm = "The two passwords do not match.";
    if (Object.keys(errs).length) { setFields(errs); setError("Please correct the highlighted fields."); return; }
    let op: AuthOperation = "login"; setBusy(true);
    try {
      if (entry) {
        op = screen === "signup" ? "signup" : "login";
        const response = await (screen === "signup" ? signup : login)({ email: email.trim(), password });
        if (!response.apiKey || response.apiKey === "undefined" || !response.userId || response.userId === "undefined") throw new Error("Invalid session response");
        clearAuthReason(); clearUrlToken();
        setAuthSession({ userId: response.userId, apiKey: response.apiKey, email: response.email || email.trim() });
        const stored = getAuthSession(); if (stored) onLoginSuccess(stored);
      } else if (screen === "reset-password") {
        op = "reset"; if (!token) throw new Error("Missing token"); await resetPassword(token.token, password);
        clearUrlToken(); setPassword(""); setConfirm(""); setScreen("reset-done");
      } else if (screen === "forgot-password" || screen === "forgot-sent") {
        op = "forgot"; await forgotPassword(email.trim()); setScreen("forgot-sent"); wait(60);
      } else {
        op = "resend"; await resendVerification(email.trim()); setScreen("verify-sent"); setNotice("If this address needs verification, a link is on its way."); wait(30);
      }
    } catch (err) { failure(err, op); } finally { setBusy(false); }
  }
  function field(id: string, label: string, value: string, set: (v: string) => void, type = "password") {
    const pw = type === "password";
    return <div className="cell"><label className="cell-label" htmlFor={id}><span className="cell-index" />{label}</label><div className="cell-well"><input id={id} name={id === "email" ? "username" : id} type={pw && reveal ? "text" : type} value={value} onChange={e => set(e.target.value)} autoComplete={pw ? (newPassword ? "new-password" : "current-password") : entry ? "username" : "email"} autoCapitalize="none" spellCheck={false} readOnly={busy} required aria-invalid={Boolean(fields[id])} aria-describedby={fields[id] ? `${id}-error` : pw && newPassword ? "password-hint" : undefined} />{pw && id === "password" && <button type="button" className="reveal" aria-label={reveal ? "Hide password" : "Show password"} aria-pressed={reveal} onClick={() => setReveal(!reveal)}>{reveal ? "Hide" : "Show"}</button>}<span className="cell-trace" /></div>{fields[id] && <p className="cell-error" id={`${id}-error`}>{fields[id]}</p>}</div>;
  }
  const button = (text: string, action: () => void) => <button type="button" className="plate-link" onClick={action}>{text}</button>;
  return <div ref={root} className="auth-experience" data-motion={reduced ? "calm" : "full"}>

    <header className="masthead"><a href={LANDING_PATH} className="wordmark"><b>MEGA</b><span>Engineering Suite</span></a><button className="tool" aria-pressed={reduced} onClick={() => { const v = !effects; setEffects(v); try { localStorage.setItem("mega:reduce-effects", v ? "1" : "0"); } catch {/* unavailable */ } window.dispatchEvent(new Event("mega:effects")); }}>Reduce effects</button></header>
    <main className="auth"><InstrumentPlate title={titles[screen]}>
      {reason && screen === "login" && <p className="note" role="status">{reason === "expired" ? "Your session expired. Sign in again to continue." : "Your session ended because your access key changed or is no longer valid. Sign in again."}</p>}
      {error && <div className="plate-alert" role="alert" tabIndex={-1}>{error}</div>}
      <div aria-live="polite">{notice && <p className="note">{notice}</p>}{busy && <p className="plate-copy">Working…</p>}</div>
      {screen === "pending" && <p className="plate-copy" role="status">Your account is not active and is awaiting administrator access. Contact your workspace administrator. There is no need to register again.</p>}
      {screen === "revoked" && <p className="plate-copy" role="status">This account cannot sign in at the moment. Contact your workspace administrator to review your access.</p>}
      {screen === "verify-ok" && <p className="plate-copy" role="status">Your email is confirmed. Sign in to continue. Your workspace may still require administrator approval.</p>}
      {screen === "reset-done" && <p className="plate-copy" role="status">Password updated, sign in with your new password.</p>}
      {screen === "forgot-sent" && <p className="plate-copy" role="status">If an account exists for that address, a reset link is on its way.</p>}
      {screen === "forgot-password" && <p className="plate-copy">If your email matches an account, we will send a reset link.</p>}
      {screen === "verify-sent" && <p className="plate-copy">Open the verification link in your inbox. Check spam or quarantine folders if it does not arrive.</p>}
      {(mail || screen === "reset-password" || screen === "forgot-sent") && <form className="plate-form" noValidate onSubmit={submit} aria-busy={busy}>
        {mail && field("email", entry ? "Email" : "Email address", email, setEmail, "email")}
        {(entry || screen === "reset-password") && field("password", newPassword ? "New password" : "Password", password, setPassword)}
        {newPassword && <><p className="cell-hint" id="password-hint">At least 8 characters. A long passphrase works well.</p><div className="gauge" role="status">Strength: {password.length < 8 ? "Too short" : password.length < 12 ? "Fair" : password.length < 16 ? "Good" : "Strong"}</div>{field("confirm", "Confirm password", confirm, setConfirm)}</>}
        {screen === "login" && <div className="form-row">{button("Forgot password?", () => move("forgot-password"))}</div>}
        {cooldown > 0 && (limited || !entry) && <div className="drain"><span className="drain-label">Try again in {cooldown}s</span><progress max={60} value={cooldown} aria-label="Cooldown" /></div>}
        <button className="press" type="submit" disabled={busy || Boolean(cooldown && (limited || !entry))}><span className="press-face">{busy ? "Please wait" : screen === "login" ? "Sign in" : screen === "signup" ? "Create account" : screen === "reset-password" ? "Update password" : screen === "forgot-password" ? "Send reset link" : screen === "forgot-sent" ? "Send again" : "Resend email"}</span></button>
      </form>}
      <p className="plate-foot">{screen === "login" ? <>New to Mega? {button("Create an account", () => move("signup"))}<span className="verification-link">{button("Resend verification", () => move("verify-sent"))}</span></> : button("Back to sign in", () => move("login"))}</p>
    </InstrumentPlate></main>
  </div>;
}
