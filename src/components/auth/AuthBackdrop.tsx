import { useEffect, useRef, useState } from "react";
import { chooseTier, readSignals } from "./scene/probe.js";
import type { BoreScene } from "./scene/index.js";

export function readHandoff(now = Date.now()): string | null {
  try {
    const raw = sessionStorage.getItem("mega:landing-handoff");
    sessionStorage.removeItem("mega:landing-handoff");
    if (!raw || raw.length > 200_000) return null;
    const f = JSON.parse(raw);
    return f !== null && typeof f === "object" && !Array.isArray(f) && f.v === 1 && Number.isFinite(f.t) && now >= f.t && now - f.t <= 120000 && Number.isInteger(f.w) && Number.isInteger(f.h) && f.w > 0 && f.h > 0 && f.w <= 2048 && f.h <= 2048 && typeof f.jpeg === "string" && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(f.jpeg) ? f.jpeg : null;
  } catch { return null; }
}
export function AuthBackdrop({ reduced, mood, success = false }: { reduced: boolean; mood: string; success?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const dossier = useRef<HTMLCanvasElement>(null);
  const scene = useRef<BoreScene | null>(null);
  const [frame] = useState(readHandoff);
  useEffect(() => {
    const early = document.getElementById('handoff-bootstrap');
    const image = document.getElementById('handoff') as HTMLImageElement | null;
    if (image) void image.decode().catch(() => {}).then(() => early?.remove());
    else early?.remove();
  }, [frame]);
  const [frameOut, setFrameOut] = useState(false);
  const [live, setLive] = useState(false);
  const [fallback, setFallback] = useState(reduced);
  useEffect(() => {
    let cancelled = false;
    setLive(false);
    setFallback(true);
    if (reduced || new URLSearchParams(location.search).has("fallback") || import.meta.env.MODE === "test") { setFrameOut(true); return; }
    const timer = requestAnimationFrame(() => {
      const c = canvas.current;
      if (!c) return;
      try {
        const saveData = Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
        const { signals, context } = readSignals(c, { saveData });
        const tier = chooseTier(signals);
        if (!context || /software|WebGL2/i.test(tier.reason)) { setFrameOut(true); return; }
        import("./scene/index.js").then(({ createBoreScene }) => {
          if (cancelled) return;
          const fail = () => { if (!cancelled) { setFallback(true); setLive(false); setFrameOut(true); } };
          const ready = () => { if (!cancelled) { setLive(true); setFallback(false); setFrameOut(true); } };
          const s = createBoreScene({ canvas: c, context, tier: tier.tier, onLost: fail, onRestored: ready, onError: fail });
          scene.current = s;
          return s.ready.then(() => { if (!cancelled) { s.arrive(frame ? "landing" : "instant"); ready(); } });
        }).catch(() => { if (!cancelled) {setFallback(true);setFrameOut(true);} });
      } catch { setFallback(true);setFrameOut(true); }
    });
    const resize = () => scene.current?.resize();
    window.addEventListener("resize", resize);
    return () => { cancelled = true; cancelAnimationFrame(timer); window.removeEventListener("resize", resize); scene.current?.dispose(); scene.current = null; };
  }, [reduced, frame]);
  useEffect(() => { scene.current?.setMood(mood); }, [mood, live]);
  useEffect(() => {
    if (!success || reduced) return;
    let raf = 0;
    const start = performance.now();
    const step = (t: number) => {
      const u = Math.min(1, Math.max(0, (t - start - 120) / 900));
      scene.current?.setSuccess(u);
      if (u < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [success, reduced]);
  useEffect(() => {
    if (!fallback || !dossier.current || import.meta.env.MODE === "test") return;
    let cancelled = false;
    let dispose: (() => void) | undefined;
    import("./dossier.js").then(({ createDossier }) => {
      if (!cancelled && dossier.current) dispose = createDossier(dossier.current, { animate: !reduced }).dispose;
    }).catch(() => { });
    return () => { cancelled = true; dispose?.(); };
  }, [fallback, reduced]);
  return <div id="backdrop" aria-hidden="true">
    {fallback && <><div className="dossier-sheet" /><canvas ref={dossier} style={{ opacity: 1 }} /></>}
    <canvas ref={canvas} id="scene" style={{ opacity: live ? 1 : 0, display: fallback ? "none" : "block" }} />
    {frame && <img id="handoff" src={frame} alt="" className={frameOut ? "out" : ""} />}
    <div className="vignette" />
  </div>;
}
