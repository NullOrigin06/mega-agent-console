import { centreShift } from './scene/compose.js';
/** Approved drawing geometry, expressed as SVG elements to preserve the app's no-HTML-sinks boundary. */
export function AuthAnnotations({plate:p,state="signin"}:{plate:DOMRect|null;state?:string}) {
  const w=innerWidth,h=innerHeight,cx=w/2,cy=h/2+centreShift(w,h)*h;
  let grid='';
  for(let x=cx%24;x<w;x+=24) grid+=`M${x.toFixed(1)} 0V${h}`;
  for(let y=(h/2)%24;y<h;y+=24) grid+=`M0 ${y.toFixed(1)}H${w}`;
  const x=p ? p.right+26 : 0;
  const arrow=(ax:number,ay:number,angle:number)=><path className="arrow" transform={`translate(${ax} ${ay}) rotate(${angle})`} d="M0 0L-9 -3L-9 3Z"/>;
  return <svg id="annotations" aria-hidden="true" viewBox={`0 0 ${w} ${h}`}>
    <defs><radialGradient id="gridfade" cx="50%" cy="50%" r="60%"><stop offset="0" stopColor="#fff" stopOpacity=".2"/><stop offset=".6" stopColor="#fff"/><stop offset="1" stopColor="#fff" stopOpacity=".2"/></radialGradient><mask id="gm"><rect width={w} height={h} fill="url(#gridfade)"/></mask></defs>
    <path className="grid" mask="url(#gm)" d={grid} opacity=".9"/>
    <path className="ln" strokeDasharray="22 5 3 5" d={`M${cx-Math.min(w*.46,760)} ${cy}H${cx+Math.min(w*.46,760)}M${cx} ${Math.max(70,cy-h*.46)}V${Math.min(h-30,cy+h*.46)}`} opacity=".55"/>
    {p&&w>=760&&<>
      {p.top>70&&<><path className="ln" d={`M${p.left} ${p.top-4}V${p.top-32}M${p.right} ${p.top-4}V${p.top-32}`}/><path className="ln ln-strong" d={`M${p.left} ${p.top-26}H${p.right}`}/>{arrow(p.left,p.top-26,180)}{arrow(p.right,p.top-26,0)}<text className="big" x={(p.left+p.right)/2} y={p.top-33} textAnchor="middle">{Math.round(p.width)} PLATE W</text></>}
      {w-p.right>90&&<><path className="ln" d={`M${p.right+4} ${p.top}H${x+6}M${p.right+4} ${p.bottom}H${x+6}`}/><path className="ln ln-strong" d={`M${x} ${p.top}V${p.bottom}`}/>{arrow(x,p.top,-90)}{arrow(x,p.bottom,90)}<g transform={`translate(${x+14} ${(p.top+p.bottom)/2}) rotate(90)`}><text className="big" textAnchor="middle">{Math.round(p.height)} PLATE H</text></g></>}
      {w-p.right>300 && ["pending","verify-sent","revoked","rate-limited","forgot-sent"].includes(state) && <><defs><pattern id="state-hatch" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform={`rotate(${state === "revoked" ? -45 : 45})`}><line x1="0" y1="0" x2="0" y2="8" stroke={state === "revoked" ? "#ff8f6655" : "#74d8ff40"} strokeWidth="1"/></pattern></defs><rect x={p.right+34} y={p.top+p.height*.28} width="150" height="84" fill="url(#state-hatch)"/><rect className="ln" x={p.right+34} y={p.top+p.height*.28} width="150" height="84"/><text className={`big${state === "revoked" ? " alert" : ""}`} x={p.right+44} y={p.top+p.height*.28+46}>{({pending:"UNDER REVIEW","verify-sent":"AWAITING EMAIL",revoked:"RESTRICTED","rate-limited":"PAUSED","forgot-sent":"LINK SENT"} as Record<string,string>)[state]}</text><path className={`ln${state === "revoked" ? " ln-alert" : ""}`} d={`M${p.right+4} ${p.top+p.height*.28+42}H${p.right+34}`}/></>}
    </>}
  </svg>;
}
