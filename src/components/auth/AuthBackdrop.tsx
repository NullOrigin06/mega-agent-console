import { useEffect, useRef, useState } from "react";
import { chooseTier, readSignals } from "./scene/probe.js";
import type { BoreScene } from "./scene/index.js";

export { readHandoff } from "../../utils/handoff";
export function AuthBackdrop({ reduced, mood, progress = 0, frame = null }: { reduced: boolean; mood: string; progress?: number; frame?: string | null }) {
  const still = new URLSearchParams(location.search).has("still");
  const canvas = useRef<HTMLCanvasElement>(null);
  const dossier = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BoreScene | null>(null);
  const [frameOut, setFrameOut] = useState(false);
  const [live, setLive] = useState(false);
  const [fallback, setFallback] = useState(reduced);
  useEffect(() => {
    let cancelled = false;
    setLive(false);
    setFallback(false);
    if (reduced || new URLSearchParams(location.search).has("fallback") || import.meta.env.MODE === "test") { setFallback(true); setFrameOut(true); return; }
    const timer = requestAnimationFrame(() => {
      const c = canvas.current;
      if (!c) return;
      try {
        const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
        const { signals, context } = readSignals(c, { saveData });
        const tier = chooseTier(signals);
        if (!context || /software|WebGL2/i.test(tier.reason)) { setFallback(true); setFrameOut(true); return; }
        import("./scene/index.js").then(({ createBoreScene }) => {
          if (cancelled) return;
          const fail = () => { if (!cancelled) { setFallback(true); setLive(false); setFrameOut(true); } };
          const ready = () => { if (!cancelled) { setLive(true); setFallback(false); setFrameOut(true); } };
          const s = createBoreScene({ canvas: c, context, tier: tier.tier, still, onLost: fail, onRestored: ready, onError: fail });
          scene.current = s;
          return s.ready.then(() => { if (!cancelled) { s.arrive(frame ? "landing" : "instant"); ready(); } });
        }).catch(() => { if (!cancelled) {setFallback(true);setFrameOut(true);} });
      } catch { setFallback(true);setFrameOut(true); }
    });
    const pointer = (e: PointerEvent) => scene.current?.setPointer(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight * 2 - 1));
    if (!still) window.addEventListener("pointermove", pointer, { passive: true });
    const resize = () => scene.current?.resize();
    window.addEventListener("resize", resize);
    return () => { cancelled = true; cancelAnimationFrame(timer); window.removeEventListener("pointermove", pointer); window.removeEventListener("resize", resize); scene.current?.dispose(); scene.current = null; };
  }, [reduced, frame, still]);
  useEffect(() => { scene.current?.setMood(mood); }, [mood, live]);
  useEffect(() => { scene.current?.setSuccess(progress); }, [progress, live]);
  useEffect(() => {
    if (!fallback || !dossier.current || import.meta.env.MODE === "test") return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./dossier.js").then(({ createDossier }) => {
      if (!cancelled && dossier.current) dispose = createDossier(dossier.current, { animate: !reduced && !still }).dispose;
    }).catch(() => { });
    return () => { cancelled = true; dispose?.(); };
  }, [fallback, reduced, still]);
  return <div id="backdrop" aria-hidden="true">
    {fallback && <><div className="dossier-sheet" /><canvas ref={dossier} style={{ opacity: 1 }} /></>}
    <canvas ref={canvas} id="scene" data-ready={live ? "1" : "0"} style={{ opacity: live ? 1 : 0, display: fallback ? "none" : "block" }} />
    {frame && <img id="handoff" src={frame} alt="" className={frameOut ? "out" : ""} />}
    <div className="vignette" />
  </div>;
}
