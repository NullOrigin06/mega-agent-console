import { successFrame, successProgress } from "./successTimeline";
import { useEffect, useLayoutEffect, useState, type CSSProperties, type ReactNode } from "react";
import { AuthScreen } from "./AuthScreen";
import { AuthBackdrop } from "./AuthBackdrop";
function preference() { try { return Boolean(window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) || localStorage.getItem("mega:reduce-effects") === "1"; } catch { return false; } }
/** Remains mounted across login so the warmed iris can open over an interactive app. */
export function AuthStage({ active, success, children, frame }: { frame?: string | null; active: boolean; success: boolean; children: ReactNode }) {
  const [mood, setMood] = useState("idle");
  useLayoutEffect(() => {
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
  const [progress, setProgress] = useState(0);
  useLayoutEffect(() => {
    if (!success) { setProgress(0); return; }
    let raf=0; const start=performance.now();
    const tick=(now:number)=>{const u=successProgress(now-start,reduced);setProgress(u);if(u<1)raf=requestAnimationFrame(tick);};
    raf=requestAnimationFrame(tick);return ()=>cancelAnimationFrame(raf);
  },[success,reduced]);
  const f=successFrame(progress,reduced);
  const style={"--success-y":`${f.y.toFixed(2)}px`,"--success-scale":f.scale.toFixed(4),"--success-plate":f.plate,"--success-annotations":f.annotations,"--success-scene":f.scene} as CSSProperties;
  return <>{active && <div style={style} className={`auth-experience auth-stage ${success ? "is-opening" : ""}`} data-still={new URLSearchParams(location.search).has("still") && !success ? "1" : undefined} data-motion={reduced ? "calm" : "full"} aria-hidden="true"><AuthBackdrop frame={frame} reduced={reduced} mood={success ? "granted" : mood} progress={progress} />{success && <div className="arrival-plate" inert><AuthScreen granted onLoginSuccess={() => {}} /></div>}</div>}{children}</>;
}
