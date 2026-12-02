import { useEffect, useRef, useState, type ReactNode } from "react";
export function InstrumentPlate({ title, children }: { title: string; children: ReactNode }) {
  const plate = useRef<HTMLDivElement>(null);
  const [height, setHeight] = useState(0);
  useEffect(() => {
    const update = () => setHeight(Math.round(plate.current?.getBoundingClientRect().height ?? 0));
    const observer = new ResizeObserver(update);
    if (plate.current) observer.observe(plate.current);
    update();
    return () => observer.disconnect();
  }, []);
  return <div className="plate-mount"><div className="plate" ref={plate}>
    <div className="dimension-height" aria-hidden="true">{height} PLATE H</div>
    <div className="dimension" aria-hidden="true">528 PLATE W</div>
    <div className="plate-face" aria-hidden="true"><i className="grain" /><i className="glint" /><i className="chamfer" /></div>
    {["tl", "tr", "bl", "br"].map(c => <i key={c} className={`screw ${c}`} aria-hidden="true" />)}
    <div className="plate-inner"><header className="plate-head"><p className="plate-kicker"><span>Mega Engineering Suite</span><span>DWG MES-AUTH-01</span></p><h1 className="plate-title" tabIndex={-1}>{title}</h1></header>{children}</div>
  </div></div>;
}
