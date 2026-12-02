import { useEffect, useRef, useState, type ReactNode } from "react";
import { createSheen } from "./sheen.js";
import { AuthAnnotations } from "./AuthAnnotations";
export function InstrumentPlate({ title, children }: { title: string; children: ReactNode }) {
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
  return <><AuthAnnotations plate={bounds} /><div className="plate-mount"><div className="plate" ref={plate}>
    <div className="plate-face" aria-hidden="true"><i className="grain" /><i className="glint" /><i className="chamfer" /></div><canvas className="plate-sheen" aria-hidden="true" />
    {["tl", "tr", "bl", "br"].map(c => <i key={c} className={`screw ${c}`} aria-hidden="true" />)}
    <div className="plate-inner"><header className="plate-head"><p className="plate-kicker"><span>Mega Engineering Suite</span><span>DWG MES-AUTH-01</span></p><h1 className="plate-title" tabIndex={-1}>{title}</h1></header>{children}</div>
  </div></div></>;
}
