import { useEffect, useRef, useState, type ReactNode } from "react";
import { login, signup, forgotPassword, resetPassword, verifyEmail, resendVerification } from "../../api";
import { adaptAuthError, type AuthOperation } from "../../api/authContract";
import { clearAuthSession, setAuthSession, getAuthSession, type AuthSession } from "../../utils/authSession";
import { authReason, clearAuthReason } from "../../utils/authReason";
import { readUrlToken, clearUrlToken } from "../../utils/urlToken";
import { requestedAuthMode, LANDING_PATH } from "../../utils/landing";

import { InstrumentPlate } from "./InstrumentPlate";
import "./auth.css";

type Screen = "login" | "signup" | "forgot-password" | "forgot-sent" | "reset-password" | "reset-expired" | "reset-done" | "verify-email" | "verify-ok" | "verify-failed" | "verify-sent" | "pending" | "revoked";
const titles: Record<Screen, string> = { "reset-expired":"Link expired", login: "Sign in", signup: "Create account", "forgot-password": "Reset password", "forgot-sent": "Check your email", "reset-password": "New password", "reset-done": "Password updated", "verify-email": "Verifying your email", "verify-ok": "Email verified", "verify-failed": "Link expired", "verify-sent": "Check your email", pending: "Pending approval", revoked: "Access restricted" };
export function AuthScreen({ onLoginSuccess, initialToken, granted = false }: { granted?: boolean; onLoginSuccess: (session: AuthSession) => void; initialToken?: ReturnType<typeof readUrlToken> }) {
  const [token] = useState(() => initialToken === undefined ? readUrlToken() : initialToken);
  useEffect(() => { if (token) clearUrlToken(); }, [token]);
  const [screen, setScreen] = useState<Screen>(token?.mode ?? (new URLSearchParams(location.search).get("signin") === "reset" ? "reset-expired" : requestedAuthMode()));
  const [email, setEmail] = useState(() => granted ? getAuthSession()?.email || "" : "");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [reveal, setReveal] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [unverified, setUnverified] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [notice, setNotice] = useState("");
  const [deadline, setDeadline] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [limited, setLimited] = useState(false);
  const [reason, setReason] = useState(authReason);
  useEffect(() => { clearAuthReason(); }, []);
  const [credentialRejected, setCredentialRejected] = useState(false);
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
  function move(next: Screen) { setReason(null); clearAuthReason(); setCredentialRejected(false); clearUrlToken(); setScreen(next); setError(""); setUnverified(false); setNotice(""); setFields({}); setPassword(""); setConfirm(""); setReveal(false); }
  function wait(seconds: number) { setNow(Date.now()); setDeadline(Date.now() + seconds * 1000); }
  function failure(err: unknown, op: AuthOperation) {
    const result = adaptAuthError(err, op);
    setCredentialRejected(op === "login" && result.code === "invalid_credentials");
    if (result.code === "approval_pending") { setScreen("pending"); setPassword(""); }
    else if (result.code === "email_unverified") { setUnverified(true); setError("Your email is not verified. Confirm your address to continue."); setPassword(""); }
    else if (result.code === "account_revoked") { setScreen("revoked"); setPassword(""); }
    else if (result.code === "rate_limited") { setLimited(true); if (op === "verify") setScreen("verify-failed"); wait(result.retrySeconds); setError("Too many attempts. Please wait before trying again."); }
    else if (op === "verify") { setScreen("verify-failed"); setError("This link may have expired or already been used."); }
    else if (result.code === "invalid_credentials") { setFields({}); setError("That email and password did not match. Check both and try again."); }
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
  const mail = entry || screen === "forgot-password" || screen === "verify-failed";
  async function submit(e: React.FormEvent) {
    e.preventDefault(); if (granted || busy || (limited && cooldown)) return;
    setError(""); setUnverified(false); setFields({}); setNotice("");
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
        clearAuthSession(); clearAuthReason(); clearUrlToken(); setPassword(""); setConfirm(""); setScreen("reset-done");
      } else if (screen === "forgot-password" || screen === "forgot-sent") {
        op = "forgot"; await forgotPassword(email.trim()); setScreen("forgot-sent"); wait(60);
      } else {
        op = "resend"; await resendVerification(email.trim()); setScreen("verify-sent"); setNotice("If this address needs verification, a link is on its way."); wait(30);
      }
    } catch (err) { failure(err, op); } finally { setBusy(false); }
  }
  function field(id: string, label: string, value: string, set: (v: string) => void, type = "password") {
    const pw = type === "password";
    return <div className="cell"><label className="cell-label" htmlFor={id}><span className="cell-index" />{label}</label><div className="cell-well"><input id={id} name={id === "email" ? "username" : id} type={pw && reveal ? "text" : type} value={value} onChange={e => {set(e.target.value); if (id === "email") setUnverified(false);}} autoComplete={pw ? (newPassword ? "new-password" : "current-password") : entry ? "username" : "email"} autoCapitalize="none" spellCheck={false} readOnly={busy || granted} required aria-invalid={Boolean(fields[id]) || (entry && !unverified && error.startsWith("That email and password"))} aria-describedby={fields[id] ? `${id}-error` : pw && newPassword ? "password-hint" : undefined} />{pw && id === "password" && <button type="button" className="reveal" aria-label={reveal ? "Hide password" : "Show password"} aria-pressed={reveal} onClick={() => setReveal(!reveal)}>{reveal ? "Hide" : "Show"}</button>}<span className="cell-trace" /></div>{pw && id === "password" && newPassword && <p className="cell-hint" id="password-hint">{screen === "signup" ? "At least 8 characters. A passphrase works well." : "At least 8 characters."}</p>}{fields[id] && <p className="cell-error" id={`${id}-error`}>{fields[id]}</p>}</div>;
  }
  const button = (text: string, action: () => void) => <button disabled={text === "Resend verification" && (busy || Boolean(limited && cooldown))} type="button" className="plate-link" onClick={action}>{text}</button>;
  const drain = () => <div className="drain" style={{"--drain": cooldown / (screen === "forgot-sent" ? 60 : limited ? 45 : 30)} as React.CSSProperties}><span className="drain-line" aria-hidden="true"><i/></span><span className="drain-label">{screen === "forgot-sent" ? "SEND AGAIN IN" : limited ? "RETRY IN" : "RESEND AVAILABLE IN"} <b className="drain-clock">{String(Math.floor(cooldown / 60)).padStart(2,"0")}:{String(cooldown % 60).padStart(2,"0")}</b><span className="visually-hidden">Try again in {cooldown}s</span></span></div>;
  const press = (label: string) => <button className="press" type="submit"><span className="press-face"><span className="press-text">{label}</span><span className="press-spinner" aria-hidden="true"/></span><span className="press-bead" aria-hidden="true"/></button>;
  const note = (code: string, title: string, body: ReactNode, tone="info") => <div className={`note note-${tone}`} role={tone === "alert" ? "alert" : "status"}><span className="note-code" aria-hidden="true">{code}</span><div><p className="note-title">{title}</p><div className="note-body">{body}</div></div></div>;
  const gauge = (value: string) => {const score=value.length<8?0:value.length<12?1:value.length<16?2:value.length<20?3:4;return <div className="gauge" data-score={score}><span className="gauge-label">STRENGTH</span><span className="gauge-bar" aria-hidden="true">{[1,2,3,4].map(i=><i key={i} className={`seg${i<=score?" on":""}`}/>)}</span><span className="gauge-value">{score}/4 · {value ? ["TOO SHORT","WEAK","FAIR","GOOD","STRONG"][score] : "EMPTY"}</span><span className="gauge-hint">{value ? value.length<8?`${8-value.length} more characters needed.`:"Longer passphrases are stronger than symbols.":"Use at least 8 characters."}</span></div>;};
  const presentation = screen === "login" && busy ? "authenticating" : screen === "login" && limited && cooldown ? "rate-limited" : screen === "login" && credentialRejected ? "auth-failed" : screen === "login" && reason ? "session-expired" : screen === "login" ? "signin" : screen;
  return <div data-state={presentation} ref={root} className="auth-experience" data-still={new URLSearchParams(location.search).has("still") ? "1" : undefined} data-motion={reduced ? "calm" : "full"}>

    <header className="masthead"><a href={LANDING_PATH} className="wordmark"><b>MEGA</b><span>Engineering Suite</span></a><button className="tool" aria-pressed={reduced} onClick={() => { const v = !effects; setEffects(v); try { localStorage.setItem("mega:reduce-effects", v ? "1" : "0"); } catch {/* unavailable */ } window.dispatchEvent(new Event("mega:effects")); }}>Reduce effects</button></header>
    <main className="auth"><InstrumentPlate state={presentation} granted={granted} title={reason && screen === "login" ? (reason === "signed-out" ? "Signed out" : "Welcome back") : titles[screen]} kicker={limited && cooldown ? "Paused for a moment" : screen === "login" && reason === "expired" ? "Sign in to continue" : screen === "login" && reason === "signed-out" ? "Sign in again any time" : screen === "signup" ? "Join your workspace" : ["forgot-password", "forgot-sent", "reset-password"].includes(screen) ? "Account recovery" : screen === "reset-done" ? "Sign in to continue" : screen === "verify-sent" ? "One step left" : screen === "verify-ok" ? "Address confirmed" : screen === "verify-failed" ? "Verification" : screen === "pending" ? "Account review" : screen === "revoked" ? "Account status" : "Mega Engineering Suite"}>
      {reason && screen === "login" && note("NOTE 1", reason === "signed-out" ? "You signed out" : "Your session ended", reason === "signed-out" ? "You signed out of Mega Engineering Suite on this device. Other devices stay signed in until you rotate your key." : "Sessions close after 30 days or when your access key changes. Nothing was lost. Sign in again to continue where you left off.")}
      {entry && limited && cooldown > 0 && note("HOLD", "Too many attempts", <>For your security, sign-in is paused. You can try again when the timer runs out.{drain()}</>, "hold")}
      <div aria-live="polite">{notice && <p className="note">{notice}</p>}</div>
      {screen === "pending" && <><dl className="tb-row tb-status"><div><dt>STATUS</dt><dd><span className="pulse" aria-hidden="true" />Under review</dd></div><div><dt>ACCOUNT</dt><dd className="mono-break">{email}</dd></div></dl><div className="revision" role="status"><span className="rev-tri" aria-hidden="true">B</span><p>An administrator approves new accounts for this workspace. You will get an email when access is granted. There is no need to register again.</p></div><form className="plate-form" onSubmit={e => {e.preventDefault();move("login");}}>{press("Check again")}</form></>}
      {screen === "revoked" && <>{note("NC-03", "Access is restricted", "This account cannot sign in at the moment. Access may have been revoked or limited by an administrator.", "alert")}<p className="plate-copy">If you think this is a mistake, contact your workspace administrator and mention reference <b>MES-AUTH-403</b>.</p></>}
      {screen === "verify-ok" && <><div className="awaiting is-ok"><dl className="tb-row"><div><dt>STATUS</dt><dd>Address confirmed</dd></div><div><dt>CHECKED</dt><dd>Link valid</dd></div></dl></div><p className="plate-copy" role="status">Your email is confirmed. Sign in to continue. If your workspace requires approval, an administrator will review the account first.</p><form className="plate-form" onSubmit={e=>{e.preventDefault();move("login");}}>{press("Continue to sign in")}</form></>}
      {screen === "reset-done" && <>{note("REV", "Password updated", "Your new password is set. For your security you are not signed in automatically.")}<form className="plate-form" onSubmit={e=>{e.preventDefault();move("login");}}>{press("Sign in")}</form></>}
      {screen === "forgot-sent" && note("NOTE 2", "Check your inbox", "If an account exists for that address, a reset link is on its way. The link works once and expires in one hour.")}
      {screen === "forgot-password" && <p className="plate-copy">Enter the email you use for Mega. If it matches an account, we will send a reset link.</p>}
      {screen === "reset-expired" && <>{note("REV", "Request a new link", "This reset link was already used or expired. Request a new one")}<p className="plate-foot">{button("Request a new reset link", () => move("forgot-password"))}</p></>}
      {screen === "reset-password" && <p className="plate-copy">Choose a new password for <b>your account</b>. You will sign in with it afterwards.</p>}
      {screen === "verify-failed" && note("NC-02", "This link did not work", "It may have expired or already been used. Enter your email and we will send a fresh link if the address needs one.", "alert")}
      {screen === "verify-sent" && <><div className="awaiting"><span className="hatch" aria-hidden="true"/><dl className="tb-row"><div><dt>STATUS</dt><dd>Awaiting confirmation</dd></div><div><dt>SENT TO</dt><dd className="mono-break">{email || "your inbox"}</dd></div></dl></div><p className="plate-copy">Open the link we sent to confirm your address. It expires in 24 hours. Check spam or quarantine folders if it does not arrive within a few minutes.</p></>}
      {(mail || screen === "reset-password" || screen === "forgot-sent" || screen === "verify-sent") && <form className="plate-form" noValidate onSubmit={submit} aria-busy={busy}>
        {mail && field("email", screen === "signup" ? "Work email" : "Email", email, setEmail, "email")}
        {(entry || screen === "reset-password") && field("password", screen === "signup" ? "Create password" : newPassword ? "New password" : "Password", password, setPassword)}
        {newPassword && <div className="drawer-extra">{gauge(password)}{field("confirm", screen === "signup" ? "Confirm password" : "Confirm new password", confirm, setConfirm)}</div>}
        {error && !(entry && limited && cooldown > 0 && !unverified) && <div className="plate-alert" role="alert" tabIndex={-1}>{credentialRejected && <b>Check email or password. </b>}{error}{unverified && button("Resend verification", async () => { if (busy || (limited && cooldown)) return; setBusy(true); try { await resendVerification(email.trim()); move("verify-sent"); wait(30); } catch (err) { failure(err, "resend"); } finally { setBusy(false); } })}</div>}
        {entry && !error && <div className="plate-alert" role="alert" />}
        {screen === "login" && <div className="form-row">{button("Forgot password?", () => move("forgot-password"))}</div>}
        {cooldown > 0 && !entry && drain()}
        <button className="press" type="submit" aria-busy={busy || granted} disabled={busy || Boolean(cooldown && (limited || !entry))}><span className="press-face"><span className="press-text">{granted ? "Access granted" : busy ? "Signing in" : screen === "login" ? "Sign in" : screen === "signup" ? "Create account" : screen === "reset-password" ? "Update password" : screen === "forgot-password" ? "Send reset link" : screen === "forgot-sent" ? "Send again" : screen === "verify-failed" ? "Send a new link" : "Resend email"}</span><span className="press-spinner" aria-hidden="true" /></span><span className="press-bead" aria-hidden="true" /></button>
      </form>}
      {screen === "reset-password" && error && <p className="plate-foot">{button("Request a new reset link", () => move("forgot-password"))}</p>}
      {!["reset-password", "reset-done", "verify-ok"].includes(screen) && <p className="plate-foot">{screen === "verify-sent" ? <>Wrong address? {button("Use a different email", () => move("signup"))} · {button("Back to sign in", () => move("login"))}</> : screen === "forgot-password" ? <>Remembered it? {button("Back to sign in", () => move("login"))}</> : ["pending", "revoked"].includes(screen) ? button("Use a different account", () => move("login")) : screen === "signup" ? <>Already registered? {button("Sign in", () => move("login"))}</> : screen === "login" ? <>New to Mega? {button("Create an account", () => move("signup"))}</> : button("Back to sign in", () => move("login"))}</p>}
    </InstrumentPlate></main>
  </div>;
}
