import { useEffect, useState, type ReactNode } from "react";
import { InstrumentPlate } from "./InstrumentPlate";
import { AuthBackdrop } from "./AuthBackdrop";
function preference() { try { return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || localStorage.getItem("mega:reduce-effects") === "1"; } catch { return false; } }
/** Remains mounted across login so the warmed iris can open over an interactive app. */
export function AuthStage({ active, success, children }: { active: boolean; success: boolean; children: ReactNode }) {
  const [mood, setMood] = useState("idle");
  useEffect(() => {
    const update = (event: Event) => setMood((event as CustomEvent<string>).detail);
    window.addEventListener("mega:auth-mood", update);
    return () => window.removeEventListener("mega:auth-mood", update);
  }, []);
  const [reduced, setReduced] = useState(preference);
  useEffect(() => {
    const update = () => setReduced(preference());
    const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
    mq?.addEventListener("change", update); window.addEventListener("mega:effects", update);
    return () => { mq?.removeEventListener("change", update); window.removeEventListener("mega:effects", update); };
  }, []);
  return <>{active && <div className={`auth-experience auth-stage ${success ? "is-opening" : ""}`} data-motion={reduced ? "calm" : "full"} aria-hidden="true"><AuthBackdrop reduced={reduced} mood={success ? "granted" : mood} success={success} />{success && !reduced && <div className="auth arrival-plate"><div className="arrival-mount"><div inert><InstrumentPlate title="Access granted"><p className="plate-copy">Your workspace is ready.</p></InstrumentPlate></div><span className="arrival-stamp">ACCESS<br />GRANTED</span></div></div>}</div>}{children}</>;
}
