import { useEffect, useRef, useState, type ReactNode } from "react";
import { createSheen } from "./sheen.js";
import { AuthAnnotations } from "./AuthAnnotations";
export function InstrumentPlate({ title, kicker = "Mega Engineering Suite", state = "signin", granted = false, children }: { title: string; kicker?: string; state?: string; granted?: boolean; children: ReactNode }) {
  const plate = useRef<HTMLDivElement>(null);
  const [bounds, setBounds] = useState<DOMRect | null>(null);
  useEffect(() => {
    const update = () => {
      if (!plate.current) return;
      setBounds(plate.current.getBoundingClientRect());
    };
    const observer = new ResizeObserver(update);
    if (plate.current) observer.observe(plate.current);
    update();
    window.addEventListener("resize", update);
    return () => { observer.disconnect(); window.removeEventListener("resize", update); };
  }, []);
  useEffect(() => {
    if (!plate.current || import.meta.env.MODE === "test") return;
    const el = plate.current;
    const enabled = () => el.closest('[data-motion]')?.getAttribute('data-motion') === 'full' && !new URLSearchParams(location.search).has('still');
    const sheen = createSheen(el, {enabled: enabled()});
    const observer = new MutationObserver(() => sheen.setEnabled(enabled()));
    const root = el.closest('[data-motion]');
    if (root) observer.observe(root, {attributes:true,attributeFilter:['data-motion']});
    return () => { observer.disconnect(); sheen.dispose(); };
  }, []);
  useEffect(() => {
    if (state !== "authenticating" || !plate.current || import.meta.env.MODE === "test") return;
    const rect = plate.current.querySelector<SVGRectElement>(".plotter-path")!;
    const pen = plate.current.querySelector<SVGCircleElement>(".plotter-pen")!;
    rect.setAttribute("width", String(plate.current.offsetWidth - 10));rect.setAttribute("height", String(plate.current.offsetHeight - 10));
    const len = rect.getTotalLength(), start = performance.now();let raf=0;
    const still = new URLSearchParams(location.search).has("still");
    const frame = (now:number) => {const p=still?.62:((now-start)/1500)%1;rect.style.strokeDasharray=String(len);rect.style.strokeDashoffset=String(len*(1-p));const pt=rect.getPointAtLength(len*p);pen.setAttribute("cx",String(pt.x+5));pen.setAttribute("cy",String(pt.y+5));if(!still)raf=requestAnimationFrame(frame);};frame(start);
    return () => cancelAnimationFrame(raf);
  }, [state]);
  return <><AuthAnnotations plate={bounds} state={state} /><div className="plate-mount"><div className={`plate${granted ? " is-stamped" : state === "authenticating" ? " is-busy" : ""}`} ref={plate}>
    <div className="plate-face" aria-hidden="true"><i className="grain" /><i className="glint" /><i className="chamfer" /></div><canvas className="plate-sheen" aria-hidden="true" />
    {["tl", "tr", "bl", "br"].map(c => <i key={c} className={`screw ${c}`} aria-hidden="true" />)}
    <div className="plate-inner"><header className="plate-head"><p className="plate-kicker"><span>{kicker}</span><span>DWG MES-AUTH-01</span></p><h1 className="plate-title" tabIndex={-1}><span className="flip">{title}</span></h1></header><div className="plate-body">{children}</div></div>
    <svg className="plotter" aria-hidden="true"><rect className="plotter-path" x="5" y="5" rx="6"/><circle className="plotter-pen" r="3.2"/></svg>
    {granted && <div className="stamp" aria-hidden="true"><span>ACCESS</span><span>GRANTED</span></div>}
  </div></div></>;
}
